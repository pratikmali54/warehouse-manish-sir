import { connectDB } from '@/lib/mongodb';
import Notification from '@/models/Notification';
import { requireAuth } from '@/lib/auth';
import { cacheGet, cacheSet, cacheDeletePrefix } from '@/lib/cache';
import { ok, handleApiError } from '@/lib/utilities/api';

export async function GET() {
  try {
    const user = await requireAuth();
    const cacheKey = `notif:${user.companyId}:${user.id}`;
    const cached = cacheGet(cacheKey);
    if (cached) return ok(cached);

    await connectDB();
    const filter = {
      companyId: user.companyId,
      $or: [
        { recipientId: user.id },
        { targetRoles: user.roleCode },
        { recipientId: null, targetRoles: { $size: 0 } },
      ],
    };

    const items = await Notification.find(filter)
      .select('category severity title message link referenceDoc isRead readBy createdAt')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    const unreadCount = items.filter((n) => !n.isRead && !(n.readBy || []).map(String).includes(user.id)).length;
    const payload = { items, unreadCount };
    cacheSet(cacheKey, payload, 15_000);
    return ok(payload);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request) {
  try {
    const user = await requireAuth();
    const body = await request.json();
    await connectDB();

    if (body.markAll) {
      await Notification.updateMany(
        { companyId: user.companyId },
        { $addToSet: { readBy: user.id }, $set: { isRead: true } }
      );
      cacheDeletePrefix(`notif:${user.companyId}:`);
      return ok({ markedAll: true });
    }
    if (body.id) {
      await Notification.updateOne(
        { _id: body.id },
        { $addToSet: { readBy: user.id }, $set: { isRead: true } }
      );
      cacheDeletePrefix(`notif:${user.companyId}:`);
      return ok({ marked: true });
    }
    return ok({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
