import mongoose from 'mongoose';
import { companyIdField, baseOptions, registerModel } from './common';

const documentSequenceSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    docType: { type: String, required: true, uppercase: true, trim: true },
    prefix: { type: String, required: true, uppercase: true, trim: true },
    financialYear: { type: String, required: true, trim: true },
    nextNumber: { type: Number, required: true, default: 1, min: 1 },
    padding: { type: Number, default: 6, min: 3, max: 10 },
    includeFinancialYear: { type: Boolean, default: false },
    separator: { type: String, default: '-' },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  },
  baseOptions
);

documentSequenceSchema.index({ companyId: 1, docType: 1, financialYear: 1 }, { unique: true });

export default registerModel('DocumentSequence', documentSequenceSchema, 'documentSequences');
