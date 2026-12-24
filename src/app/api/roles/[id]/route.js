import { connectDB } from '@/lib/mongodb';
import Role from '@/models/Role';
import { requirePermission, invalidateAllSessionsCache } from '@/lib/auth';
import { ok, fail, handleApiError } from '@/lib/utilities/api';
import { recordAudit } from '@/services/audit.service';

export async function PATCH(request, { params }) {
  try {
    const user = await requirePermission('roles:update');
    const { id } = await params;
    const body = await request.json();
    await connectDB();

    const role = await Role.findById(id);
    if (!role) return fail('Role not found', 404);
    if (role.code === 'SUPER_ADMIN' && user.roleCode !== 'SUPER_ADMIN') {
      return fail('Only Super Admin can modify the Super Admin role.', 403);
    }

    const oldPerms = [...role.permissions];
    if (body.name) role.name = body.name.trim();
    if (body.description !== undefined) role.description = body.description;
    if (Array.isArray(body.permissions)) role.permissions = body.permissions;
    if (body.allWarehouses !== undefined) role.allWarehouses = Boolean(body.allWarehouses);
    if (body.status && !role.isSystem) role.status = body.status;
    await role.save();
    invalidateAllSessionsCache();

    await recordAudit({
      companyId: user.companyId,
      user,
      action: 'UPDATE_ROLE',
      module: 'roles',
      recordId: role._id,
      referenceDoc: role.code,
      description: `Updated permissions for role ${role.name}`,
      oldValues: { permissions: oldPerms },
      newValues: { permissions: role.permissions },
    });

    return ok(role);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_request, { params }) {
  try {
    const user = await requirePermission('roles:delete');
    const { id } = await params;
    await connectDB();

    const role = await Role.findById(id);
    if (!role) return fail('Role not found', 404);
    if (role.isSystem) return fail('System roles cannot be deleted.', 400);

    await Role.deleteOne({ _id: id });
    await recordAudit({
      companyId: user.companyId,
      user,
      action: 'DELETE_ROLE',
      module: 'roles',
      recordId: id,
      referenceDoc: role.code,
      description: `Deleted custom role ${role.name}`,
    });

    return ok({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
