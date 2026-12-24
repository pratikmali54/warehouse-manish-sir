import mongoose from 'mongoose';
import { companyIdField, baseOptions, registerModel } from './common';

const paymentTermSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    code: { type: String, required: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    dueDays: { type: Number, required: true, min: 0, default: 30 },
    description: { type: String, default: '' },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  },
  baseOptions
);

paymentTermSchema.index({ companyId: 1, code: 1 }, { unique: true });

export default registerModel('PaymentTerm', paymentTermSchema, 'paymentTerms');
