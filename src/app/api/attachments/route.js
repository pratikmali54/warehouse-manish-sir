import { connectDB } from '@/lib/mongodb';
import Attachment from '@/models/Attachment';
import { requireAuth } from '@/lib/auth';
import { saveUploadedFile } from '@/lib/storage';
import { ok, fail, handleApiError } from '@/lib/utilities/api';

export async function GET(request) {
  try {
    const user = await requireAuth();
    await connectDB();
    const { searchParams } = new URL(request.url);
    const filter = { companyId: user.companyId };
    if (searchParams.get('module')) filter.module = searchParams.get('module');
    if (searchParams.get('recordId')) filter.recordId = searchParams.get('recordId');

    const items = await Attachment.find(filter).populate('uploadedBy', 'name').sort({ createdAt: -1 }).lean();
    return ok({ items });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request) {
  try {
    const user = await requireAuth();
    const formData = await request.formData();
    const file = formData.get('file');
    const mod = String(formData.get('module') || 'general').toLowerCase();
    const recordId = String(formData.get('recordId') || '');
    if (!file || !recordId) return fail('File and recordId are required.', 400);

    const saved = await saveUploadedFile(file);
    await connectDB();
    const doc = await Attachment.create({
      companyId: user.companyId,
      module: mod,
      recordId,
      ...saved,
      uploadedBy: user.id,
    });
    return ok(doc, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
