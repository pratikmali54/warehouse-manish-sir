import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import Role from '@/models/Role';
import { verifyPassword, signSessionToken, SESSION_COOKIE, getCookieOptions } from '@/lib/auth';
import { checkRateLimit, getClientIp } from '@/lib/auth/rateLimiter';
import { loginSchema } from '@/lib/validations';
import { ok, fail, handleApiError } from '@/lib/utilities/api';
import { recordAudit } from '@/services/audit.service';

export async function POST(request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`login:${ip}`, { max: 20, windowMs: 60_000 });
  if (!rl.allowed) {
    return fail('Too many login attempts. Please wait a minute and try again.', 429);
  }

  try {
    const body = await request.json();
    const { email, password } = loginSchema.parse(body);

    await connectDB();
    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash').lean();

    if (!user) {
      await recordAudit({
        action: 'LOGIN_FAILED',
        module: 'auth',
        description: `Login attempt for unknown email: ${email}`,
        ipAddress: ip,
        status: 'FAILED',
      });
      return fail('Invalid email or password.', 401);
    }

    if (user.status !== 'Active') {
      return fail('This account has been deactivated. Contact your administrator.', 403);
    }

    const match = await verifyPassword(password, user.passwordHash);
    if (!match) {
      await recordAudit({
        companyId: user.companyId,
        user: { id: user._id, name: user.name, email: user.email },
        action: 'LOGIN_FAILED',
        module: 'auth',
        recordId: String(user._id),
        description: 'Invalid password supplied',
        ipAddress: ip,
        status: 'FAILED',
      });
      return fail('Invalid email or password.', 401);
    }

    const role = await Role.findById(user.roleId).lean();
    if (!role || role.status !== 'Active') {
      return fail('Assigned role is inactive.', 403);
    }

    await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });

    const token = await signSessionToken({
      userId: String(user._id),
      companyId: user.companyId,
      roleCode: role.code,
      tokenVersion: user.tokenVersion || 1,
    });

    await recordAudit({
      companyId: user.companyId,
      user: { id: user._id, name: user.name, email: user.email },
      action: 'LOGIN_SUCCESS',
      module: 'auth',
      recordId: String(user._id),
      description: `User signed in (${role.name})`,
      ipAddress: ip,
      userAgent: request.headers.get('user-agent') || '',
      status: 'SUCCESS',
    });

    const response = ok({
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        roleCode: role.code,
        roleName: role.name,
        permissions: Array.from(new Set([...(role.permissions || []), ...(user.extraPermissions || [])])),
      },
    });
    response.cookies.set(SESSION_COOKIE, token, getCookieOptions());
    return response;
  } catch (err) {
    return handleApiError(err);
  }
}
