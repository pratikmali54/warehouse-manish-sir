import { connectDB } from '@/lib/mongodb';
import Vendor from '@/models/Vendor';
import { requirePermission } from '@/lib/auth';
import { vendorSchema } from '@/lib/validations';
import { ok, handleApiError, parsePagination, escapeRegex } from '@/lib/utilities/api';
import { recordAudit } from '@/services/audit.service';

export async function GET(request) {
  try {
    const user = await requirePermission('vendors:read');
    await connectDB();
    const { searchParams } = new URL(request.url);
    const { page, limit, skip, search, sortBy, sortDir } = parsePagination(searchParams);
    const status = searchParams.get('status');

    const filter = { companyId: user.companyId };
    if (status) filter.status = status;
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ code: rx }, { name: rx }, { contactPerson: rx }, { gstin: rx }, { email: rx }];
    }

    const [items, total] = await Promise.all([
      Vendor.find(filter).populate('paymentTermId', 'code name dueDays').sort({ [sortBy]: sortDir }).skip(skip).limit(limit).lean(),
      Vendor.countDocuments(filter),
    ]);

    return ok({ items, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request) {
  try {
    const user = await requirePermission('vendors:create');
    const body = vendorSchema.parse(await request.json());
    await connectDB();

    const vendor = await Vendor.create({
      ...body,
      companyId: user.companyId,
      currentBalance: body.openingBalance || 0,
    });

    await recordAudit({
      companyId: user.companyId,
      user,
      action: 'CREATE_VENDOR',
      module: 'vendors',
      recordId: vendor._id,
      referenceDoc: vendor.code,
      description: `Created vendor ${vendor.name}`,
    });

    return ok(vendor, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
