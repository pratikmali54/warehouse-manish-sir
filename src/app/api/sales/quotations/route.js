import { connectDB } from '@/lib/mongodb';
import SalesQuotation from '@/models/SalesQuotation';
import Product from '@/models/Product';
import { requirePermission } from '@/lib/auth';
import { generateDocumentNumber } from '@/services/numbering.service';
import { ok, fail, handleApiError, calculateLineTotals } from '@/lib/utilities/api';

export async function GET() {
  try {
    const user = await requirePermission('sales:read');
    await connectDB();
    const items = await SalesQuotation.find({ companyId: user.companyId })
      .populate('customerId', 'code name')
      .populate('warehouseId', 'code name')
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
    if (!body.customerId || !body.warehouseId || !Array.isArray(body.items) || body.items.length === 0) {
      return fail('Customer, warehouse, and items are required.', 400);
    }
    await connectDB();
    const items = [];
    for (const i of body.items) {
      const p = await Product.findById(i.productId).lean();
      items.push({
        productId: i.productId,
        productName: p?.name || '',
        quantity: Number(i.quantity),
        unitPrice: Number(i.unitPrice ?? p?.sellingPrice ?? 0),
        discountPercent: Number(i.discountPercent || 0),
        taxPercent: Number(i.taxPercent || 0),
      });
    }
    const totals = calculateLineTotals(items);
    const quotationNumber = await generateDocumentNumber('SQ', { companyId: user.companyId });
    const doc = await SalesQuotation.create({
      companyId: user.companyId,
      quotationNumber,
      enquiryId: body.enquiryId || null,
      customerId: body.customerId,
      warehouseId: body.warehouseId,
      validUntil: body.validUntil || null,
      items: totals.items,
      subtotal: totals.subtotal,
      taxTotal: totals.taxTotal,
      grandTotal: totals.grandTotal,
      notes: body.notes || '',
      createdBy: user.id,
    });
    return ok(doc, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
