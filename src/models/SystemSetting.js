import mongoose from 'mongoose';
import { companyIdField, baseOptions, registerModel } from './common';

const systemSettingSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    key: { type: String, required: true, trim: true },
    value: { type: mongoose.Schema.Types.Mixed, default: {} },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  baseOptions
);

systemSettingSchema.index({ companyId: 1, key: 1 }, { unique: true });

export default registerModel('SystemSetting', systemSettingSchema, 'systemSettings');
