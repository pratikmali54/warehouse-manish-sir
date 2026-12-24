import SalesOrder from '@/models/SalesOrder';
import SalesReturn from '@/models/SalesReturn';
import { withTransaction } from '@/lib/mongodb';
import { reserveStock, releaseReservations, postStockMovement } from './inventory.service';
import { recordAudit } from './audit.service';
import { createNotification } from './notification.service';

/**
 * Approves a Sales Order, checks stock availability, and reserves inventory.
 * Prevents overselling unless allowBackorder is explicitly enabled.
 */
export async function approveAndReserveSalesOrder(orderId, user, ipAddress = '') {
  return withTransaction(async (session) => {
    const so = await SalesOrder.findById(orderId).session(session);
    if (!so) {
      const err = new Error('Sales order not found');
      err.statusCode = 404;
      throw err;
    }
    if (['Reserved', 'Released', 'Completed', 'Fully Dispatched'].includes(so.status)) {
      return { alreadyReserved: true, salesOrder: so };
    }
    if (!['Draft', 'Submitted', 'Pending Approval', 'Approved', 'Stock Checked'].includes(so.status)) {
      const err = new Error(`Sales order in status "${so.status}" cannot be reserved.`);
      err.statusCode = 400;
      throw err;
    }

    for (const item of so.items) {
      const needQty = Math.max(0, item.quantity - (item.reservedQty || 0) - (item.dispatchedQty || 0));
      if (needQty <= 0) continue;

      const res = await reserveStock({
        companyId: so.companyId,
        productId: item.productId,
        warehouseId: so.warehouseId,
        quantity: needQty,
        referenceDocType: 'SalesOrder',
        referenceDocId: so._id,
        referenceDocNumber: so.soNumber,
        allowBackorder: so.allowBackorder,
        user,
        session,
      });

      item.reservedQty = Number(((item.reservedQty || 0) + res.reservedQty).toFixed(4));
      item.backorderQty = Number(res.backorderQty.toFixed(4));
      item.remainingQty = Math.max(0, Number((item.quantity - (item.dispatchedQty || 0)).toFixed(4)));
    }

    so.status = 'Reserved';
    so.approvalHistory.push({
      action: 'APPROVE_RESERVE',
      status: 'Reserved',
      by: user?.id,
      byName: user?.name || '',
      remarks: 'Order approved and inventory reserved',
      at: new Date(),
    });
    await so.save({ session });

    await recordAudit({
      companyId: so.companyId,
      user,
      action: 'APPROVE_SALES_ORDER',
      module: 'sales',
      recordId: so._id,
      referenceDoc: so.soNumber,
      description: `Approved and reserved stock for Sales Order ${so.soNumber}`,
      ipAddress,
      session,
    });

    await createNotification({
      companyId: so.companyId,
      targetRoles: ['SUPER_ADMIN', 'ADMIN', 'DISPATCH_MANAGER', 'WAREHOUSE_MANAGER'],
      category: 'SALES',
      severity: 'success',
      title: `Sales Order Reserved: ${so.soNumber}`,
      message: `Stock has been reserved for ${so.soNumber} and it is ready for release/dispatch.`,
      link: '/sales/orders',
      referenceDoc: so.soNumber,
      session,
    });

    return { alreadyReserved: false, salesOrder: so };
  });
}

/**
 * Cancels a Sales Order and releases any active stock reservations.
 */
