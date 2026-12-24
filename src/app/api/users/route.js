import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import Role from '@/models/Role';
import { requirePermission, hashPassword } from '@/lib/auth';
import { ok, fail, handleApiError, parsePagination, escapeRegex } from '@/lib/utilities/api';
import { recordAudit } from '@/services/audit.service';

export async function GET(request) {
  try {
    const user = await requirePermission('users:read');
    await connectDB();
    const { searchParams } = new URL(request.url);
    const { page, limit, skip, search } = parsePagination(searchParams);

    const filter = { companyId: user.companyId };
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: rx }, { email: rx }, { employeeCode: rx }, { department: rx }];
    }

    const [items, total] = await Promise.all([
      User.find(filter).populate('roleId', 'code name').populate('assignedWarehouses', 'code name').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      User.countDocuments(filter),
    ]);

    return ok({ items, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request) {
  try {
    const actor = await requirePermission('users:create');
    const body = await request.json();
    if (!body.name || !body.email || !body.password || !body.roleId) {
      return fail('Name, email, password, and role are required.', 400);
    }

    await connectDB();
    const role = await Role.findById(body.roleId).lean();
    if (!role) return fail('Selected role not found.', 404);

    const passwordHash = await hashPassword(body.password);
    const created = await User.create({
      companyId: actor.companyId,
      employeeCode: body.employeeCode || '',
      name: body.name.trim(),
      email: body.email.toLowerCase().trim(),
      phone: body.phone || '',
      department: body.department || '',
      passwordHash,
      roleId: role._id,
      roleCode: role.code,
      assignedWarehouses: body.assignedWarehouses || [],
      allWarehouses: Boolean(body.allWarehouses || role.allWarehouses),
      status: body.status || 'Active',
    });

    await recordAudit({
      companyId: actor.companyId,
      user: actor,
      action: 'CREATE_USER',
      module: 'users',
      recordId: created._id,
      referenceDoc: created.email,
      description: `Created user ${created.name} (${role.name})`,
    });

    const safe = created.toObject();
    delete safe.passwordHash;
    return ok(safe, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
