import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import Role from '@/models/Role';
import { requirePermission, hashPassword, invalidateSessionCache } from '@/lib/auth';
import { ok, fail, handleApiError } from '@/lib/utilities/api';
import { recordAudit } from '@/services/audit.service';

export async function PATCH(request, { params }) {
  try {
    const actor = await requirePermission('users:update');
    const { id } = await params;
    const body = await request.json();
    await connectDB();

    const user = await User.findById(id);
    if (!user) return fail('User not found', 404);
    invalidateSessionCache(id);

    if (body.name) user.name = body.name.trim();
    if (body.phone !== undefined) user.phone = body.phone;
    if (body.department !== undefined) user.department = body.department;
    if (body.employeeCode !== undefined) user.employeeCode = body.employeeCode;
    if (body.status) {
      user.status = body.status;
      if (body.status === 'Inactive') user.tokenVersion = (user.tokenVersion || 1) + 1;
    }
    if (body.allWarehouses !== undefined) user.allWarehouses = Boolean(body.allWarehouses);
    if (Array.isArray(body.assignedWarehouses)) user.assignedWarehouses = body.assignedWarehouses;
    if (body.roleId) {
      const role = await Role.findById(body.roleId).lean();
      if (!role) return fail('Role not found', 404);
      user.roleId = role._id;
      user.roleCode = role.code;
      user.tokenVersion = (user.tokenVersion || 1) + 1;
    }
    if (body.password && body.password.length >= 8) {
      user.passwordHash = await hashPassword(body.password);
      user.tokenVersion = (user.tokenVersion || 1) + 1;
    }

    await user.save();
    invalidateSessionCache(user._id);
    await recordAudit({
      companyId: actor.companyId,
      user: actor,
      action: 'UPDATE_USER',
      module: 'users',
      recordId: user._id,
      referenceDoc: user.email,
      description: `Updated user ${user.name} (status: ${user.status})`,
    });

    const safe = user.toObject();
    delete safe.passwordHash;
    return ok(safe);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_request, { params }) {
  try {
    const actor = await requirePermission('users:delete');
    const { id } = await params;
    await connectDB();

    if (String(id) === actor.id) {
      return fail('You cannot deactivate your own active account.', 400);
    }

    const user = await User.findByIdAndUpdate(
      id,
      { $set: { status: 'Inactive' }, $inc: { tokenVersion: 1 } },
      { new: true }
    ).lean();
    if (!user) return fail('User not found', 404);
    invalidateSessionCache(id);

    await recordAudit({
      companyId: actor.companyId,
      user: actor,
      action: 'DEACTIVATE_USER',
      module: 'users',
      recordId: id,
      referenceDoc: user.email,
      description: `Deactivated user ${user.name}`,
    });

    return ok(user);
  } catch (err) {
    return handleApiError(err);
  }
}
