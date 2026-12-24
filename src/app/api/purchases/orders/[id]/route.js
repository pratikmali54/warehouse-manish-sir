import { connectDB } from '@/lib/mongodb';
import PurchaseOrder from '@/models/PurchaseOrder';
import GoodsReceiptNote from '@/models/GoodsReceiptNote';
import { requirePermission } from '@/lib/auth';
import { ok, fail, handleApiError } from '@/lib/utilities/api';

export async function GET(_request, { params }) {
  try {
    await requirePermission('purchases:read');
    const { id } = await params;
    await connectDB();

    const [po, grns] = await Promise.all([
      PurchaseOrder.findById(id)
        .populate('vendorId', 'code name email phone gstin billingAddress')
        .populate('warehouseId', 'code name address')
        .populate('paymentTermId', 'code name dueDays')
        .lean(),
      GoodsReceiptNote.find({ poId: id }).sort({ createdAt: -1 }).lean(),
    ]);
    if (!po) return fail('Purchase Order not found', 404);
    return ok({ po, grns });
  } catch (err) {
    return handleApiError(err);
  }
}
