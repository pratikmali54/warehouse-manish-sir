import { connectDB } from '@/lib/mongodb';
import StockCount from '@/models/StockCount';
import Inventory from '@/models/Inventory';
import Product from '@/models/Product';
import { requirePermission } from '@/lib/auth';
import { generateDocumentNumber } from '@/services/numbering.service';
import { ok, fail, handleApiError } from '@/lib/utilities/api';

export async function GET() {
  try {
    const user = await requirePermission('inventory:read');
    await connectDB();
    const items = await StockCount.find({ companyId: user.companyId })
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
    const user = await requirePermission('inventory:create');
    const body = await request.json();
    if (!body.warehouseId) return fail('Warehouse is required.', 400);
    await connectDB();

    let countItems = [];
    if (Array.isArray(body.items) && body.items.length > 0) {
      for (const i of body.items) {
        const p = await Product.findById(i.productId).lean();
        const sysQty = Number(i.systemQty ?? 0);
        const physQty = Number(i.physicalQty ?? 0);
        countItems.push({
          productId: i.productId,
          productName: p?.name || '',
          locationId: i.locationId || null,
          batchNumber: i.batchNumber || '',
          systemQty: sysQty,
          physicalQty: physQty,
          varianceQty: Number((physQty - sysQty).toFixed(4)),
          unitCost: p?.purchasePrice || 0,
          remarks: i.remarks || '',
        });
      }
    } else {
      const invDocs = await Inventory.find({ companyId: user.companyId, warehouseId: body.warehouseId })
        .populate('productId', 'name purchasePrice')
        .lean();
      countItems = invDocs.map((d) => ({
        productId: d.productId?._id,
        productName: d.productId?.name || '',
        locationId: d.locationId || null,
        batchNumber: d.batchNumber || '',
        systemQty: d.onHandQty || 0,
        physicalQty: d.onHandQty || 0,
        varianceQty: 0,
        unitCost: d.weightedAvgCost || d.productId?.purchasePrice || 0,
      }));
    }

    const countNumber = await generateDocumentNumber('SC', { companyId: user.companyId });
    const doc = await StockCount.create({
      companyId: user.companyId,
      countNumber,
      warehouseId: body.warehouseId,
      scope: body.scope || 'Full Warehouse',
      items: countItems,
      notes: body.notes || '',
      status: 'Counting',
      createdBy: user.id,
    });
    return ok(doc, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
