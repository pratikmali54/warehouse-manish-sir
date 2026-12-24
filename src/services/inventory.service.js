import Inventory from '@/models/Inventory';
import StockLedger from '@/models/StockLedger';
import StockReservation from '@/models/StockReservation';
import Product from '@/models/Product';
import { DEFAULT_COMPANY_ID } from '@/lib/constants';
import { generateDocumentNumber } from './numbering.service';
import { createNotification } from './notification.service';

function normalizeKey(val) {
  return String(val || '').trim().toUpperCase();
}

export async function getOrCreateInventoryDoc({
  companyId = DEFAULT_COMPANY_ID,
  productId,
  warehouseId,
  locationId = null,
  batchNumber = '',
  serialNumber = '',
  manufacturingDate = null,
  expiryDate = null,
  session = null,
}) {
  const filter = {
    companyId,
    productId,
    warehouseId,
    locationId: locationId || null,
    batchNumber: normalizeKey(batchNumber),
    serialNumber: normalizeKey(serialNumber),
  };

  let inv = await Inventory.findOne(filter).session(session || null);
  if (!inv) {
    const [created] = await Inventory.create(
      [
        {
          ...filter,
          manufacturingDate: manufacturingDate || null,
          expiryDate: expiryDate || null,
          onHandQty: 0,
          reservedQty: 0,
          allocatedQty: 0,
          inTransitQty: 0,
          damagedQty: 0,
          quarantineQty: 0,
          expiredQty: 0,
          blockedQty: 0,
          availableQty: 0,
          weightedAvgCost: 0,
          totalValue: 0,
        },
      ],
      session ? { session } : undefined
    );
    inv = created;
  }
  return inv;
}

/**
 * Returns total aggregated available & on-hand stock for a product in a warehouse.
 */
export async function getProductWarehouseBalance(productId, warehouseId, companyId = DEFAULT_COMPANY_ID, session = null) {
  const docs = await Inventory.find({ companyId, productId, warehouseId })
    .session(session || null)
    .lean();

  return docs.reduce(
    (acc, d) => {
      acc.onHandQty += d.onHandQty || 0;
      acc.reservedQty += d.reservedQty || 0;
      acc.allocatedQty += d.allocatedQty || 0;
      acc.inTransitQty += d.inTransitQty || 0;
      acc.damagedQty += d.damagedQty || 0;
      acc.quarantineQty += d.quarantineQty || 0;
      acc.expiredQty += d.expiredQty || 0;
      acc.availableQty += d.availableQty || 0;
      acc.totalValue += d.totalValue || 0;
      return acc;
    },
    {
      onHandQty: 0,
      reservedQty: 0,
      allocatedQty: 0,
      inTransitQty: 0,
      damagedQty: 0,
      quarantineQty: 0,
      expiredQty: 0,
      availableQty: 0,
      totalValue: 0,
    }
  );
}

/**
 * Atomically posts a single stock movement and appends an immutable ledger entry.
 * Idempotent when `idempotencyKey` is supplied.
 */
