import { connectDB } from '@/lib/mongodb';
import PurchaseOrder from '@/models/PurchaseOrder';
import Product from '@/models/Product';
import Unit from '@/models/Unit';
import Vendor from '@/models/Vendor';
import Warehouse from '@/models/Warehouse';
import PurchaseRequisition from '@/models/PurchaseRequisition';
import { requirePermission } from '@/lib/auth';
import { poSchema } from '@/lib/validations';
import { generateDocumentNumber } from '@/services/numbering.service';
import { recordAudit } from '@/services/audit.service';
import { createNotification } from '@/services/notification.service';
import { ok, fail, handleApiError, parsePagination, escapeRegex, calculateLineTotals } from '@/lib/utilities/api';

export async function GET(request) {
  try {
    const user = await requirePermission('purchases:read');
    await connectDB();
    const { searchParams } = new URL(request.url);
    const { page, limit, skip, search } = parsePagination(searchParams);
    const filter = { companyId: user.companyId };
    if (searchParams.get('status')) filter.status = searchParams.get('status');
    if (searchParams.get('vendorId')) filter.vendorId = searchParams.get('vendorId');
    if (searchParams.get('warehouseId')) filter.warehouseId = searchParams.get('warehouseId');
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ poNumber: rx }, { notes: rx }];
    }

    const [items, total] = await Promise.all([
      PurchaseOrder.find(filter)
        .populate('vendorId', 'code name email')
        .populate('warehouseId', 'code name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      PurchaseOrder.countDocuments(filter),
    ]);
    return ok({ items, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request) {
  try {
    const user = await requirePermission('purchases:create');
    const raw = await request.json();
    const body = poSchema.parse(raw);

    await connectDB();
    const [vendor, warehouse] = await Promise.all([
      Vendor.findById(body.vendorId).lean(),
      Warehouse.findById(body.warehouseId).lean(),
    ]);
    if (!vendor) return fail('Selected vendor not found.', 404);
    if (!warehouse) return fail('Selected warehouse not found.', 404);

    const enriched = [];
    for (const item of body.items) {
      const prod = await Product.findById(item.productId).lean();
      if (!prod) return fail(`Invalid product ID: ${item.productId}`, 400);
      const uom = await Unit.findById(item.uomId || prod.uomId).lean();
      enriched.push({
        productId: prod._id,
        productSku: prod.sku,
        productName: prod.name,
        uomId: uom?._id || prod.uomId,
        uomSymbol: uom?.symbol || '',
        quantity: item.quantity,
        receivedQty: 0,
        rejectedQty: 0,
        pendingQty: item.quantity,
        unitPrice: item.unitPrice,
        discountPercent: item.discountPercent,
        taxPercent: item.taxPercent,
      });
    }

    const totals = calculateLineTotals(enriched);
    const grandTotal = Number((totals.grandTotal + (body.freightCharges || 0) + (body.otherCharges || 0)).toFixed(2));
    const poNumber = await generateDocumentNumber('PO', { companyId: user.companyId });
    const status = raw.submit ? 'Pending Approval' : 'Draft';

    const po = await PurchaseOrder.create({
      companyId: user.companyId,
      poNumber,
      vendorId: vendor._id,
      warehouseId: warehouse._id,
      prId: body.prId || null,
      rfqId: body.rfqId || null,
      quotationId: body.quotationId || null,
      billingAddress: vendor.billingAddress || {},
      deliveryAddress: warehouse.address || {},
      expectedDeliveryDate: body.expectedDeliveryDate || null,
      paymentTermId: body.paymentTermId || vendor.paymentTermId || null,
      items: totals.items,
      subtotal: totals.subtotal,
      discountTotal: totals.discountTotal,
      taxTotal: totals.taxTotal,
      freightCharges: body.freightCharges || 0,
      otherCharges: body.otherCharges || 0,
      grandTotal,
      notes: body.notes || '',
      status,
      approvalHistory: [
        { action: raw.submit ? 'SUBMIT' : 'CREATE', status, by: user.id, byName: user.name, at: new Date() },
      ],
      createdBy: user.id,
    });

    if (body.prId) {
      await PurchaseRequisition.findByIdAndUpdate(body.prId, {
        $set: { status: 'Converted to PO', convertedToPoId: po._id },
      });
    }

    await recordAudit({
      companyId: user.companyId,
      user,
      action: 'CREATE_PO',
      module: 'purchases',
      recordId: po._id,
      referenceDoc: poNumber,
      description: `Created PO ${poNumber} for ${vendor.name} (Total: ₹${grandTotal})`,
    });

    if (status === 'Pending Approval') {
      await createNotification({
        companyId: user.companyId,
        targetRoles: ['SUPER_ADMIN', 'ADMIN', 'PURCHASE_MANAGER'],
        category: 'APPROVAL',
        severity: 'warning',
        title: `PO Awaiting Approval: ${poNumber}`,
        message: `PO ${poNumber} for ${vendor.name} (₹${grandTotal}) needs approval.`,
        link: '/purchases/orders',
        referenceDoc: poNumber,
      });
    }

    return ok(po, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
