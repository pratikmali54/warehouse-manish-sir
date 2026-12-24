import { connectDB } from '@/lib/mongodb';
import PurchaseRequisition from '@/models/PurchaseRequisition';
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
      cancel: 'purchases:cancel',
    };
    const needed = permMap[action];
    if (!needed) return fail(`Unknown PR action: ${action}`, 400);

    const user = await requirePermission(needed);
    await connectDB();
    const pr = await PurchaseRequisition.findById(id);
    if (!pr) return fail('Purchase Requisition not found', 404);

    if (action === 'submit') {
      if (pr.status !== 'Draft') return fail('Only Draft PRs can be submitted.', 400);
      pr.status = 'Pending Approval';
    } else if (action === 'approve') {
      if (!['Submitted', 'Pending Approval'].includes(pr.status)) {
        return fail(`PR in status "${pr.status}" cannot be approved.`, 400);
      }
      pr.status = 'Approved';
    } else if (action === 'reject') {
      if (!['Submitted', 'Pending Approval'].includes(pr.status)) {
        return fail(`PR in status "${pr.status}" cannot be rejected.`, 400);
      }
      pr.status = 'Rejected';
    } else if (action === 'cancel') {
      if (['Converted to PO', 'Cancelled'].includes(pr.status)) {
        return fail(`PR in status "${pr.status}" cannot be cancelled.`, 400);
      }
      pr.status = 'Cancelled';
    }

    pr.approvalHistory.push({
      action: action.toUpperCase(),
      status: pr.status,
      by: user.id,
      byName: user.name,
      remarks,
      at: new Date(),
    });
    await pr.save();

    await recordAudit({
      companyId: user.companyId,
      user,
      action: `PR_${action.toUpperCase()}`,
      module: 'purchases',
      recordId: pr._id,
      referenceDoc: pr.prNumber,
      description: `PR ${pr.prNumber} -> ${pr.status}`,
    });

    await createNotification({
      companyId: user.companyId,
      recipientId: pr.requestedBy,
      category: 'PURCHASE',
      severity: action === 'reject' ? 'danger' : 'success',
      title: `PR ${pr.status}: ${pr.prNumber}`,
      message: `Your requisition ${pr.prNumber} was marked ${pr.status} by ${user.name}.`,
      link: '/purchases/requisitions',
      referenceDoc: pr.prNumber,
    });

    return ok(pr);
  } catch (err) {
    return handleApiError(err);
  }
}
