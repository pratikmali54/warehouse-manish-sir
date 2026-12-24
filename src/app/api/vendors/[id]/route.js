import { connectDB } from '@/lib/mongodb';
import Vendor from '@/models/Vendor';
import VendorProduct from '@/models/VendorProduct';
import PurchaseOrder from '@/models/PurchaseOrder';
import PurchaseInvoice from '@/models/PurchaseInvoice';
import { requirePermission } from '@/lib/auth';
import { ok, fail, handleApiError } from '@/lib/utilities/api';
import { recordAudit } from '@/services/audit.service';

export async function GET(_request, { params }) {
  try {
    await requirePermission('vendors:read');
    const { id } = await params;
    await connectDB();

    const [vendor, products, orders, invoices] = await Promise.all([
      Vendor.findById(id).populate('paymentTermId', 'code name dueDays').lean(),
      VendorProduct.find({ vendorId: id }).populate('productId', 'sku name purchasePrice').lean(),
      PurchaseOrder.find({ vendorId: id }).sort({ createdAt: -1 }).limit(20).lean(),
      PurchaseInvoice.find({ vendorId: id }).sort({ createdAt: -1 }).limit(20).lean(),
    ]);
    if (!vendor) return fail('Vendor not found', 404);
    return ok({ vendor, products, orders, invoices });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request, { params }) {
  try {
    const user = await requirePermission('vendors:update');
    const { id } = await params;
    const body = await request.json();
    await connectDB();

    const vendor = await Vendor.findByIdAndUpdate(id, { $set: body }, { new: true, runValidators: true }).lean();
    if (!vendor) return fail('Vendor not found', 404);

    await recordAudit({
      companyId: user.companyId,
      user,
      action: 'UPDATE_VENDOR',
      module: 'vendors',
      recordId: id,
      referenceDoc: vendor.code,
      description: `Updated vendor ${vendor.name}`,
    });

    return ok(vendor);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_request, { params }) {
  try {
    const user = await requirePermission('vendors:delete');
    const { id } = await params;
    await connectDB();

    const vendor = await Vendor.findByIdAndUpdate(id, { $set: { status: 'Inactive' } }, { new: true }).lean();
    if (!vendor) return fail('Vendor not found', 404);

    await recordAudit({
      companyId: user.companyId,
      user,
      action: 'DEACTIVATE_VENDOR',
      module: 'vendors',
      recordId: id,
      referenceDoc: vendor.code,
      description: `Deactivated vendor ${vendor.name}`,
    });

    return ok(vendor);
  } catch (err) {
    return handleApiError(err);
  }
}
