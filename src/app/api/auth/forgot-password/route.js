import crypto from 'crypto';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import { forgotPasswordSchema } from '@/lib/validations';
import { checkRateLimit, getClientIp } from '@/lib/auth/rateLimiter';
import { ok, fail, handleApiError } from '@/lib/utilities/api';
import { sendEmailOptional } from '@/lib/mail';
import { recordAudit } from '@/services/audit.service';

export async function POST(request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`forgot:${ip}`, { max: 8, windowMs: 60_000 });
  if (!rl.allowed) return fail('Too many requests. Please wait and try again.', 429);

  try {
    const body = await request.json();
    const { email } = forgotPasswordSchema.parse(body);

    await connectDB();
    const user = await User.findOne({ email: email.toLowerCase(), status: 'Active' });

    let devResetToken = undefined;
    if (user) {
      const rawToken = crypto.randomBytes(24).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      user.resetTokenHash = tokenHash;
      user.resetTokenExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
      await user.save();

      const resetUrl = `${process.env.APP_URL || 'http://localhost:3000'}/reset-password?token=${rawToken}`;
      await sendEmailOptional({
        to: user.email,
        subject: 'Password Reset Request — WMS',
        text: `Reset your password using this link (expires in 30 minutes): ${resetUrl}`,
        html: `<p>Click below to reset your password (expires in 30 minutes):</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
      });

      if (process.env.NODE_ENV !== 'production') {
        devResetToken = rawToken;
      }

      await recordAudit({
        companyId: user.companyId,
        user: { id: user._id, name: user.name, email: user.email },
        action: 'FORGOT_PASSWORD_REQUEST',
        module: 'auth',
        recordId: String(user._id),
        description: 'Password reset token issued',
        ipAddress: ip,
      });
    }

    return ok({
      message: 'If an active account matches that email, a reset link has been generated.',
      ...(devResetToken ? { devResetToken } : {}),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
