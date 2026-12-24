import mongoose from 'mongoose';
import { companyIdField, baseOptions, registerModel } from './common';

const notificationSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    recipientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    targetRoles: [{ type: String }],
    category: {
      type: String,
      enum: ['PURCHASE', 'INVENTORY', 'WAREHOUSE', 'SALES', 'DISPATCH', 'SYSTEM', 'APPROVAL', 'ALERT'],
      default: 'SYSTEM',
    },
    severity: { type: String, enum: ['info', 'warning', 'danger', 'success'], default: 'info' },
    title: { type: String, required: true },
    message: { type: String, required: true },
    link: { type: String, default: '' },
    referenceDoc: { type: String, default: '' },
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    isRead: { type: Boolean, default: false },
  },
  baseOptions
);

notificationSchema.index({ companyId: 1, createdAt: -1 });
notificationSchema.index({ recipientId: 1, isRead: 1 });

export default registerModel('Notification', notificationSchema, 'notifications');