export async function postStockMovement({
  companyId = DEFAULT_COMPANY_ID,
  productId,
  warehouseId,
  locationId = null,
  sourceLocationId = null,
  destinationLocationId = null,
  batchNumber = '',
  serialNumber = '',
  manufacturingDate = null,
  expiryDate = null,
  qtyIn = 0,
  qtyOut = 0,
  bucket = 'onHand', // 'onHand' | 'damaged' | 'quarantine' | 'expired' | 'inTransit'
  unitCost = 0,
  transactionType,
  referenceDocType,
  referenceDocId = '',
  referenceDocNumber = '',
  remarks = '',
  idempotencyKey = null,
  user = null,
  allowNegative = false,
  session = null,
}) {
  if (idempotencyKey) {
    const existing = await StockLedger.findOne({ idempotencyKey }).session(session || null).lean();
    if (existing) {
      return { skippedDuplicate: true, ledgerEntry: existing };
    }
  }

  const inv = await getOrCreateInventoryDoc({
    companyId,
    productId,
    warehouseId,
    locationId,
    batchNumber,
    serialNumber,
    manufacturingDate,
    expiryDate,
    session,
  });

  const deltaIn = Number(qtyIn) || 0;
  const deltaOut = Number(qtyOut) || 0;

  if (bucket === 'onHand') {
    const currentOnHand = inv.onHandQty || 0;
    const newOnHand = currentOnHand + deltaIn - deltaOut;
    if (newOnHand < 0 && !allowNegative) {
      const product = await Product.findById(productId).select('sku name').session(session || null).lean();
      const err = new Error(
        `Insufficient stock for ${product?.sku || productId}. On-hand: ${currentOnHand}, requested out: ${deltaOut}.`
      );
      err.statusCode = 400;
      throw err;
    }

    // Weighted Average Cost update on inward movement
    if (deltaIn > 0 && unitCost > 0) {
      const existingVal = currentOnHand * (inv.weightedAvgCost || unitCost);
      const incomingVal = deltaIn * unitCost;
      inv.weightedAvgCost = Number(((existingVal + incomingVal) / Math.max(newOnHand, 1)).toFixed(4));
    } else if (deltaIn > 0 && (inv.weightedAvgCost || 0) === 0) {
      const product = await Product.findById(productId).select('purchasePrice').session(session || null).lean();
      inv.weightedAvgCost = product?.purchasePrice || 0;
    }

    inv.onHandQty = Number(newOnHand.toFixed(4));
  } else if (bucket === 'damaged') {
    inv.damagedQty = Math.max(0, Number(((inv.damagedQty || 0) + deltaIn - deltaOut).toFixed(4)));
  } else if (bucket === 'quarantine') {
    inv.quarantineQty = Math.max(0, Number(((inv.quarantineQty || 0) + deltaIn - deltaOut).toFixed(4)));
  } else if (bucket === 'expired') {
    inv.expiredQty = Math.max(0, Number(((inv.expiredQty || 0) + deltaIn - deltaOut).toFixed(4)));
  } else if (bucket === 'inTransit') {
    inv.inTransitQty = Math.max(0, Number(((inv.inTransitQty || 0) + deltaIn - deltaOut).toFixed(4)));
  }

  inv.lastMovementAt = new Date();
  await inv.save({ session: session || undefined });

  const effectiveCost = unitCost > 0 ? unitCost : inv.weightedAvgCost || 0;
  const txnNumber = await generateDocumentNumber('LED', { companyId, session });

  const [ledgerEntry] = await StockLedger.create(
    [
      {
        companyId,
        transactionNumber: txnNumber,
        transactionDate: new Date(),
        productId,
        warehouseId,
        sourceLocationId: sourceLocationId || (deltaOut > 0 ? locationId : null),
        destinationLocationId: destinationLocationId || (deltaIn > 0 ? locationId : null),
        batchNumber: normalizeKey(batchNumber),
        serialNumber: normalizeKey(serialNumber),
        qtyIn: deltaIn,
        qtyOut: deltaOut,
        balanceAfter: inv.onHandQty,
        unitCost: effectiveCost,
        totalValue: Number(((deltaIn || deltaOut) * effectiveCost).toFixed(2)),
        transactionType,
        referenceDocType,
        referenceDocId: String(referenceDocId || ''),
        referenceDocNumber,
        remarks,
        idempotencyKey: idempotencyKey || undefined,
        createdBy: user?.id || null,
        createdByName: user?.name || 'System',
        isImmutable: true,
      },
    ],
    session ? { session } : undefined
  );

  // Trigger low-stock notification if below reorder level
  if (deltaOut > 0 && bucket === 'onHand') {
    const product = await Product.findById(productId)
      .select('sku name reorderLevel')
      .session(session || null)
      .lean();
    if (product && product.reorderLevel > 0) {
      const bal = await getProductWarehouseBalance(productId, warehouseId, companyId, session);
      if (bal.availableQty <= product.reorderLevel) {
        await createNotification({
          companyId,
          targetRoles: ['SUPER_ADMIN', 'ADMIN', 'INVENTORY_MANAGER', 'WAREHOUSE_MANAGER', 'PURCHASE_MANAGER'],
          category: 'ALERT',
          severity: 'warning',
          title: `Low Stock Alert: ${product.sku}`,
          message: `${product.name} available stock (${bal.availableQty}) is at or below reorder level (${product.reorderLevel}).`,
          link: '/inventory',
          referenceDoc: referenceDocNumber,
          session,
        });
      }
    }
  }

  return { skippedDuplicate: false, inventory: inv, ledgerEntry };
}

/**
 * Reserves stock for a Sales Order inside a transaction.
 */
