import PurchaseOrder from '@/models/PurchaseOrder';
import GoodsReceiptNote from '@/models/GoodsReceiptNote';
import PurchaseReturn from '@/models/PurchaseReturn';
import PutawayTask from '@/models/PutawayTask';
import Product from '@/models/Product';
import { withTransaction } from '@/lib/mongodb';
import { generateDocumentNumber } from './numbering.service';
import { postStockMovement } from './inventory.service';
import { recordAudit } from './audit.service';
import { createNotification } from './notification.service';

/**
 * Posts a Goods Receipt Note (GRN) inside a MongoDB transaction.
 * - Draft GRN never updates stock.
 * - Only accepted quantity enters available inventory.
 * - Damaged and rejected quantities are tracked separately.
 * - Updates PO received/rejected/pending quantities and status.
 * - Creates Putaway tasks for accepted goods.
 * - Idempotency key prevents double posting.
 */
export async function postGRN(grnId, user, ipAddress = '') {
  return withTransaction(async (session) => {
    const grn = await GoodsReceiptNote.findById(grnId).session(session);
    if (!grn) {
      const err = new Error('GRN not found');
      err.statusCode = 404;
      throw err;
    }
    if (grn.status === 'Posted') {
      return { alreadyPosted: true, grn };
    }
    if (grn.status !== 'Draft') {
      const err = new Error(`Cannot post GRN in status "${grn.status}"`);
      err.statusCode = 400;
      throw err;
    }

    const po = await PurchaseOrder.findById(grn.poId).session(session);
    if (!po) {
      const err = new Error('Referenced Purchase Order not found');
      err.statusCode = 404;
      throw err;
    }
    if (!['Released', 'Partially Received', 'Approved'].includes(po.status)) {
      const err = new Error(`PO ${po.poNumber} must be Released/Approved before receiving GRN (current: ${po.status}).`);
      err.statusCode = 400;
      throw err;
    }

    const idempotencyKey = `GRN_POST:${grn._id}`;
    let totalAccepted = 0;
    let totalDamaged = 0;
    let totalRejected = 0;
    let totalValue = 0;

    for (let idx = 0; idx < grn.items.length; idx++) {
      const line = grn.items[idx];
      const poLine = po.items.find((p) => String(p.productId) === String(line.productId));
      if (!poLine) {
        const err = new Error(`Product ${line.productSku || line.productId} does not belong to PO ${po.poNumber}.`);
        err.statusCode = 400;
        throw err;
      }

      const accepted = Number(line.acceptedQty) || 0;
      const damaged = Number(line.damagedQty) || 0;
      const rejected = Number(line.rejectedQty) || 0;
      const received = Number(line.receivedQty) || 0;

      if (Math.abs(accepted + damaged + rejected - received) > 0.001) {
        const err = new Error(
          `GRN line for ${poLine.productSku}: accepted (${accepted}) + damaged (${damaged}) + rejected (${rejected}) must equal received (${received}).`
        );
        err.statusCode = 400;
        throw err;
      }

      const remainingAllowed = Math.max(0, poLine.quantity - (poLine.receivedQty || 0));
      if (accepted > remainingAllowed + 0.001) {
        const err = new Error(
          `Cannot accept ${accepted} units of ${poLine.productSku}. Only ${remainingAllowed} remaining on PO ${po.poNumber}.`
        );
        err.statusCode = 400;
        throw err;
      }

      const unitCost = poLine.unitPrice || line.unitPrice || 0;
      line.orderedQty = poLine.quantity;
      line.previouslyReceivedQty = poLine.receivedQty || 0;
      line.unitPrice = unitCost;
      line.lineValue = Number((accepted * unitCost).toFixed(2));

      if (accepted > 0) {
        await postStockMovement({
          companyId: grn.companyId,
          productId: line.productId,
          warehouseId: grn.warehouseId,
          locationId: line.locationId || null,
          destinationLocationId: line.locationId || null,
          batchNumber: line.batchNumber || '',
          serialNumber: (line.serialNumbers || [])[0] || '',
          manufacturingDate: line.manufacturingDate || null,
          expiryDate: line.expiryDate || null,
          qtyIn: accepted,
          qtyOut: 0,
          bucket: 'onHand',
          unitCost,
          transactionType: 'GRN_RECEIPT',
          referenceDocType: 'GRN',
          referenceDocId: grn._id,
          referenceDocNumber: grn.grnNumber,
          remarks: `GRN received against ${po.poNumber}`,
          idempotencyKey: `${idempotencyKey}:LINE:${idx}:ACC`,
          user,
          session,
        });

        // Create Putaway task for warehouse team
        const taskNumber = await generateDocumentNumber('PUT', { companyId: grn.companyId, session });
        await PutawayTask.create(
          [
            {
              companyId: grn.companyId,
              taskNumber,
              grnId: grn._id,
              grnNumber: grn.grnNumber,
              warehouseId: grn.warehouseId,
              productId: line.productId,
              productName: poLine.productName || line.productName,
              batchNumber: line.batchNumber || '',
              quantity: accepted,
              destinationLocationId: line.locationId || null,
              status: line.locationId ? 'Completed' : 'Pending',
              completedAt: line.locationId ? new Date() : null,
            },
          ],
          { session }
        );
      }

      if (damaged > 0) {
        await postStockMovement({
          companyId: grn.companyId,
          productId: line.productId,
          warehouseId: grn.warehouseId,
          locationId: line.locationId || null,
          batchNumber: line.batchNumber || '',
          qtyIn: damaged,
          qtyOut: 0,
          bucket: 'damaged',
          unitCost,
          transactionType: 'DAMAGE_WRITE_OFF',
          referenceDocType: 'GRN',
          referenceDocId: grn._id,
          referenceDocNumber: grn.grnNumber,
          remarks: `Damaged goods received on GRN against ${po.poNumber}`,
          idempotencyKey: `${idempotencyKey}:LINE:${idx}:DMG`,
          user,
          session,
        });
      }

      poLine.receivedQty = Number(((poLine.receivedQty || 0) + accepted).toFixed(4));
      poLine.rejectedQty = Number(((poLine.rejectedQty || 0) + rejected + damaged).toFixed(4));
      poLine.pendingQty = Math.max(0, Number((poLine.quantity - poLine.receivedQty).toFixed(4)));

      totalAccepted += accepted;
      totalDamaged += damaged;
      totalRejected += rejected;
      totalValue += line.lineValue;
    }

    const allFullyReceived = po.items.every((p) => (p.receivedQty || 0) >= p.quantity - 0.001);
    const anyReceived = po.items.some((p) => (p.receivedQty || 0) > 0);
    po.status = allFullyReceived ? 'Fully Received' : anyReceived ? 'Partially Received' : po.status;
    await po.save({ session });

    grn.totalAcceptedQty = totalAccepted;
    grn.totalDamagedQty = totalDamaged;
    grn.totalRejectedQty = totalRejected;
    grn.totalValue = Number(totalValue.toFixed(2));
    grn.status = 'Posted';
    grn.postedAt = new Date();
    grn.postedBy = user?.id || null;
    grn.idempotencyKey = idempotencyKey;
    await grn.save({ session });

    await recordAudit({
      companyId: grn.companyId,
      user,
      action: 'POST_GRN',
      module: 'purchases',
      recordId: grn._id,
      referenceDoc: grn.grnNumber,
      description: `Posted GRN ${grn.grnNumber} against PO ${po.poNumber} (accepted: ${totalAccepted}, damaged: ${totalDamaged}, rejected: ${totalRejected})`,
      ipAddress,
      session,
    });

    await createNotification({
      companyId: grn.companyId,
      targetRoles: ['SUPER_ADMIN', 'ADMIN', 'PURCHASE_MANAGER', 'WAREHOUSE_MANAGER', 'INVENTORY_MANAGER'],
      category: 'PURCHASE',
      severity: 'success',
      title: `GRN Posted: ${grn.grnNumber}`,
      message: `${totalAccepted} accepted units added to inventory from PO ${po.poNumber}.`,
      link: `/purchases/grn`,
      referenceDoc: grn.grnNumber,
      session,
    });

    return { alreadyPosted: false, grn, po };
  });
}

