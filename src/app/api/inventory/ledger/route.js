import { connectDB } from '@/lib/mongodb';
import StockLedger from '@/models/StockLedger';
import { requirePermission } from '@/lib/auth';
import { ok, handleApiError, parsePagination, escapeRegex } from '@/lib/utilities/api';

export async function GET(request) {
  try {
    const user = await requirePermission('inventory:read');
    await connectDB();
    const { searchParams } = new URL(request.url);
    const { page, limit, skip, search } = parsePagination(searchParams);

    const filter = { companyId: user.companyId };
    if (searchParams.get('warehouseId')) filter.warehouseId = searchParams.get('warehouseId');
    if (searchParams.get('productId')) filter.productId = searchParams.get('productId');
    if (searchParams.get('transactionType')) filter.transactionType = searchParams.get('transactionType');
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ transactionNumber: rx }, { referenceDocNumber: rx }, { remarks: rx }];
    }

    const [items, total] = await Promise.all([
      StockLedger.find(filter)
        .populate('productId', 'sku name')
        .populate('warehouseId', 'code name')
        .populate('sourceLocationId', 'code name')
        .populate('destinationLocationId', 'code name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      StockLedger.countDocuments(filter),
    ]);
    return ok({ items, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    return handleApiError(err);
  }
}
