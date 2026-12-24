import { connectDB } from '@/lib/mongodb';
import VendorQuotation from '@/models/VendorQuotation';
import Product from '@/models/Product';
import { requirePermission } from '@/lib/auth';
import { generateDocumentNumber } from '@/services/numbering.service';
import { ok, fail, handleApiError, calculateLineTotals } from '@/lib/utilities/api';

export async function GET(request) {
  try {
    const user = await requirePermission('purchases:read');
    await connectDB();
    const { searchParams } = new URL(request.url);
    const filter = { companyId: user.companyId };
    if (searchParams.get('rfqId')) filter.rfqId = searchParams.get('rfqId');
    const items = await VendorQuotation.find(filter)
      .populate('rfqId', 'rfqNumber')
      .populate('vendorId', 'code name')
      .sort({ grandTotal: 1 })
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
    if (!body.rfqId || !body.vendorId || !Array.isArray(body.items) || body.items.length === 0) {
      return fail('RFQ, vendor, and items are required.', 400);
    }
    await connectDB();
    const items = [];
    for (const i of body.items) {
      const p = await Product.findById(i.productId).lean();
      items.push({
        productId: i.productId,
        productName: p?.name || '',
        quotedQty: Number(i.quotedQty || i.quantity || 1),
        unitPrice: Number(i.unitPrice || 0),
        discountPercent: Number(i.discountPercent || 0),
        taxPercent: Number(i.taxPercent || 0),
      });
    }
    const totals = calculateLineTotals(items);
    const quotationNumber = await generateDocumentNumber('VQ', { companyId: user.companyId });
    const doc = await VendorQuotation.create({
      companyId: user.companyId,
      quotationNumber,
      rfqId: body.rfqId,
      vendorId: body.vendorId,
      validUntil: body.validUntil || null,
      deliveryLeadTimeDays: Number(body.deliveryLeadTimeDays || 7),
      paymentTerms: body.paymentTerms || '',
      additionalCharges: Number(body.additionalCharges || 0),
      items: totals.items,
      subtotal: totals.subtotal,
      taxAmount: totals.taxTotal,
      grandTotal: Number((totals.grandTotal + Number(body.additionalCharges || 0)).toFixed(2)),
      notes: body.notes || '',
      createdBy: user.id,
    });
    return ok(doc, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
