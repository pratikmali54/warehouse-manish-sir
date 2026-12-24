import { connectDB } from '@/lib/mongodb';
import SalesOrder from '@/models/SalesOrder';
import { requirePermission } from '@/lib/auth';
import { approveAndReserveSalesOrder, cancelSalesOrder } from '@/services/sales.service';
import { getClientIp } from '@/lib/auth/rateLimiter';
import { ok, fail, handleApiError } from '@/lib/utilities/api';

export async function POST(request, { params }) {
  try {
    const { id } = await params;
    const { action, remarks = '' } = await request.json();
    const ip = getClientIp(request);

    if (action === 'approve' || action === 'reserve') {
      const user = await requirePermission('sales:approve');
      return ok(await approveAndReserveSalesOrder(id, user, ip));
    }
    if (action === 'cancel') {
      const user = await requirePermission('sales:cancel');
      return ok(await cancelSalesOrder(id, remarks, user, ip));
    }

    const user = await requirePermission('sales:update');
    await connectDB();
    const so = await SalesOrder.findById(id);
    if (!so) return fail('Sales order not found', 404);

    if (action === 'submit') so.status = 'Pending Approval';
    else if (action === 'release') so.status = 'Released';
    else if (action === 'reject') so.status = 'Rejected';
    else return fail(`Unknown sales order action: ${action}`, 400);

    so.approvalHistory.push({
      action: action.toUpperCase(),
      status: so.status,
      by: user.id,
      byName: user.name,
      remarks,
      at: new Date(),
    });
    await so.save();
    return ok(so);
  } catch (err) {
    return handleApiError(err);
  }
}
