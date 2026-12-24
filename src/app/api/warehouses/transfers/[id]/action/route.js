import { connectDB } from '@/lib/mongodb';
import StockTransfer from '@/models/StockTransfer';
import { requirePermission } from '@/lib/auth';
import { shipStockTransfer, receiveStockTransfer } from '@/services/warehouse.service';
import { getClientIp } from '@/lib/auth/rateLimiter';
import { ok, fail, handleApiError } from '@/lib/utilities/api';

export async function POST(request, { params }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { action, receivedItems, remarks = '' } = body;
    const ip = getClientIp(request);

    if (action === 'ship') {
      const user = await requirePermission('warehouses:update');
      return ok(await shipStockTransfer(id, user, ip));
    }
    if (action === 'receive') {
      const user = await requirePermission('warehouses:update');
      return ok(await receiveStockTransfer(id, receivedItems, user, ip));
    }

    const permMap = {
      submit: 'warehouses:update',
      approve: 'warehouses:approve',
      reject: 'warehouses:reject',
      cancel: 'warehouses:update',
    };
    const needed = permMap[action];
    if (!needed) return fail(`Invalid transfer action: ${action}`, 400);

    const user = await requirePermission(needed);
    await connectDB();
    const transfer = await StockTransfer.findById(id);
    if (!transfer) return fail('Stock transfer not found', 404);

    if (action === 'submit') transfer.status = 'Submitted';
    else if (action === 'approve') transfer.status = 'Approved';
    else if (action === 'reject') transfer.status = 'Rejected';
    else if (action === 'cancel') {
      if (['In Transit', 'Completed'].includes(transfer.status)) {
        return fail('Cannot cancel a transfer that has already shipped.', 400);
      }
      transfer.status = 'Cancelled';
    }

    transfer.approvalHistory.push({
      action: action.toUpperCase(),
      status: transfer.status,
      by: user.id,
      byName: user.name,
      remarks,
      at: new Date(),
    });
    await transfer.save();
    return ok(transfer);
  } catch (err) {
    return handleApiError(err);
  }
}
