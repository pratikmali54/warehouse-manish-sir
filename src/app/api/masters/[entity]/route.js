import { connectDB } from '@/lib/mongodb';
import { requirePermission } from '@/lib/auth';
import { MASTER_REGISTRY } from '@/lib/constants/masterRegistry';
import { ok, fail, handleApiError, parsePagination, escapeRegex } from '@/lib/utilities/api';
import { recordAudit } from '@/services/audit.service';

export async function GET(request, { params }) {
  try {
    const { entity } = await params;
    const cfg = MASTER_REGISTRY[entity];
    if (!cfg) return fail(`Unknown master entity: ${entity}`, 404);

    const user = await requirePermission(`${cfg.permission}:read`);
    await connectDB();

    const { searchParams } = new URL(request.url);
    const { page, limit, skip, search, sortBy, sortDir } = parsePagination(searchParams);
    const status = searchParams.get('status');
    const warehouseId = searchParams.get('warehouseId');
    const type = searchParams.get('type');

    const filter = { companyId: user.companyId };
    if (status) filter.status = status;
    if (warehouseId && entity === 'locations') filter.warehouseId = warehouseId;
    if (type && (entity === 'locations' || entity === 'warehouses')) filter.type = type;

    if (search && cfg.searchFields.length > 0) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = cfg.searchFields.map((f) => ({ [f]: rx }));
    }

    let query = cfg.model.find(filter).sort({ [sortBy]: sortDir }).skip(skip).limit(limit);
    for (const pop of cfg.populate) {
      query = query.populate(pop);
    }

    const [items, total] = await Promise.all([query.lean(), cfg.model.countDocuments(filter)]);
    return ok({ items, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request, { params }) {
  try {
    const { entity } = await params;
    const cfg = MASTER_REGISTRY[entity];
    if (!cfg) return fail(`Unknown master entity: ${entity}`, 404);

    const user = await requirePermission(`${cfg.permission}:create`);
    const raw = await request.json();
    const payload = cfg.schema ? cfg.schema.parse(raw) : raw;

    await connectDB();
    const doc = await cfg.model.create({
      ...payload,
      companyId: user.companyId,
      ...(entity === 'products' ? { createdBy: user.id } : {}),
    });

    await recordAudit({
      companyId: user.companyId,
      user,
      action: `CREATE_${entity.toUpperCase()}`,
      module: cfg.permission,
      recordId: doc._id,
      referenceDoc: doc.sku || doc.code || doc.docType || doc.name || '',
      description: `Created ${entity} record`,
    });

    return ok(doc, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
