import { requirePermission } from '@/lib/auth';
import { postGRN } from '@/services/purchase.service';
import { getClientIp } from '@/lib/auth/rateLimiter';
import { ok, handleApiError } from '@/lib/utilities/api';

export async function POST(request, { params }) {
  try {
    const user = await requirePermission('purchases:approve');
    const { id } = await params;
    const result = await postGRN(id, user, getClientIp(request));
    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}
