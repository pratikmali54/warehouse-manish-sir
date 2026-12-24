import StockTransfer from '@/models/StockTransfer';
import StockAdjustment from '@/models/StockAdjustment';
import StockCount from '@/models/StockCount';
import Product from '@/models/Product';
import { withTransaction } from '@/lib/mongodb';
import { postStockMovement } from './inventory.service';
import { recordAudit } from './audit.service';
import { createNotification } from './notification.service';

/**
 * Ships an approved Stock Transfer:
 * - Reduces source warehouse available/on-hand stock.
 * - Tracks in-transit stock at destination warehouse.
 * - Does NOT add destination available stock until receipt is confirmed.
 */
export async function shipStockTransfer(transferId, user, ipAddress = '') {
  return withTransaction(async (session) => {
    const transfer = await StockTransfer.findById(transferId).session(session);
    if (!transfer) {
      const err = new Error('Stock transfer not found');
      err.statusCode = 404;
      throw err;
    }
    if (transfer.status === 'In Transit' || transfer.status === 'Completed') {
      return { alreadyShipped: true, transfer };
    }
    if (!['Approved', 'Picked'].includes(transfer.status)) {
      const err = new Error(`Stock transfer must be Approved/Picked before shipping (current: ${transfer.status}).`);
      err.statusCode = 400;
      throw err;
    }

    const shipKey = `ST_SHIP:${transfer._id}`;

    for (let idx = 0; idx < transfer.items.length; idx++) {
      const item = transfer.items[idx];
      const qty = item.pickedQty > 0 ? item.pickedQty : item.requestedQty;
      const product = await Product.findById(item.productId).select('purchasePrice sku name').session(session).lean();
      const unitCost = item.unitCost || product?.purchasePrice || 0;

      // Deduct from source warehouse on-hand
      await postStockMovement({
        companyId: transfer.companyId,
        productId: item.productId,
        warehouseId: transfer.sourceWarehouseId,
        locationId: item.sourceLocationId || null,
        sourceLocationId: item.sourceLocationId || null,
        batchNumber: item.batchNumber || '',
        qtyIn: 0,
        qtyOut: qty,
        bucket: 'onHand',
        unitCost,
        transactionType: 'TRANSFER_OUT',
        referenceDocType: 'StockTransfer',
        referenceDocId: transfer._id,
        referenceDocNumber: transfer.transferNumber,
        remarks: `Transfer shipped to destination warehouse`,
        idempotencyKey: `${shipKey}:OUT:${idx}`,
        user,
        session,
      });

      // Increment destination warehouse in-transit bucket (NOT available yet)
      await postStockMovement({
        companyId: transfer.companyId,
        productId: item.productId,
        warehouseId: transfer.destinationWarehouseId,
        locationId: item.destinationLocationId || null,
        destinationLocationId: item.destinationLocationId || null,
        batchNumber: item.batchNumber || '',
        qtyIn: qty,
        qtyOut: 0,
        bucket: 'inTransit',
        unitCost,
        transactionType: 'TRANSFER_OUT',
        referenceDocType: 'StockTransfer',
        referenceDocId: transfer._id,
        referenceDocNumber: transfer.transferNumber,
        remarks: `Transfer marked in-transit at destination`,
        idempotencyKey: `${shipKey}:TRN:${idx}`,
        user,
        session,
      });

      item.shippedQty = qty;
      item.unitCost = unitCost;
    }

    transfer.status = 'In Transit';
    transfer.shippedAt = new Date();
    transfer.shipIdempotencyKey = shipKey;
    transfer.approvalHistory.push({
      action: 'SHIP',
      status: 'In Transit',
      by: user?.id,
      byName: user?.name || '',
      remarks: 'Stock dispatched from source warehouse',
      at: new Date(),
    });
    await transfer.save({ session });

    await recordAudit({
      companyId: transfer.companyId,
      user,
      action: 'SHIP_TRANSFER',
      module: 'warehouses',
      recordId: transfer._id,
      referenceDoc: transfer.transferNumber,
      description: `Shipped transfer ${transfer.transferNumber} (now In Transit)`,
      ipAddress,
      session,
    });

    await createNotification({
      companyId: transfer.companyId,
      targetRoles: ['SUPER_ADMIN', 'ADMIN', 'WAREHOUSE_MANAGER', 'STOREKEEPER'],
      category: 'WAREHOUSE',
      severity: 'info',
      title: `Transfer In Transit: ${transfer.transferNumber}`,
      message: `Stock transfer ${transfer.transferNumber} has shipped and is awaiting receipt.`,
      link: '/warehouses/transfers',
      referenceDoc: transfer.transferNumber,
      session,
    });

    return { alreadyShipped: false, transfer };
  });
}

