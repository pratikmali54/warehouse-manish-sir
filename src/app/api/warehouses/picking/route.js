import { connectDB } from '@/lib/mongodb';
import PickingList from '@/models/PickingList';
import { requirePermission } from '@/lib/auth';
import { ok, handleApiError } from '@/lib/utilities/api';

export async function GET() {
  try {
    const user = await requirePermission('warehouses:read');
    await connectDB();
    const items = await PickingList.find({ companyId: user.companyId })
      .populate('warehouseId', 'code name')
      .populate('salesOrderId', 'soNumber')
      .sort({ createdAt: -1 })
      .lean();
    return ok({ items });
  } catch (err) {
    return handleApiError(err);
  }
}
