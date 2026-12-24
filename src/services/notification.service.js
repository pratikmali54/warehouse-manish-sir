import Notification from '@/models/Notification';
import { DEFAULT_COMPANY_ID } from '@/lib/constants';
import { sendEmailOptional } from '@/lib/mail';

export async function createNotification({
  companyId = DEFAULT_COMPANY_ID,
  recipientId = null,
  targetRoles = [],
  category = 'SYSTEM',
  severity = 'info',
  title,
  message,
  link = '',
  referenceDoc = '',
  emailTo = '',
  session = null,
}) {
  try {
    await Notification.create(
      [
        {
          companyId,
          recipientId,
          targetRoles,
          category,
          severity,
          title,
          message,
          link,
          referenceDoc,
          isRead: false,
        },
      ],
      session ? { session } : undefined
    );

    if (emailTo) {
      await sendEmailOptional({
        to: emailTo,
        subject: `[WMS] ${title}`,
        text: message,
        html: `<div style="font-family:Poppins,sans-serif;padding:16px"><h3>${title}</h3><p>${message}</p>${
          referenceDoc ? `<p><strong>Reference:</strong> ${referenceDoc}</p>` : ''
        }</div>`,
      });
    }
  } catch (err) {
    console.warn('[WMS Notification] Failed to create notification:', err?.message);
  }
}