/**
 * Receives an In-Transit Stock Transfer at destination warehouse.
 */
export async function receiveStockTransfer(transferId, receivedItems, user, ipAddress = '') {
  return withTransaction(async (session) => {
    const transfer = await StockTransfer.findById(transferId).session(session);
    if (!transfer) {
      const err = new Error('Stock transfer not found');
      err.statusCode = 404;
      throw err;
    }
    if (transfer.status === 'Completed' || transfer.status === 'Received') {
      return { alreadyReceived: true, transfer };
    }
    if (transfer.status !== 'In Transit' && transfer.status !== 'Partially Received') {
      const err = new Error(`Transfer must be In Transit to receive (current: ${transfer.status}).`);
      err.statusCode = 400;
      throw err;
    }

    const rcvKey = `ST_RCV:${transfer._id}`;

    for (let idx = 0; idx < transfer.items.length; idx++) {
      const item = transfer.items[idx];
      const match = (receivedItems || []).find((r) => String(r.productId) === String(item.productId));
      const goodQty = match ? Number(match.receivedQty) : item.shippedQty;
      const dmgQty = match ? Number(match.damagedQty || 0) : 0;
      const shortageQty = Math.max(0, item.shippedQty - goodQty - dmgQty);

      if (goodQty + dmgQty > item.shippedQty + 0.001) {
        const err = new Error(`Received + damaged qty cannot exceed shipped qty (${item.shippedQty}) for ${item.productSku}.`);
        err.statusCode = 400;
        throw err;
      }

      // Reduce in-transit bucket
      await postStockMovement({
        companyId: transfer.companyId,
        productId: item.productId,
        warehouseId: transfer.destinationWarehouseId,
        locationId: item.destinationLocationId || null,
        batchNumber: item.batchNumber || '',
        qtyIn: 0,
        qtyOut: item.shippedQty,
        bucket: 'inTransit',
        unitCost: item.unitCost,
        transactionType: 'TRANSFER_IN',
        referenceDocType: 'StockTransfer',
        referenceDocId: transfer._id,
        referenceDocNumber: transfer.transferNumber,
        remarks: `In-transit cleared on transfer receipt`,
        idempotencyKey: `${rcvKey}:CLR:${idx}`,
        user,
        session,
      });

      if (goodQty > 0) {
        await postStockMovement({
          companyId: transfer.companyId,
          productId: item.productId,
          warehouseId: transfer.destinationWarehouseId,
          locationId: match?.destinationLocationId || item.destinationLocationId || null,
          destinationLocationId: match?.destinationLocationId || item.destinationLocationId || null,
          batchNumber: item.batchNumber || '',
          qtyIn: goodQty,
          qtyOut: 0,
          bucket: 'onHand',
          unitCost: item.unitCost,
          transactionType: 'TRANSFER_IN',
          referenceDocType: 'StockTransfer',
          referenceDocId: transfer._id,
          referenceDocNumber: transfer.transferNumber,
          remarks: `Transfer received at destination warehouse`,
          idempotencyKey: `${rcvKey}:IN:${idx}`,
          user,
          session,
        });
      }

      if (dmgQty > 0) {
        await postStockMovement({
          companyId: transfer.companyId,
          productId: item.productId,
          warehouseId: transfer.destinationWarehouseId,
          locationId: match?.destinationLocationId || item.destinationLocationId || null,
          batchNumber: item.batchNumber || '',
          qtyIn: dmgQty,
          qtyOut: 0,
          bucket: 'damaged',
          unitCost: item.unitCost,
          transactionType: 'TRANSFER_DAMAGE',
          referenceDocType: 'StockTransfer',
          referenceDocId: transfer._id,
          referenceDocNumber: transfer.transferNumber,
          remarks: `Damaged in transit during transfer ${transfer.transferNumber}`,
          idempotencyKey: `${rcvKey}:DMG:${idx}`,
          user,
          session,
        });
      }

      item.receivedQty = goodQty;
      item.damagedQty = dmgQty;
      item.shortageQty = shortageQty;
    }

    transfer.status = 'Completed';
    transfer.receivedAt = new Date();
    transfer.receiveIdempotencyKey = rcvKey;
    transfer.approvalHistory.push({
      action: 'RECEIVE',
      status: 'Completed',
      by: user?.id,
      byName: user?.name || '',
      remarks: 'Stock received at destination warehouse',
      at: new Date(),
    });
    await transfer.save({ session });

    await recordAudit({
      companyId: transfer.companyId,
      user,
      action: 'RECEIVE_TRANSFER',
      module: 'warehouses',
      recordId: transfer._id,
      referenceDoc: transfer.transferNumber,
      description: `Completed receipt for transfer ${transfer.transferNumber}`,
      ipAddress,
      session,
    });

    await createNotification({
      companyId: transfer.companyId,
      targetRoles: ['SUPER_ADMIN', 'ADMIN', 'WAREHOUSE_MANAGER', 'INVENTORY_MANAGER'],
      category: 'WAREHOUSE',
      severity: 'success',
      title: `Transfer Completed: ${transfer.transferNumber}`,
      message: `Transfer ${transfer.transferNumber} has been received into destination stock.`,
      link: '/warehouses/transfers',
      referenceDoc: transfer.transferNumber,
      session,
    });

    return { alreadyReceived: false, transfer };
  });
}

