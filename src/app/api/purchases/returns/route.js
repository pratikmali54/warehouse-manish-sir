import { connectDB } from '@/lib/mongodb';
import PurchaseReturn from '@/models/PurchaseReturn';
import { requirePermission } from '@/lib/auth';
import { generateDocumentNumber } from '@/services/numbering.service';
import { postPurchaseReturn } from '@/services/purchase.service';
import { getClientIp } from '@/lib/auth/rateLimiter';
import { ok, fail, handleApiError } from '@/lib/utilities/api';

export async function GET() {
  try {
    const user = await requirePermission('purchases:read');
    await connectDB();
    const items = await PurchaseReturn.find({ companyId: user.companyId })
      .populate('vendorId', 'code name')
      .populate('warehouseId', 'code name')
      .populate('grnId', 'grnNumber')
      .sort({ createdAt: -1 })
      .lean();
    return ok({ items });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request) {
  try {
    const user = await requirePermission('purchases:create');
    const body = await request.json();
    if (!body.vendorId || !body.warehouseId || !body.grnId || !Array.isArray(body.items) || body.items.length === 0) {
      return fail('Vendor, warehouse, GRN, and items are required.', 400);
    }
    await connectDB();
    const returnNumber = await generateDocumentNumber('PRET', { companyId: user.companyId });
    const ret = await PurchaseReturn.create({
      companyId: user.companyId,
      returnNumber,
      vendorId: body.vendorId,
      warehouseId: body.warehouseId,
      grnId: body.grnId,
      reason: body.reason || '',
      items: body.items,
      status: 'Draft',
      createdBy: user.id,
    });
    if (body.postImmediately) {
      const posted = await postPurchaseReturn(ret._id, user, getClientIp(request));
      return ok(posted.purchaseReturn, { status: 201 });
    }
    return ok(ret, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
