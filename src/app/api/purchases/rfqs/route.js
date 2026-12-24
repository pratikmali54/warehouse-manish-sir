import { connectDB } from '@/lib/mongodb';
import RFQ from '@/models/RFQ';
import Product from '@/models/Product';
import { requirePermission } from '@/lib/auth';
import { generateDocumentNumber } from '@/services/numbering.service';
import { ok, fail, handleApiError } from '@/lib/utilities/api';

export async function GET() {
  try {
    const user = await requirePermission('purchases:read');
    await connectDB();
    const items = await RFQ.find({ companyId: user.companyId })
      .populate('warehouseId', 'code name')
      .populate('vendorIds', 'code name')
      .populate('prId', 'prNumber')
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
    if (!body.warehouseId || !Array.isArray(body.items) || body.items.length === 0) {
      return fail('Warehouse and items are required.', 400);
    }
    await connectDB();
    const items = [];
    for (const i of body.items) {
      const p = await Product.findById(i.productId).lean();
      items.push({
        productId: i.productId,
        productSku: p?.sku || '',
        productName: p?.name || '',
        uomId: i.uomId || p?.uomId,
        quantity: Number(i.quantity),
        specifications: i.specifications || '',
      });
    }
    const rfqNumber = await generateDocumentNumber('RFQ', { companyId: user.companyId });
    const doc = await RFQ.create({
      companyId: user.companyId,
      rfqNumber,
      prId: body.prId || null,
      warehouseId: body.warehouseId,
      vendorIds: body.vendorIds || [],
      closingDate: body.closingDate || null,
      items,
      remarks: body.remarks || '',
      status: body.status || 'Sent',
      createdBy: user.id,
    });
    return ok(doc, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