export async function cancelSalesOrder(orderId, reason, user, ipAddress = '') {
  return withTransaction(async (session) => {
    const so = await SalesOrder.findById(orderId).session(session);
    if (!so) {
      const err = new Error('Sales order not found');
      err.statusCode = 404;
      throw err;
    }
    if (so.status === 'Cancelled') {
      return { alreadyCancelled: true, salesOrder: so };
    }
    if (['Partially Dispatched', 'Fully Dispatched', 'Completed'].includes(so.status)) {
      const err = new Error(`Cannot cancel Sales Order ${so.soNumber} after dispatch has started.`);
      err.statusCode = 400;
      throw err;
    }

    const releasedQty = await releaseReservations({
      companyId: so.companyId,
      referenceDocType: 'SalesOrder',
      referenceDocId: so._id,
      session,
    });

    for (const item of so.items) {
      item.reservedQty = 0;
    }

    so.status = 'Cancelled';
    so.approvalHistory.push({
      action: 'CANCEL',
      status: 'Cancelled',
      by: user?.id,
      byName: user?.name || '',
      remarks: reason || `Cancelled (released ${releasedQty} reserved units)`,
      at: new Date(),
    });
    await so.save({ session });

    await recordAudit({
      companyId: so.companyId,
      user,
      action: 'CANCEL_SALES_ORDER',
      module: 'sales',
      recordId: so._id,
      referenceDoc: so.soNumber,
      description: `Cancelled ${so.soNumber}; released ${releasedQty} reserved units.`,
      ipAddress,
      session,
    });

    return { alreadyCancelled: false, releasedQty, salesOrder: so };
  });
}

/**
 * Posts a Sales Return, restoring accepted quantity to available stock
 * and routing damaged quantity to damaged bucket.
 */
export async function postSalesReturn(returnId, user, ipAddress = '') {
  return withTransaction(async (session) => {
    const ret = await SalesReturn.findById(returnId).session(session);
    if (!ret) {
      const err = new Error('Sales return not found');
      err.statusCode = 404;
      throw err;
    }
    if (ret.status === 'Posted') {
      return { alreadyPosted: true, salesReturn: ret };
    }

    const key = `SRET_POST:${ret._id}`;
    let total = 0;

    for (let idx = 0; idx < ret.items.length; idx++) {
      const line = ret.items[idx];
      const accepted = Number(line.acceptedQty || 0);
      const damaged = Number(line.damagedQty || 0);
      if (accepted + damaged > line.receivedQty + 0.001) {
        const err = new Error(`Accepted + damaged exceeds received qty for ${line.productName}`);
        err.statusCode = 400;
        throw err;
      }

      if (accepted > 0) {
        await postStockMovement({
          companyId: ret.companyId,
          productId: line.productId,
          warehouseId: ret.warehouseId,
          locationId: line.locationId || null,
          batchNumber: line.batchNumber || '',
          qtyIn: accepted,
          qtyOut: 0,
          bucket: 'onHand',
          unitCost: line.unitPrice || 0,
          transactionType: 'SALES_RETURN',
          referenceDocType: 'SalesReturn',
          referenceDocId: ret._id,
          referenceDocNumber: ret.returnNumber,
          remarks: line.reason || ret.reason || 'Accepted customer return',
          idempotencyKey: `${key}:ACC:${idx}`,
          user,
          session,
        });
      }

      if (damaged > 0) {
        await postStockMovement({
          companyId: ret.companyId,
          productId: line.productId,
          warehouseId: ret.warehouseId,
          locationId: line.locationId || null,
          batchNumber: line.batchNumber || '',
          qtyIn: damaged,
          qtyOut: 0,
          bucket: 'quarantine',
          unitCost: line.unitPrice || 0,
          transactionType: 'SALES_RETURN_QUARANTINE',
          referenceDocType: 'SalesReturn',
          referenceDocId: ret._id,
          referenceDocNumber: ret.returnNumber,
          remarks: line.reason || 'Damaged customer return moved to quarantine',
          idempotencyKey: `${key}:DMG:${idx}`,
          user,
          session,
        });
      }

      line.lineTotal = Number((line.receivedQty * (line.unitPrice || 0)).toFixed(2));
      total += line.lineTotal;
    }

    ret.totalAmount = Number(total.toFixed(2));
    ret.status = 'Posted';
    ret.postedAt = new Date();
    ret.idempotencyKey = key;
    await ret.save({ session });

    await recordAudit({
      companyId: ret.companyId,
      user,
      action: 'POST_SALES_RETURN',
      module: 'sales',
      recordId: ret._id,
      referenceDoc: ret.returnNumber,
      description: `Posted Sales Return ${ret.returnNumber}`,
      ipAddress,
      session,
    });

    return { alreadyPosted: false, salesReturn: ret };
  });
}
