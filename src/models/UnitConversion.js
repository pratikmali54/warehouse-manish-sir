import mongoose from 'mongoose';
import { companyIdField, baseOptions, registerModel } from './common';

const unitConversionSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    fromUnitId: { type: mongoose.Schema.Types.ObjectId, ref: 'Unit', required: true },
    toUnitId: { type: mongoose.Schema.Types.ObjectId, ref: 'Unit', required: true },
    factor: { type: Number, required: true, min: 0.000001 },
    description: { type: String, default: '' },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  },
  baseOptions
);

unitConversionSchema.index({ companyId: 1, fromUnitId: 1, toUnitId: 1 }, { unique: true });

export default registerModel('UnitConversion', unitConversionSchema, 'unitConversions');
