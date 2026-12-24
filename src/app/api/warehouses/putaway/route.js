import { connectDB } from '@/lib/mongodb';
import PutawayTask from '@/models/PutawayTask';
import { requirePermission } from '@/lib/auth';
import { ok, fail, handleApiError } from '@/lib/utilities/api';

export async function GET() {
  try {
    const user = await requirePermission('warehouses:read');
    await connectDB();
    const items = await PutawayTask.find({ companyId: user.companyId })
      .populate('warehouseId', 'code name')
      .populate('productId', 'sku name')
      .populate('destinationLocationId', 'code name')
      .sort({ createdAt: -1 })
      .lean();
    return ok({ items });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request) {
  try {
    await requirePermission('warehouses:update');
    const body = await request.json();
    if (!body.id) return fail('Task ID is required', 400);
    await connectDB();
    const task = await PutawayTask.findByIdAndUpdate(
      body.id,
      {
        $set: {
          ...(body.destinationLocationId ? { destinationLocationId: body.destinationLocationId } : {}),
          status: body.status || 'Completed',
          ...(body.status === 'Completed' ? { completedAt: new Date() } : {}),
        },
      },
      { new: true }
    ).lean();
    return ok(task);
  } catch (err) {
    return handleApiError(err);
  }
}
