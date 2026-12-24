import { connectDB } from '@/lib/mongodb';
import SalesEnquiry from '@/models/SalesEnquiry';
import Product from '@/models/Product';
import { requirePermission } from '@/lib/auth';
import { generateDocumentNumber } from '@/services/numbering.service';
import { ok, fail, handleApiError } from '@/lib/utilities/api';

export async function GET() {
  try {
    const user = await requirePermission('sales:read');
    await connectDB();
    const items = await SalesEnquiry.find({ companyId: user.companyId })
      .populate('customerId', 'code name')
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
    if (!body.customerId || !Array.isArray(body.items) || body.items.length === 0) {
      return fail('Customer and items are required.', 400);
    }
    await connectDB();
    const items = [];
    for (const i of body.items) {
      const p = await Product.findById(i.productId).lean();
      items.push({
        productId: i.productId,
        productName: p?.name || '',
        quantity: Number(i.quantity),
        expectedPrice: Number(i.expectedPrice ?? p?.sellingPrice ?? 0),
        remarks: i.remarks || '',
      });
    }
    const enquiryNumber = await generateDocumentNumber('SE', { companyId: user.companyId });
    const doc = await SalesEnquiry.create({
      companyId: user.companyId,
      enquiryNumber,
      customerId: body.customerId,
      expectedDeliveryDate: body.expectedDeliveryDate || null,
      items,
      notes: body.notes || '',
      createdBy: user.id,
    });
    return ok(doc, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
