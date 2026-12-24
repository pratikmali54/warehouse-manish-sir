import { requirePermission } from '@/lib/auth';
import { postStockAdjustment } from '@/services/warehouse.service';
import { getClientIp } from '@/lib/auth/rateLimiter';
import { ok, handleApiError } from '@/lib/utilities/api';

export async function POST(request, { params }) {
  try {
    const user = await requirePermission('inventory:approve');
    const { id } = await params;
    const res = await postStockAdjustment(id, user, getClientIp(request));
    return ok(res);
  } catch (err) {
    return handleApiError(err);
  }
}
