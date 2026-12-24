import { connectDB } from '@/lib/mongodb';
import SystemSetting from '@/models/SystemSetting';
import { requireAuth } from '@/lib/auth';
import { ok, handleApiError } from '@/lib/utilities/api';

const keyForUser = (userId) => `dashboard_layout:${userId}`;

export async function GET() {
  try {
    const user = await requireAuth();
    await connectDB();
    const doc = await SystemSetting.findOne({
      companyId: user.companyId,
      key: keyForUser(user.id),
    }).lean();
    return ok({ layout: Array.isArray(doc?.value) ? doc.value : null });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(request) {
  try {
    const user = await requireAuth();
    const body = await request.json();
    const layout = Array.isArray(body?.layout)
      ? body.layout
          .filter((item) => item && typeof item.id === 'string')
          .map(({ id, span, enabled }) => ({
            id,
            span: typeof span === 'string' ? span : 'half',
            enabled: Boolean(enabled),
          }))
      : null;

    await connectDB();
    if (!layout) {
      await SystemSetting.deleteOne({
        companyId: user.companyId,
        key: keyForUser(user.id),
      });
      return ok({ layout: null, reset: true });
    }

    await SystemSetting.findOneAndUpdate(
      { companyId: user.companyId, key: keyForUser(user.id) },
      { $set: { value: layout, updatedBy: user.id } },
      { upsert: true, new: true }
    );

    return ok({ layout });
  } catch (err) {
    return handleApiError(err);
  }
}
