import { connectDB } from '@/lib/mongodb';
import Role from '@/models/Role';
import { requirePermission } from '@/lib/auth';
import { ok, fail, handleApiError } from '@/lib/utilities/api';
import { recordAudit } from '@/services/audit.service';

export async function GET() {
  try {
    const user = await requirePermission('roles:read');
    await connectDB();
    const items = await Role.find({ companyId: user.companyId }).sort({ isSystem: -1, name: 1 }).lean();
    return ok({ items });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request) {
  try {
    const user = await requirePermission('roles:create');
    const body = await request.json();
    if (!body.code || !body.name) {
      return fail('Role code and name are required.', 400);
    }
    await connectDB();
    const role = await Role.create({
      companyId: user.companyId,
      code: String(body.code).toUpperCase().replace(/\s+/g, '_'),
      name: body.name.trim(),
      description: body.description || '',
      permissions: Array.isArray(body.permissions) ? body.permissions : [],
      allWarehouses: Boolean(body.allWarehouses),
      isSystem: false,
      status: 'Active',
    });

    await recordAudit({
      companyId: user.companyId,
      user,
      action: 'CREATE_ROLE',
      module: 'roles',
      recordId: role._id,
      referenceDoc: role.code,
      description: `Created custom role ${role.name}`,
      newValues: { permissions: role.permissions },
    });

    return ok(role, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