export async function reserveStock({
  companyId = DEFAULT_COMPANY_ID,
  productId,
  warehouseId,
  quantity,
  referenceDocType = 'SalesOrder',
  referenceDocId,
  referenceDocNumber,
  allowBackorder = false,
  user = null,
  session = null,
}) {
  const docs = await Inventory.find({
    companyId,
    productId,
    warehouseId,
    onHandQty: { $gt: 0 },
  })
    .sort({ expiryDate: 1, createdAt: 1 })
    .session(session || null);

  let remainingToReserve = Number(quantity) || 0;
  let totalReserved = 0;

  for (const inv of docs) {
    if (remainingToReserve <= 0) break;
    const avail = Math.max(0, inv.availableQty || 0);
    if (avail <= 0) continue;
    const take = Math.min(avail, remainingToReserve);
    inv.reservedQty = Number(((inv.reservedQty || 0) + take).toFixed(4));
    await inv.save({ session: session || undefined });

    await StockReservation.create(
      [
        {
          companyId,
          productId,
          warehouseId,
          locationId: inv.locationId || null,
          batchNumber: inv.batchNumber || '',
          referenceDocType,
          referenceDocId: String(referenceDocId),
          referenceDocNumber,
          quantity: take,
          status: 'Active',
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          createdBy: user?.id || null,
        },
      ],
      session ? { session } : undefined
    );

    totalReserved += take;
    remainingToReserve = Number((remainingToReserve - take).toFixed(4));
  }

  if (remainingToReserve > 0 && !allowBackorder) {
    const product = await Product.findById(productId).select('sku name').session(session || null).lean();
    const err = new Error(
      `Insufficient available stock to reserve ${quantity} of ${product?.sku || productId}. Available: ${totalReserved}. Enable backorder if permitted.`
    );
    err.statusCode = 400;
    throw err;
  }

  return {
    reservedQty: totalReserved,
    backorderQty: remainingToReserve,
  };
}

/**
 * Releases active reservations for a document (e.g. cancelled Sales Order).
 */
export async function releaseReservations({
  companyId = DEFAULT_COMPANY_ID,
  referenceDocType,
  referenceDocId,
  session = null,
}) {
  const reservations = await StockReservation.find({
    companyId,
    referenceDocType,
    referenceDocId: String(referenceDocId),
    status: { $in: ['Active', 'Partially Consumed'] },
  }).session(session || null);

  let releasedTotal = 0;

  for (const res of reservations) {
    const pendingQty = Math.max(0, (res.quantity || 0) - (res.consumedQty || 0) - (res.releasedQty || 0));
    if (pendingQty <= 0) continue;

    const inv = await Inventory.findOne({
      companyId,
      productId: res.productId,
      warehouseId: res.warehouseId,
      locationId: res.locationId || null,
      batchNumber: res.batchNumber || '',
    }).session(session || null);

    if (inv) {
      inv.reservedQty = Math.max(0, Number(((inv.reservedQty || 0) - pendingQty).toFixed(4)));
      await inv.save({ session: session || undefined });
    }

    res.releasedQty = Number(((res.releasedQty || 0) + pendingQty).toFixed(4));
    res.status = 'Released';
    await res.save({ session: session || undefined });
    releasedTotal += pendingQty;
  }

  return releasedTotal;
}

/**
 * Consumes reserved stock when a Sales Order is dispatched.
 */
export async function consumeReservationsForDispatch({
  companyId = DEFAULT_COMPANY_ID,
  referenceDocType = 'SalesOrder',
  referenceDocId,
  productId,
  warehouseId,
  qtyToConsume,
  session = null,
}) {
  const reservations = await StockReservation.find({
    companyId,
    referenceDocType,
    referenceDocId: String(referenceDocId),
    productId,
    warehouseId,
    status: { $in: ['Active', 'Partially Consumed'] },
  })
    .sort({ createdAt: 1 })
    .session(session || null);

  let left = Number(qtyToConsume) || 0;
  for (const res of reservations) {
    if (left <= 0) break;
    const availRes = Math.max(0, (res.quantity || 0) - (res.consumedQty || 0) - (res.releasedQty || 0));
    if (availRes <= 0) continue;
    const consume = Math.min(availRes, left);

    const inv = await Inventory.findOne({
      companyId,
      productId: res.productId,
      warehouseId: res.warehouseId,
      locationId: res.locationId || null,
      batchNumber: res.batchNumber || '',
    }).session(session || null);

    if (inv) {
      inv.reservedQty = Math.max(0, Number(((inv.reservedQty || 0) - consume).toFixed(4)));
      await inv.save({ session: session || undefined });
    }

    res.consumedQty = Number(((res.consumedQty || 0) + consume).toFixed(4));
    res.status = res.consumedQty + res.releasedQty >= res.quantity ? 'Consumed' : 'Partially Consumed';
    await res.save({ session: session || undefined });
    left = Number((left - consume).toFixed(4));
  }
}
