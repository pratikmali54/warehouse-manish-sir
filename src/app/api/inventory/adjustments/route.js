import { connectDB } from '@/lib/mongodb';
import StockAdjustment from '@/models/StockAdjustment';
import Product from '@/models/Product';
import { requirePermission } from '@/lib/auth';
import { stockAdjustmentSchema } from '@/lib/validations';
import { generateDocumentNumber } from '@/services/numbering.service';
import { postStockAdjustment } from '@/services/warehouse.service';
import { getClientIp } from '@/lib/auth/rateLimiter';
import { ok, handleApiError } from '@/lib/utilities/api';

export async function GET() {
  try {
    const user = await requirePermission('inventory:read');
    await connectDB();
    const items = await StockAdjustment.find({ companyId: user.companyId })
      .populate('warehouseId', 'code name')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 })
      .lean();
    return ok({ items });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request) {
  try {
    const user = await requirePermission('inventory:create');
    const raw = await request.json();
    const body = stockAdjustmentSchema.parse(raw);

    await connectDB();
    const items = [];
    for (const i of body.items) {
      const p = await Product.findById(i.productId).lean();
      items.push({
        ...i,
        productName: p?.name || '',
        unitCost: i.unitCost > 0 ? i.unitCost : p?.purchasePrice || 0,
      });
    }

    const adjustmentNumber = await generateDocumentNumber('SA', { companyId: user.companyId });
    const adj = await StockAdjustment.create({
      companyId: user.companyId,
      adjustmentNumber,
      warehouseId: body.warehouseId,
      type: body.type,
      reason: body.reason || '',
      items,
      status: 'Draft',
      createdBy: user.id,
    });

    if (raw.postImmediately) {
      const res = await postStockAdjustment(adj._id, user, getClientIp(request));
      return ok(res.adjustment, { status: 201 });
    }

    return ok(adj, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
