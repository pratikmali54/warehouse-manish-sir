import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import { requireAuth, verifyPassword, hashPassword } from '@/lib/auth';
import { changePasswordSchema } from '@/lib/validations';
import { ok, fail, handleApiError } from '@/lib/utilities/api';
import { recordAudit } from '@/services/audit.service';

export async function POST(request) {
  try {
    const sessionUser = await requireAuth();
    const body = await request.json();
    const { currentPassword, newPassword } = changePasswordSchema.parse(body);

    await connectDB();
    const user = await User.findById(sessionUser.id).select('+passwordHash');
    if (!user) return fail('User not found', 404);

    const valid = await verifyPassword(currentPassword, user.passwordHash);
    if (!valid) return fail('Current password is incorrect.', 400);

    user.passwordHash = await hashPassword(newPassword);
    user.tokenVersion = (user.tokenVersion || 1) + 1;
    await user.save();

    await recordAudit({
      companyId: sessionUser.companyId,
      user: sessionUser,
      action: 'CHANGE_PASSWORD',
      module: 'auth',
      recordId: sessionUser.id,
      description: 'User changed account password',
    });

    return ok({ message: 'Password updated successfully.' });
  } catch (err) {
    return handleApiError(err);
  }
}