/**
 * Posts a Stock Adjustment (opening stock, manual adjustment, damage/expiry write-off).
 */
export async function postStockAdjustment(adjustmentId, user, ipAddress = '') {
  return withTransaction(async (session) => {
    const adj = await StockAdjustment.findById(adjustmentId).session(session);
    if (!adj) {
      const err = new Error('Stock adjustment not found');
      err.statusCode = 404;
      throw err;
    }
    if (adj.status === 'Posted') {
      return { alreadyPosted: true, adjustment: adj };
    }

    const idempotencyKey = `SA_POST:${adj._id}`;

    for (let idx = 0; idx < adj.items.length; idx++) {
      const item = adj.items[idx];
      const isOpening = adj.type === 'Opening Stock';

      if (item.direction === 'IN') {
        await postStockMovement({
          companyId: adj.companyId,
          productId: item.productId,
          warehouseId: adj.warehouseId,
          locationId: item.locationId || null,
          batchNumber: item.batchNumber || '',
          qtyIn: item.quantity,
          qtyOut: 0,
          bucket: 'onHand',
          unitCost: item.unitCost || 0,
          transactionType: isOpening ? 'OPENING_STOCK' : 'ADJUSTMENT_IN',
          referenceDocType: 'StockAdjustment',
          referenceDocId: adj._id,
          referenceDocNumber: adj.adjustmentNumber,
          remarks: item.reason || adj.reason || adj.type,
          idempotencyKey: `${idempotencyKey}:LINE:${idx}`,
          user,
          session,
        });
      } else if (item.direction === 'OUT') {
        await postStockMovement({
          companyId: adj.companyId,
          productId: item.productId,
          warehouseId: adj.warehouseId,
          locationId: item.locationId || null,
          batchNumber: item.batchNumber || '',
          qtyIn: 0,
          qtyOut: item.quantity,
          bucket: 'onHand',
          unitCost: item.unitCost || 0,
          transactionType: 'ADJUSTMENT_OUT',
          referenceDocType: 'StockAdjustment',
          referenceDocId: adj._id,
          referenceDocNumber: adj.adjustmentNumber,
          remarks: item.reason || adj.reason || adj.type,
          idempotencyKey: `${idempotencyKey}:LINE:${idx}`,
          user,
          session,
        });
      } else if (item.direction === 'DAMAGE' || item.direction === 'EXPIRED') {
        await postStockMovement({
          companyId: adj.companyId,
          productId: item.productId,
          warehouseId: adj.warehouseId,
          locationId: item.locationId || null,
          batchNumber: item.batchNumber || '',
          qtyIn: 0,
          qtyOut: item.quantity,
          bucket: 'onHand',
          unitCost: item.unitCost || 0,
          transactionType: item.direction === 'DAMAGE' ? 'DAMAGE_WRITE_OFF' : 'EXPIRY_WRITE_OFF',
          referenceDocType: 'StockAdjustment',
          referenceDocId: adj._id,
          referenceDocNumber: adj.adjustmentNumber,
          remarks: item.reason || adj.reason || adj.type,
          idempotencyKey: `${idempotencyKey}:OUT:${idx}`,
          user,
          session,
        });
        await postStockMovement({
          companyId: adj.companyId,
          productId: item.productId,
          warehouseId: adj.warehouseId,
          locationId: item.locationId || null,
          batchNumber: item.batchNumber || '',
          qtyIn: item.quantity,
          qtyOut: 0,
          bucket: item.direction === 'DAMAGE' ? 'damaged' : 'expired',
          unitCost: item.unitCost || 0,
          transactionType: item.direction === 'DAMAGE' ? 'DAMAGE_WRITE_OFF' : 'EXPIRY_WRITE_OFF',
          referenceDocType: 'StockAdjustment',
          referenceDocId: adj._id,
          referenceDocNumber: adj.adjustmentNumber,
          remarks: item.reason || `Moved to ${item.direction.toLowerCase()} bucket`,
          idempotencyKey: `${idempotencyKey}:BKT:${idx}`,
          user,
          session,
        });
      }
    }

    adj.status = 'Posted';
    adj.postedAt = new Date();
    adj.idempotencyKey = idempotencyKey;
    adj.approvalHistory.push({
      action: 'POST',
      status: 'Posted',
      by: user?.id,
      byName: user?.name || '',
      remarks: 'Adjustment posted to stock ledger',
      at: new Date(),
    });
    await adj.save({ session });

    await recordAudit({
      companyId: adj.companyId,
      user,
      action: 'POST_STOCK_ADJUSTMENT',
      module: 'inventory',
      recordId: adj._id,
      referenceDoc: adj.adjustmentNumber,
      description: `Posted ${adj.type} ${adj.adjustmentNumber}`,
      ipAddress,
      session,
    });

    return { alreadyPosted: false, adjustment: adj };
  });
}

