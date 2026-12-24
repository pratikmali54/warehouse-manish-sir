import { connectDB } from '@/lib/mongodb';
import DispatchOrder from '@/models/DispatchOrder';
import { requirePermission } from '@/lib/auth';
import { shipDispatchOrder, confirmDelivery } from '@/services/dispatch.service';
import { generateDocumentNumber } from '@/services/numbering.service';
import { getClientIp } from '@/lib/auth/rateLimiter';
import { ok, fail, handleApiError } from '@/lib/utilities/api';

export async function POST(request, { params }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { action, remarks = '' } = body;
    const ip = getClientIp(request);

    if (action === 'ship') {
      const user = await requirePermission('dispatch:update');
      return ok(await shipDispatchOrder(id, user, ip));
    }
    if (action === 'deliver') {
      const user = await requirePermission('dispatch:update');
      return ok(await confirmDelivery(id, body, user, ip));
    }

    const user = await requirePermission(action === 'approve' ? 'dispatch:approve' : 'dispatch:update');
    await connectDB();
    const dispatch = await DispatchOrder.findById(id);
    if (!dispatch) return fail('Dispatch order not found', 404);

    if (action === 'approve') {
      dispatch.status = 'Approved';
      if (!dispatch.pickingNumber) dispatch.pickingNumber = await generateDocumentNumber('PK', { companyId: user.companyId });
    } else if (action === 'pick') {
      dispatch.status = 'Picked';
      dispatch.items.forEach((i) => { i.pickedQty = i.dispatchQty; });
    } else if (action === 'pack') {
      dispatch.status = 'Packed';
      if (!dispatch.packingNumber) dispatch.packingNumber = await generateDocumentNumber('PKG', { companyId: user.companyId });
      dispatch.items.forEach((i) => { i.packedQty = i.dispatchQty; });
    } else if (action === 'reject') {
      dispatch.status = 'Rejected';
    } else if (action === 'cancel') {
      if (['Dispatched', 'Delivered', 'Partially Delivered'].includes(dispatch.status)) {
        return fail('Cannot cancel a dispatch after it has shipped.', 400);
      }
      dispatch.status = 'Cancelled';
    } else {
      return fail(`Unknown dispatch action: ${action}`, 400);
    }

    dispatch.approvalHistory.push({
      action: action.toUpperCase(),
      status: dispatch.status,
      by: user.id,
      byName: user.name,
      remarks,
      at: new Date(),
    });
    await dispatch.save();
    return ok(dispatch);
  } catch (err) {
    return handleApiError(err);
  }
}