/**
 * Posts a Purchase Return against a posted GRN.
 */
export async function postPurchaseReturn(returnId, user, ipAddress = '') {
  return withTransaction(async (session) => {
    const ret = await PurchaseReturn.findById(returnId).session(session);
    if (!ret) {
      const err = new Error('Purchase return not found');
      err.statusCode = 404;
      throw err;
    }
    if (ret.status === 'Posted') {
      return { alreadyPosted: true, purchaseReturn: ret };
    }

    const grn = await GoodsReceiptNote.findById(ret.grnId).session(session);
    if (!grn || grn.status !== 'Posted') {
      const err = new Error('Purchase return must reference a Posted GRN.');
      err.statusCode = 400;
      throw err;
    }

    const idempotencyKey = `PRET_POST:${ret._id}`;
    let total = 0;

    for (let idx = 0; idx < ret.items.length; idx++) {
      const line = ret.items[idx];
      const grnLine = grn.items.find((g) => String(g.productId) === String(line.productId));
      if (!grnLine || line.returnQty > (grnLine.acceptedQty || 0)) {
        const err = new Error(`Return qty for product ${line.productName || line.productId} exceeds accepted GRN qty.`);
        err.statusCode = 400;
        throw err;
      }

      const product = await Product.findById(line.productId).select('name purchasePrice').session(session).lean();
      const unitCost = line.unitPrice || grnLine.unitPrice || product?.purchasePrice || 0;
      line.lineTotal = Number((line.returnQty * unitCost).toFixed(2));
      total += line.lineTotal;

      await postStockMovement({
        companyId: ret.companyId,
        productId: line.productId,
        warehouseId: ret.warehouseId,
        locationId: line.locationId || grnLine.locationId || null,
        batchNumber: line.batchNumber || grnLine.batchNumber || '',
        qtyIn: 0,
        qtyOut: line.returnQty,
        bucket: 'onHand',
        unitCost,
        transactionType: 'PURCHASE_RETURN',
        referenceDocType: 'PurchaseReturn',
        referenceDocId: ret._id,
        referenceDocNumber: ret.returnNumber,
        remarks: line.reason || ret.reason || `Returned against ${grn.grnNumber}`,
        idempotencyKey: `${idempotencyKey}:LINE:${idx}`,
        user,
        session,
      });
    }

    ret.totalAmount = Number(total.toFixed(2));
    ret.status = 'Posted';
    ret.postedAt = new Date();
    ret.idempotencyKey = idempotencyKey;
    await ret.save({ session });

    await recordAudit({
      companyId: ret.companyId,
      user,
      action: 'POST_PURCHASE_RETURN',
      module: 'purchases',
      recordId: ret._id,
      referenceDoc: ret.returnNumber,
      description: `Posted Purchase Return ${ret.returnNumber} against ${grn.grnNumber}`,
      ipAddress,
      session,
    });

    return { alreadyPosted: false, purchaseReturn: ret };
  });
}
