import { getSessionUser, invalidateSessionCache, SESSION_COOKIE, getCookieOptions } from '@/lib/auth';
import { getClientIp } from '@/lib/auth/rateLimiter';
import { ok } from '@/lib/utilities/api';
import { recordAudit } from '@/services/audit.service';

export async function POST(request) {
  const user = await getSessionUser();
  if (user) {
    invalidateSessionCache(user.id);
    await recordAudit({
      companyId: user.companyId,
      user,
      action: 'LOGOUT',
      module: 'auth',
      recordId: user.id,
      description: 'User signed out',
      ipAddress: getClientIp(request),
    });
  }
  const response = ok({ loggedOut: true });
  response.cookies.set(SESSION_COOKIE, '', { ...getCookieOptions(), maxAge: 0 });
  return response;
}
