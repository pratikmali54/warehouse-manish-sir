import { connectDB } from '@/lib/mongodb';
import { requirePermission } from '@/lib/auth';
import { MASTER_REGISTRY } from '@/lib/constants/masterRegistry';
import { ok, fail, handleApiError } from '@/lib/utilities/api';
import { recordAudit } from '@/services/audit.service';

export async function GET(_request, { params }) {
  try {
    const { entity, id } = await params;
    const cfg = MASTER_REGISTRY[entity];
    if (!cfg) return fail(`Unknown master entity: ${entity}`, 404);

    await requirePermission(`${cfg.permission}:read`);
    await connectDB();

    let query = cfg.model.findById(id);
    for (const pop of cfg.populate) query = query.populate(pop);
    const doc = await query.lean();
    if (!doc) return fail('Record not found', 404);
    return ok(doc);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request, { params }) {
  try {
    const { entity, id } = await params;
    const cfg = MASTER_REGISTRY[entity];
    if (!cfg) return fail(`Unknown master entity: ${entity}`, 404);

    const user = await requirePermission(`${cfg.permission}:update`);
    const body = await request.json();
    await connectDB();

    const doc = await cfg.model.findByIdAndUpdate(
      id,
      { $set: body },
      { new: true, runValidators: true }
    ).lean();
    if (!doc) return fail('Record not found', 404);

    await recordAudit({
      companyId: user.companyId,
      user,
      action: `UPDATE_${entity.toUpperCase()}`,
      module: cfg.permission,
      recordId: id,
      referenceDoc: doc.sku || doc.code || doc.docType || doc.name || '',
      description: `Updated ${entity} record`,
    });

    return ok(doc);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_request, { params }) {
  try {
    const { entity, id } = await params;
    const cfg = MASTER_REGISTRY[entity];
    if (!cfg) return fail(`Unknown master entity: ${entity}`, 404);

    const user = await requirePermission(`${cfg.permission}:delete`);
    await connectDB();

    const doc = await cfg.model.findByIdAndUpdate(
      id,
      { $set: { status: 'Inactive' } },
      { new: true }
    ).lean();
    if (!doc) return fail('Record not found', 404);

    await recordAudit({
      companyId: user.companyId,
      user,
      action: `DEACTIVATE_${entity.toUpperCase()}`,
      module: cfg.permission,
      recordId: id,
      referenceDoc: doc.sku || doc.code || doc.name || '',
      description: `Deactivated ${entity} record`,
    });

    return ok(doc);
  } catch (err) {
    return handleApiError(err);
  }
}
