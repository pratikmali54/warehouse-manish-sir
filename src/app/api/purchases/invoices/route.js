import { connectDB } from '@/lib/mongodb';
import PurchaseInvoice from '@/models/PurchaseInvoice';
import { requirePermission } from '@/lib/auth';
import { generateDocumentNumber } from '@/services/numbering.service';
import { ok, fail, handleApiError } from '@/lib/utilities/api';

export async function GET() {
  try {
    const user = await requirePermission('purchases:read');
    await connectDB();
    const items = await PurchaseInvoice.find({ companyId: user.companyId })
      .populate('vendorId', 'code name')
      .populate('poId', 'poNumber')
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
    if (!body.vendorId || body.totalAmount === undefined) {
      return fail('Vendor and total amount are required.', 400);
    }
    await connectDB();
    const invoiceNumber = await generateDocumentNumber('PI', { companyId: user.companyId });
    const doc = await PurchaseInvoice.create({
      companyId: user.companyId,
      invoiceNumber,
      vendorInvoiceRef: body.vendorInvoiceRef || '',
      vendorId: body.vendorId,
      poId: body.poId || null,
      grnId: body.grnId || null,
      invoiceDate: body.invoiceDate || new Date(),
      dueDate: body.dueDate || null,
      subtotal: Number(body.subtotal || body.totalAmount),
      taxTotal: Number(body.taxTotal || 0),
      totalAmount: Number(body.totalAmount),
      paidAmount: Number(body.paidAmount || 0),
      paymentStatus: Number(body.paidAmount || 0) >= Number(body.totalAmount) ? 'Paid' : Number(body.paidAmount || 0) > 0 ? 'Partial' : 'Unpaid',
      notes: body.notes || '',
      createdBy: user.id,
    });
    return ok(doc, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
