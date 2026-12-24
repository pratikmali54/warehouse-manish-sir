import { connectDB } from '@/lib/mongodb';
import StockTransfer from '@/models/StockTransfer';
import Product from '@/models/Product';
import { requirePermission } from '@/lib/auth';
import { stockTransferSchema } from '@/lib/validations';
import { generateDocumentNumber } from '@/services/numbering.service';
import { ok, fail, handleApiError } from '@/lib/utilities/api';
import { recordAudit } from '@/services/audit.service';

export async function GET(request) {
  try {
    const user = await requirePermission('warehouses:read');
    await connectDB();
    const { searchParams } = new URL(request.url);
    const filter = { companyId: user.companyId };
    if (searchParams.get('status')) filter.status = searchParams.get('status');

    const items = await StockTransfer.find(filter)
      .populate('sourceWarehouseId', 'code name')
      .populate('destinationWarehouseId', 'code name')
      .populate('transporterId', 'code name')
      .sort({ createdAt: -1 })
      .lean();
    return ok({ items });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request) {
  try {
    const user = await requirePermission('warehouses:create');
    const body = stockTransferSchema.parse(await request.json());

    if (body.sourceWarehouseId === body.destinationWarehouseId) {
      return fail('Source and destination warehouses must be different.', 400);
    }

    await connectDB();
    const items = [];
    for (const i of body.items) {
      const p = await Product.findById(i.productId).lean();
      if (!p) return fail(`Invalid product ID: ${i.productId}`, 400);
      items.push({
        ...i,
        productSku: p.sku,
        productName: p.name,
        unitCost: p.purchasePrice || 0,
      });
    }

    const transferNumber = await generateDocumentNumber('ST', { companyId: user.companyId });
    const doc = await StockTransfer.create({
      companyId: user.companyId,
      transferNumber,
      sourceWarehouseId: body.sourceWarehouseId,
      destinationWarehouseId: body.destinationWarehouseId,
      expectedDeliveryDate: body.expectedDeliveryDate || null,
      transporterId: body.transporterId || null,
      vehicleNumber: body.vehicleNumber || '',
      driverName: body.driverName || '',
      notes: body.notes || '',
      items,
      status: 'Draft',
      approvalHistory: [{ action: 'CREATE', status: 'Draft', by: user.id, byName: user.name, at: new Date() }],
      createdBy: user.id,
    });

    await recordAudit({
      companyId: user.companyId,
      user,
      action: 'CREATE_TRANSFER',
      module: 'warehouses',
      recordId: doc._id,
      referenceDoc: transferNumber,
      description: `Created Stock Transfer ${transferNumber}`,
    });

    return ok(doc, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