/**
 * Reconciles a Physical Stock Count and posts variance adjustments.
 */
export async function reconcileStockCount(countId, user, ipAddress = '') {
  return withTransaction(async (session) => {
    const sc = await StockCount.findById(countId).session(session);
    if (!sc) {
      const err = new Error('Stock count not found');
      err.statusCode = 404;
      throw err;
    }
    if (sc.status === 'Reconciled') {
      return { alreadyReconciled: true, stockCount: sc };
    }

    const key = `SC_REC:${sc._id}`;
    for (let idx = 0; idx < sc.items.length; idx++) {
      const item = sc.items[idx];
      const variance = Number(((item.physicalQty || 0) - (item.systemQty || 0)).toFixed(4));
      item.varianceQty = variance;
      if (Math.abs(variance) < 0.001) continue;

      await postStockMovement({
        companyId: sc.companyId,
        productId: item.productId,
        warehouseId: sc.warehouseId,
        locationId: item.locationId || null,
        batchNumber: item.batchNumber || '',
        qtyIn: variance > 0 ? variance : 0,
        qtyOut: variance < 0 ? Math.abs(variance) : 0,
        bucket: 'onHand',
        unitCost: item.unitCost || 0,
        transactionType: variance > 0 ? 'RECONCILIATION_IN' : 'RECONCILIATION_OUT',
        referenceDocType: 'StockCount',
        referenceDocId: sc._id,
        referenceDocNumber: sc.countNumber,
        remarks: `Physical verification reconciliation (system: ${item.systemQty}, physical: ${item.physicalQty})`,
        idempotencyKey: `${key}:LINE:${idx}`,
        user,
        session,
      });
    }

    sc.status = 'Reconciled';
    sc.reconciledAt = new Date();
    sc.idempotencyKey = key;
    sc.approvalHistory.push({
      action: 'RECONCILE',
      status: 'Reconciled',
      by: user?.id,
      byName: user?.name || '',
      remarks: 'Physical stock variances reconciled',
      at: new Date(),
    });
    await sc.save({ session });

    await recordAudit({
      companyId: sc.companyId,
      user,
      action: 'RECONCILE_STOCK_COUNT',
      module: 'inventory',
      recordId: sc._id,
      referenceDoc: sc.countNumber,
      description: `Reconciled physical stock count ${sc.countNumber}`,
      ipAddress,
      session,
    });

    return { alreadyReconciled: false, stockCount: sc };
  });
}
