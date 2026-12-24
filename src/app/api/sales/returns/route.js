import { connectDB } from '@/lib/mongodb';
import SalesReturn from '@/models/SalesReturn';
import { requirePermission } from '@/lib/auth';
import { generateDocumentNumber } from '@/services/numbering.service';
import { postSalesReturn } from '@/services/sales.service';
import { getClientIp } from '@/lib/auth/rateLimiter';
import { ok, fail, handleApiError } from '@/lib/utilities/api';

export async function GET() {
  try {
    const user = await requirePermission('sales:read');
    await connectDB();
    const items = await SalesReturn.find({ companyId: user.companyId })
      .populate('customerId', 'code name')
      .populate('warehouseId', 'code name')
      .populate('salesOrderId', 'soNumber')
      .sort({ createdAt: -1 })
      .lean();
    return ok({ items });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request) {
  try {
    const user = await requirePermission('sales:create');
    const body = await request.json();
    if (!body.customerId || !body.warehouseId || !body.salesOrderId || !Array.isArray(body.items) || body.items.length === 0) {
      return fail('Customer, warehouse, sales order, and items are required.', 400);
    }
    await connectDB();
    const returnNumber = await generateDocumentNumber('SRET', { companyId: user.companyId });
    const ret = await SalesReturn.create({
      companyId: user.companyId,
      returnNumber,
      customerId: body.customerId,
      warehouseId: body.warehouseId,
      salesOrderId: body.salesOrderId,
      dispatchOrderId: body.dispatchOrderId || null,
      reason: body.reason || '',
      items: body.items,
      status: 'Draft',
      createdBy: user.id,
    });
    if (body.postImmediately) {
      const posted = await postSalesReturn(ret._id, user, getClientIp(request));
      return ok(posted.salesReturn, { status: 201 });
    }
    return ok(ret, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
