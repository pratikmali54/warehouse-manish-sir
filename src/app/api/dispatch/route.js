import { connectDB } from '@/lib/mongodb';
import DispatchOrder from '@/models/DispatchOrder';
import SalesOrder from '@/models/SalesOrder';
import Transporter from '@/models/Transporter';
import { requirePermission } from '@/lib/auth';
import { dispatchOrderSchema } from '@/lib/validations';
import { generateDocumentNumber } from '@/services/numbering.service';
import { recordAudit } from '@/services/audit.service';
import { ok, fail, handleApiError, parsePagination, escapeRegex } from '@/lib/utilities/api';

export async function GET(request) {
  try {
    const user = await requirePermission('dispatch:read');
    await connectDB();
    const { searchParams } = new URL(request.url);
    const { page, limit, skip, search } = parsePagination(searchParams);
    const filter = { companyId: user.companyId };
    if (searchParams.get('status')) filter.status = searchParams.get('status');
    if (searchParams.get('warehouseId')) filter.warehouseId = searchParams.get('warehouseId');
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ dispatchNumber: rx }, { salesOrderNumber: rx }, { challanNumber: rx }, { trackingNumber: rx }];
    }

    const [items, total] = await Promise.all([
      DispatchOrder.find(filter)
        .populate('customerId', 'code name')
        .populate('warehouseId', 'code name')
        .populate('transporterId', 'code name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      DispatchOrder.countDocuments(filter),
    ]);
    return ok({ items, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request) {
  try {
    const user = await requirePermission('dispatch:create');
    const body = dispatchOrderSchema.parse(await request.json());

    await connectDB();
    const so = await SalesOrder.findById(body.salesOrderId).lean();
    if (!so) return fail('Sales order not found', 404);
    if (!['Approved', 'Reserved', 'Released', 'Partially Dispatched'].includes(so.status)) {
      return fail(`Sales order ${so.soNumber} must be Reserved/Released before dispatch (current: ${so.status}).`, 400);
    }

    let transporterName = '';
    if (body.transporterId) {
      const t = await Transporter.findById(body.transporterId).lean();
      transporterName = t?.name || '';
    }

    const items = [];
    for (const d of body.items) {
      const soLine = so.items.find((s) => String(s.productId) === String(d.productId));
      if (!soLine) return fail('Dispatch product does not belong to referenced Sales Order.', 400);
      const remaining = Math.max(0, soLine.quantity - (soLine.dispatchedQty || 0));
      if (d.dispatchQty > remaining + 0.001) {
        return fail(`Cannot dispatch ${d.dispatchQty} of ${soLine.productSku}; only ${remaining} remaining.`, 400);
      }
      items.push({
        productId: soLine.productId,
        productSku: soLine.productSku,
        productName: soLine.productName,
        locationId: d.locationId || null,
        batchNumber: d.batchNumber || '',
        orderedQty: soLine.quantity,
        dispatchQty: d.dispatchQty,
        pickedQty: 0,
        packedQty: 0,
        deliveredQty: 0,
        unitPrice: soLine.unitPrice,
      });
    }

    const dispatchNumber = await generateDocumentNumber('DO', { companyId: user.companyId });
    const doc = await DispatchOrder.create({
      companyId: user.companyId,
      dispatchNumber,
      salesOrderId: so._id,
      salesOrderNumber: so.soNumber,
      customerId: so.customerId,
      warehouseId: so.warehouseId,
      deliveryAddress: so.deliveryAddress || {},
      items,
      transporterId: body.transporterId || null,
      transporterName,
      vehicleNumber: body.vehicleNumber || '',
      driverName: body.driverName || '',
      driverContact: body.driverContact || '',
      trackingNumber: body.trackingNumber || '',
      expectedDeliveryDate: body.expectedDeliveryDate || null,
      remarks: body.remarks || '',
      status: 'Requested',
      approvalHistory: [{ action: 'REQUEST', status: 'Requested', by: user.id, byName: user.name, at: new Date() }],
      createdBy: user.id,
    });

    await recordAudit({
      companyId: user.companyId,
      user,
      action: 'CREATE_DISPATCH',
      module: 'dispatch',
      recordId: doc._id,
      referenceDoc: dispatchNumber,
      description: `Created Dispatch Request ${dispatchNumber} for SO ${so.soNumber}`,
    });

    return ok(doc, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
