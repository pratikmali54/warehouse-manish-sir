import mongoose from 'mongoose';
import { companyIdField, baseOptions, registerModel } from './common';

const roleSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    code: { type: String, required: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    permissions: [{ type: String }],
    isSystem: { type: Boolean, default: false },
    allWarehouses: { type: Boolean, default: false },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  },
  baseOptions
);

roleSchema.index({ companyId: 1, code: 1 }, { unique: true });

export default registerModel('Role', roleSchema, 'roles');
