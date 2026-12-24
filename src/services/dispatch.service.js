import DispatchOrder from '@/models/DispatchOrder';
import SalesOrder from '@/models/SalesOrder';
import { withTransaction } from '@/lib/mongodb';
import { generateDocumentNumber } from './numbering.service';
import { postStockMovement, consumeReservationsForDispatch } from './inventory.service';
import { recordAudit } from './audit.service';
import { createNotification } from './notification.service';

/**
 * Ships a Dispatch Order (supports partial dispatch):
 * - Validates dispatchQty <= unshipped remaining qty on Sales Order.
 * - Consumes reserved stock and deducts on-hand inventory via immutable ledger.
 * - Updates SO cumulative dispatchedQty, remainingQty, and status.
 * - Generates Delivery Challan number if not present.
 * - Idempotent via shipIdempotencyKey.
 */
export async function shipDispatchOrder(dispatchId, user, ipAddress = '') {
  return withTransaction(async (session) => {
    const dispatch = await DispatchOrder.findById(dispatchId).session(session);
    if (!dispatch) {
      const err = new Error('Dispatch order not found');
      err.statusCode = 404;
      throw err;
    }
    if (['Dispatched', 'In Transit', 'Delivered', 'Partially Delivered'].includes(dispatch.status)) {
      return { alreadyShipped: true, dispatch };
    }
    if (['Cancelled', 'Rejected'].includes(dispatch.status)) {
      const err = new Error(`Cannot ship dispatch in status "${dispatch.status}".`);
      err.statusCode = 400;
      throw err;
    }

    const so = await SalesOrder.findById(dispatch.salesOrderId).session(session);
    if (!so) {
      const err = new Error('Referenced Sales Order not found');
      err.statusCode = 404;
      throw err;
    }

    const shipKey = `DO_SHIP:${dispatch._id}`;

    for (let idx = 0; idx < dispatch.items.length; idx++) {
      const dItem = dispatch.items[idx];
      const soLine = so.items.find((s) => String(s.productId) === String(dItem.productId));
      if (!soLine) {
        const err = new Error(`Product ${dItem.productSku || dItem.productId} is not part of Sales Order ${so.soNumber}.`);
        err.statusCode = 400;
        throw err;
      }

      const remaining = Math.max(0, soLine.quantity - (soLine.dispatchedQty || 0));
      if (dItem.dispatchQty > remaining + 0.001) {
        const err = new Error(
          `Dispatch qty (${dItem.dispatchQty}) exceeds unshipped remaining qty (${remaining}) for ${soLine.productSku} on ${so.soNumber}.`
        );
        err.statusCode = 400;
        throw err;
      }

      // First release/consume reservation so availableQty calculation remains accurate
      await consumeReservationsForDispatch({
        companyId: dispatch.companyId,
        referenceDocType: 'SalesOrder',
        referenceDocId: so._id,
        productId: dItem.productId,
        warehouseId: dispatch.warehouseId,
        qtyToConsume: dItem.dispatchQty,
        session,
      });

      // Deduct on-hand stock and append immutable ledger entry
      await postStockMovement({
        companyId: dispatch.companyId,
        productId: dItem.productId,
        warehouseId: dispatch.warehouseId,
        locationId: dItem.locationId || null,
        sourceLocationId: dItem.locationId || null,
        batchNumber: dItem.batchNumber || '',
        qtyIn: 0,
        qtyOut: dItem.dispatchQty,
        bucket: 'onHand',
        unitCost: dItem.unitPrice || soLine.unitPrice || 0,
        transactionType: 'DISPATCH_OUT',
        referenceDocType: 'DispatchOrder',
        referenceDocId: dispatch._id,
        referenceDocNumber: dispatch.dispatchNumber,
        remarks: `Dispatched against ${so.soNumber}`,
        idempotencyKey: `${shipKey}:LINE:${idx}`,
        user,
        session,
      });

      dItem.pickedQty = dItem.pickedQty || dItem.dispatchQty;
      dItem.packedQty = dItem.packedQty || dItem.dispatchQty;

      soLine.dispatchedQty = Number(((soLine.dispatchedQty || 0) + dItem.dispatchQty).toFixed(4));
      soLine.reservedQty = Math.max(0, Number(((soLine.reservedQty || 0) - dItem.dispatchQty).toFixed(4)));
      soLine.remainingQty = Math.max(0, Number((soLine.quantity - soLine.dispatchedQty).toFixed(4)));
    }

    const allShipped = so.items.every((s) => (s.dispatchedQty || 0) >= s.quantity - 0.001);
    const anyShipped = so.items.some((s) => (s.dispatchedQty || 0) > 0);
    so.status = allShipped ? 'Fully Dispatched' : anyShipped ? 'Partially Dispatched' : so.status;
    await so.save({ session });

    if (!dispatch.challanNumber) {
      dispatch.challanNumber = await generateDocumentNumber('DC', { companyId: dispatch.companyId, session });
    }
    dispatch.status = 'Dispatched';
    dispatch.shippedAt = new Date();
    dispatch.shipIdempotencyKey = shipKey;
    dispatch.approvalHistory.push({
      action: 'SHIP',
      status: 'Dispatched',
      by: user?.id,
      byName: user?.name || '',
      remarks: `Dispatched with challan ${dispatch.challanNumber}`,
      at: new Date(),
    });
    await dispatch.save({ session });

    await recordAudit({
      companyId: dispatch.companyId,
      user,
      action: 'SHIP_DISPATCH',
      module: 'dispatch',
      recordId: dispatch._id,
      referenceDoc: dispatch.dispatchNumber,
      description: `Dispatched ${dispatch.dispatchNumber} for SO ${so.soNumber} (Challan: ${dispatch.challanNumber})`,
      ipAddress,
      session,
    });

    await createNotification({
      companyId: dispatch.companyId,
      targetRoles: ['SUPER_ADMIN', 'ADMIN', 'SALES_MANAGER', 'DISPATCH_MANAGER'],
      category: 'DISPATCH',
      severity: 'info',
      title: `Shipment Dispatched: ${dispatch.dispatchNumber}`,
      message: `Order ${so.soNumber} dispatched under challan ${dispatch.challanNumber}.`,
      link: '/dispatch',
      referenceDoc: dispatch.dispatchNumber,
      session,
    });

    return { alreadyShipped: false, dispatch, salesOrder: so };
  });
}

