import mongoose from 'mongoose';
import { UOM_CATEGORIES } from '@/lib/constants';
import { companyIdField, baseOptions, registerModel } from './common';

const unitSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    code: { type: String, required: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    symbol: { type: String, required: true, trim: true },
    category: { type: String, enum: UOM_CATEGORIES, default: 'Count' },
    decimalPlaces: { type: Number, default: 2, min: 0, max: 4 },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  },
  baseOptions
);

unitSchema.index({ companyId: 1, code: 1 }, { unique: true });

export default registerModel('Unit', unitSchema, 'units');
