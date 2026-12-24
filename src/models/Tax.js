import mongoose from 'mongoose';
import { companyIdField, baseOptions, registerModel } from './common';

const taxSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    code: { type: String, required: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    rate: { type: Number, required: true, min: 0, max: 100 },
    cgstRate: { type: Number, default: 0, min: 0, max: 100 },
    sgstRate: { type: Number, default: 0, min: 0, max: 100 },
    igstRate: { type: Number, default: 0, min: 0, max: 100 },
    description: { type: String, default: '' },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  },
  baseOptions
);

taxSchema.index({ companyId: 1, code: 1 }, { unique: true });

export default registerModel('Tax', taxSchema, 'taxes');
