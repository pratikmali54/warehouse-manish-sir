import { connectDB } from '@/lib/mongodb';
import PurchaseOrder from '@/models/PurchaseOrder';
import { requirePermission } from '@/lib/auth';
import { ok, fail, handleApiError } from '@/lib/utilities/api';
import { recordAudit } from '@/services/audit.service';
import { createNotification } from '@/services/notification.service';

export async function POST(request, { params }) {
  try {
    const { id } = await params;
    const { action, remarks = '' } = await request.json();

    const permMap = {
      submit: 'purchases:update',
      approve: 'purchases:approve',
      reject: 'purchases:reject',
      release: 'purchases:approve',
      close: 'purchases:update',
      cancel: 'purchases:cancel',
    };
    const needed = permMap[action];
    if (!needed) return fail(`Invalid PO action: ${action}`, 400);

    const user = await requirePermission(needed);
    await connectDB();

    const po = await PurchaseOrder.findById(id);
    if (!po) return fail('Purchase Order not found', 404);

    if (action === 'submit') {
      if (po.status !== 'Draft') return fail('Only Draft POs can be submitted.', 400);
      po.status = 'Pending Approval';
    } else if (action === 'approve') {
      if (!['Draft', 'Submitted', 'Pending Approval'].includes(po.status)) {
        return fail(`PO in status "${po.status}" cannot be approved.`, 400);
      }
      po.status = 'Approved';
    } else if (action === 'reject') {
      if (!['Submitted', 'Pending Approval'].includes(po.status)) {
        return fail(`PO in status "${po.status}" cannot be rejected.`, 400);
      }
      po.status = 'Rejected';
    } else if (action === 'release') {
      if (po.status !== 'Approved') {
        return fail('Only an Approved PO can be released to a vendor.', 400);
      }
      po.status = 'Released';
      po.releasedAt = new Date();
    } else if (action === 'close') {
      if (!['Fully Received', 'Partially Received'].includes(po.status)) {
        return fail('Only received POs can be closed.', 400);
      }
      po.status = 'Closed';
    } else if (action === 'cancel') {
      if (['Partially Received', 'Fully Received', 'Closed'].includes(po.status)) {
        return fail('Cannot cancel a PO that already has posted receipts.', 400);
      }
      po.status = 'Cancelled';
    }

    po.approvalHistory.push({
      action: action.toUpperCase(),
      status: po.status,
      by: user.id,
      byName: user.name,
      remarks,
      at: new Date(),
    });
    await po.save();

    await recordAudit({
      companyId: user.companyId,
      user,
      action: `PO_${action.toUpperCase()}`,
      module: 'purchases',
      recordId: po._id,
      referenceDoc: po.poNumber,
      description: `PO ${po.poNumber} transitioned to ${po.status}`,
    });

    if (action === 'approve' || action === 'release') {
      await createNotification({
        companyId: user.companyId,
        targetRoles: ['SUPER_ADMIN', 'ADMIN', 'WAREHOUSE_MANAGER', 'STOREKEEPER'],
        category: 'PURCHASE',
        severity: 'success',
        title: `PO ${po.status}: ${po.poNumber}`,
        message: `Purchase Order ${po.poNumber} is now ${po.status} and ready for GRN receiving.`,
        link: '/purchases/orders',
        referenceDoc: po.poNumber,
      });
    }

    return ok(po);
  } catch (err) {
    return handleApiError(err);
  }
}
