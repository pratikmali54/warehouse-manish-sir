import { connectDB } from '@/lib/mongodb';
import Inventory from '@/models/Inventory';
import { requirePermission } from '@/lib/auth';
import { ok, handleApiError, parsePagination } from '@/lib/utilities/api';

export async function GET(request) {
  try {
    const user = await requirePermission('inventory:read');
    await connectDB();
    const { searchParams } = new URL(request.url);
    const { page, limit, skip } = parsePagination(searchParams);

    const filter = { companyId: user.companyId };
    if (searchParams.get('warehouseId')) filter.warehouseId = searchParams.get('warehouseId');
    if (searchParams.get('productId')) filter.productId = searchParams.get('productId');
    if (searchParams.get('batchNumber')) filter.batchNumber = String(searchParams.get('batchNumber')).toUpperCase();
    if (searchParams.get('expiringSoon') === 'true') {
      filter.expiryDate = { $ne: null, $lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) };
      filter.onHandQty = { $gt: 0 };
    }
    if (searchParams.get('damagedOnly') === 'true') filter.damagedQty = { $gt: 0 };

    const [items, total] = await Promise.all([
      Inventory.find(filter)
        .populate('productId', 'sku name reorderLevel minStock purchasePrice uomId categoryId')
        .populate('warehouseId', 'code name')
        .populate('locationId', 'code name type zoneCode rackCode binCode')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Inventory.countDocuments(filter),
    ]);

    return ok({ items, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    return handleApiError(err);
  }
}
