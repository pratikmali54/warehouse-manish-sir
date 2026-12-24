import { connectDB } from '@/lib/mongodb';
import PurchaseRequisition from '@/models/PurchaseRequisition';
import Product from '@/models/Product';
import Unit from '@/models/Unit';
import { requirePermission } from '@/lib/auth';
import { generateDocumentNumber } from '@/services/numbering.service';
import { recordAudit } from '@/services/audit.service';
import { createNotification } from '@/services/notification.service';
import { ok, fail, handleApiError, parsePagination, escapeRegex } from '@/lib/utilities/api';

export async function GET(request) {
  try {
    const user = await requirePermission('purchases:read');
    await connectDB();
    const { searchParams } = new URL(request.url);
    const { page, limit, skip, search } = parsePagination(searchParams);
    const filter = { companyId: user.companyId };
    if (searchParams.get('status')) filter.status = searchParams.get('status');
    if (searchParams.get('warehouseId')) filter.warehouseId = searchParams.get('warehouseId');
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ prNumber: rx }, { department: rx }, { purpose: rx }];
    }

    const [items, total] = await Promise.all([
      PurchaseRequisition.find(filter)
        .populate('warehouseId', 'code name')
        .populate('requestedBy', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      PurchaseRequisition.countDocuments(filter),
    ]);
    return ok({ items, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request) {
  try {
    const user = await requirePermission('purchases:create');
    const body = await request.json();
    if (!body.warehouseId || !Array.isArray(body.items) || body.items.length === 0) {
      return fail('Warehouse and at least one item are required.', 400);
    }

    await connectDB();
    const enrichedItems = [];
    let totalEstimated = 0;

    for (const item of body.items) {
      const prod = await Product.findById(item.productId).lean();
      if (!prod) return fail(`Invalid product ID: ${item.productId}`, 400);
      const uom = await Unit.findById(item.uomId || prod.uomId).lean();
      const qty = Number(item.quantity);
      const est = Number(item.estimatedPrice ?? prod.purchasePrice ?? 0);
      totalEstimated += qty * est;
      enrichedItems.push({
        productId: prod._id,
        productSku: prod.sku,
        productName: prod.name,
        uomId: uom?._id || prod.uomId,
        uomSymbol: uom?.symbol || '',
        quantity: qty,
        estimatedPrice: est,
        remarks: item.remarks || '',
      });
    }

    const prNumber = await generateDocumentNumber('PR', { companyId: user.companyId });
    const status = body.submit ? 'Pending Approval' : 'Draft';
    const doc = await PurchaseRequisition.create({
      companyId: user.companyId,
      prNumber,
      department: body.department || user.department || 'Operations',
      requestedBy: user.id,
      requestedByName: user.name,
      warehouseId: body.warehouseId,
      requiredDate: body.requiredDate || null,
      priority: body.priority || 'Normal',
      purpose: body.purpose || '',
      remarks: body.remarks || '',
      items: enrichedItems,
      totalEstimatedAmount: Number(totalEstimated.toFixed(2)),
      status,
      approvalHistory: [
        { action: body.submit ? 'SUBMIT' : 'CREATE', status, by: user.id, byName: user.name, remarks: body.remarks || '', at: new Date() },
      ],
    });

    await recordAudit({
      companyId: user.companyId,
      user,
      action: 'CREATE_PR',
      module: 'purchases',
      recordId: doc._id,
      referenceDoc: prNumber,
      description: `Created Purchase Requisition ${prNumber} (${status})`,
    });

    if (status === 'Pending Approval') {
      await createNotification({
        companyId: user.companyId,
        targetRoles: ['SUPER_ADMIN', 'ADMIN', 'PURCHASE_MANAGER'],
        category: 'APPROVAL',
        severity: 'warning',
        title: `PR Awaiting Approval: ${prNumber}`,
        message: `${user.name} submitted ${prNumber} for approval.`,
        link: '/purchases/requisitions',
        referenceDoc: prNumber,
      });
    }

    return ok(doc, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
