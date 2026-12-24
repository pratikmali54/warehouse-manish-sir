import mongoose from 'mongoose';
import { companyIdField, baseOptions, registerModel } from './common';

const auditLogSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    userName: { type: String, default: 'System' },
    userEmail: { type: String, default: '' },
    action: { type: String, required: true, uppercase: true },
    module: { type: String, required: true, lowercase: true },
    recordId: { type: String, default: '' },
    referenceDoc: { type: String, default: '' },
    description: { type: String, default: '' },
    oldValues: { type: mongoose.Schema.Types.Mixed, default: null },
    newValues: { type: mongoose.Schema.Types.Mixed, default: null },
    ipAddress: { type: String, default: '' },
    userAgent: { type: String, default: '' },
    status: { type: String, enum: ['SUCCESS', 'FAILED', 'DENIED'], default: 'SUCCESS' },
  },
  baseOptions
);

auditLogSchema.index({ companyId: 1, createdAt: -1 });
auditLogSchema.index({ companyId: 1, module: 1, action: 1 });
auditLogSchema.index({ userId: 1, createdAt: -1 });

export default registerModel('AuditLog', auditLogSchema, 'auditLogs');