/**
 * Confirms delivery of a Dispatch Order (Proof of Delivery).
 */
export async function confirmDelivery(dispatchId, { deliveredItems, proofOfDeliveryNote }, user, ipAddress = '') {
  return withTransaction(async (session) => {
    const dispatch = await DispatchOrder.findById(dispatchId).session(session);
    if (!dispatch) {
      const err = new Error('Dispatch order not found');
      err.statusCode = 404;
      throw err;
    }

    let allDelivered = true;
    for (const item of dispatch.items) {
      const match = (deliveredItems || []).find((d) => String(d.productId) === String(item.productId));
      item.deliveredQty = match ? Number(match.deliveredQty) : item.dispatchQty;
      if (item.deliveredQty < item.dispatchQty - 0.001) {
        allDelivered = false;
      }
    }

    dispatch.status = allDelivered ? 'Delivered' : 'Partially Delivered';
    dispatch.actualDeliveryDate = new Date();
    dispatch.deliveredAt = new Date();
    dispatch.proofOfDeliveryNote = proofOfDeliveryNote || dispatch.proofOfDeliveryNote;
    dispatch.approvalHistory.push({
      action: 'DELIVER',
      status: dispatch.status,
      by: user?.id,
      byName: user?.name || '',
      remarks: proofOfDeliveryNote || 'Delivery confirmed',
      at: new Date(),
    });
    await dispatch.save({ session });

    // If SO is fully dispatched & all dispatches delivered, mark SO Completed
    const so = await SalesOrder.findById(dispatch.salesOrderId).session(session);
    if (so && so.status === 'Fully Dispatched') {
      const pendingDispatches = await DispatchOrder.countDocuments({
        salesOrderId: so._id,
        status: { $nin: ['Delivered', 'Cancelled', 'Rejected'] },
      }).session(session);
      if (pendingDispatches === 0) {
        so.status = 'Completed';
        await so.save({ session });
      }
    }

    await recordAudit({
      companyId: dispatch.companyId,
      user,
      action: 'CONFIRM_DELIVERY',
      module: 'dispatch',
      recordId: dispatch._id,
      referenceDoc: dispatch.dispatchNumber,
      description: `Confirmed ${dispatch.status} for ${dispatch.dispatchNumber}`,
      ipAddress,
      session,
    });

    await createNotification({
      companyId: dispatch.companyId,
      targetRoles: ['SUPER_ADMIN', 'ADMIN', 'SALES_MANAGER', 'DISPATCH_MANAGER'],
      category: 'DISPATCH',
      severity: 'success',
      title: `Delivery Confirmed: ${dispatch.dispatchNumber}`,
      message: `Dispatch ${dispatch.dispatchNumber} marked as ${dispatch.status}.`,
      link: '/dispatch',
      referenceDoc: dispatch.dispatchNumber,
      session,
    });

    return dispatch;
  });
}
