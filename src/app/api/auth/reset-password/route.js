import crypto from 'crypto';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import { hashPassword } from '@/lib/auth';
import { resetPasswordSchema } from '@/lib/validations';
import { ok, fail, handleApiError } from '@/lib/utilities/api';
import { recordAudit } from '@/services/audit.service';
import { getClientIp } from '@/lib/auth/rateLimiter';

export async function POST(request) {
  try {
    const body = await request.json();
    const { token, password } = resetPasswordSchema.parse(body);

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    await connectDB();

    const user = await User.findOne({
      resetTokenHash: tokenHash,
      resetTokenExpiresAt: { $gt: new Date() },
      status: 'Active',
    }).select('+resetTokenHash +resetTokenExpiresAt');

    if (!user) {
      return fail('Reset link is invalid or has expired.', 400);
    }

    user.passwordHash = await hashPassword(password);
    user.resetTokenHash = undefined;
    user.resetTokenExpiresAt = undefined;
    user.tokenVersion = (user.tokenVersion || 1) + 1;
    await user.save();

    await recordAudit({
      companyId: user.companyId,
      user: { id: user._id, name: user.name, email: user.email },
      action: 'PASSWORD_RESET',
      module: 'auth',
      recordId: String(user._id),
      description: 'Password was reset successfully',
      ipAddress: getClientIp(request),
    });

    return ok({ message: 'Password reset successful. You can now sign in.' });
  } catch (err) {
    return handleApiError(err);
  }
}
