import { connectDB } from '@/lib/mongodb';
import AuditLog from '@/models/AuditLog';
import { requirePermission } from '@/lib/auth';
import { ok, handleApiError, parsePagination, escapeRegex } from '@/lib/utilities/api';

export async function GET(request) {
  try {
    const user = await requirePermission('audit:read');
    await connectDB();
    const { searchParams } = new URL(request.url);
    const { page, limit, skip, search } = parsePagination(searchParams);

    const filter = { companyId: user.companyId };
    if (searchParams.get('module')) filter.module = searchParams.get('module');
    if (searchParams.get('status')) filter.status = searchParams.get('status');
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ action: rx }, { referenceDoc: rx }, { description: rx }, { userName: rx }];
    }

    const [items, total] = await Promise.all([
      AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      AuditLog.countDocuments(filter),
    ]);
    return ok({ items, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    return handleApiError(err);
  }
}
