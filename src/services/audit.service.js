import AuditLog from '@/models/AuditLog';
import { DEFAULT_COMPANY_ID } from '@/lib/constants';

export async function recordAudit({
  companyId = DEFAULT_COMPANY_ID,
  user = null,
  action,
  module,
  recordId = '',
  referenceDoc = '',
  description = '',
  oldValues = null,
  newValues = null,
  ipAddress = '',
  userAgent = '',
  status = 'SUCCESS',
  session = null,
}) {
  try {
    const doc = {
      companyId,
      userId: user?.id || null,
      userName: user?.name || 'System',
      userEmail: user?.email || '',
      action: String(action || 'UPDATE').toUpperCase(),
      module: String(module || 'system').toLowerCase(),
      recordId: String(recordId || ''),
      referenceDoc: String(referenceDoc || ''),
      description,
      oldValues,
      newValues,
      ipAddress,
      userAgent,
      status,
    };
    await AuditLog.create([doc], session ? { session } : undefined);
  } catch (err) {
    console.warn('[WMS Audit] Failed to write audit log:', err?.message);
  }
}
