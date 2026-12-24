import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import Role from '@/models/Role'; // eslint-disable-line no-unused-vars -- ensures Role schema is registered for populate
import { hasPermission } from '@/lib/permissions';
import { cacheGet, cacheSet, cacheDeletePrefix } from '@/lib/cache';

export const SESSION_COOKIE = 'wms_session';
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours
const SESSION_CACHE_MS = 15_000;

export function invalidateSessionCache(userId) {
  if (userId) cacheDeletePrefix(`session:${userId}:`);
  else cacheDeletePrefix('session:');
}

export function invalidateAllSessionsCache() {
  cacheDeletePrefix('session:');
}

function getSecretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error('AUTH_SECRET must be set and at least 16 characters long.');
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(plain) {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}

export async function signSessionToken(payload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(token) {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload;
  } catch {
    return null;
  }
}

export function getCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && process.env.APP_URL?.startsWith('https://'),
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  };
}

export async function getSessionUser() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;
    if (!token) return null;

    const payload = await verifySessionToken(token);
    if (!payload?.userId) return null;

    const cacheKey = `session:${payload.userId}:${payload.tokenVersion || 1}`;
    const cached = cacheGet(cacheKey);
    if (cached) return cached;

    await connectDB();
    // Single DB round-trip via populate instead of 2 sequential queries
    const user = await User.findById(payload.userId)
      .select('companyId name email phone department employeeCode roleId extraPermissions assignedWarehouses allWarehouses status tokenVersion avatarInitials')
      .populate('roleId', 'code name permissions allWarehouses status')
      .lean();
    if (!user || user.status !== 'Active') return null;
    if ((payload.tokenVersion || 1) !== (user.tokenVersion || 1)) return null;

    const role = user.roleId;
    if (!role || role.status !== 'Active') return null;

    const permissions = Array.from(
      new Set([...(role.permissions || []), ...(user.extraPermissions || [])])
    );

    const sessionUser = {
      id: String(user._id),
      companyId: user.companyId,
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      department: user.department || '',
      employeeCode: user.employeeCode || '',
      roleId: String(role._id),
      roleCode: role.code,
      roleName: role.name,
      permissions,
      allWarehouses: Boolean(user.allWarehouses || role.allWarehouses || role.code === 'SUPER_ADMIN'),
      assignedWarehouses: (user.assignedWarehouses || []).map(String),
      avatarInitials:
        user.avatarInitials ||
        user.name
          .split(' ')
          .map((w) => w[0])
          .slice(0, 2)
          .join('')
          .toUpperCase(),
    };

    cacheSet(cacheKey, sessionUser, SESSION_CACHE_MS);
    return sessionUser;
  } catch {
    return null;
  }
}

export async function requireAuth() {
  const user = await getSessionUser();
  if (!user) {
    const err = new Error('Authentication required');
    err.statusCode = 401;
    throw err;
  }
  return user;
}

export async function requirePermission(permission) {
  const user = await requireAuth();
  if (!hasPermission(user, permission)) {
    const err = new Error(`Forbidden: missing permission "${permission}"`);
    err.statusCode = 403;
    throw err;
  }
  return user;
}
