import { requirePermission } from '@/lib/auth';
import { postSalesReturn } from '@/services/sales.service';
import { getClientIp } from '@/lib/auth/rateLimiter';
import { ok, handleApiError } from '@/lib/utilities/api';

export async function POST(request, { params }) {
  try {
    const user = await requirePermission('sales:approve');
    const { id } = await params;
    const res = await postSalesReturn(id, user, getClientIp(request));
    return ok(res);
  } catch (err) {
    return handleApiError(err);
  }
}
