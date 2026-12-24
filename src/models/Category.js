import mongoose from 'mongoose';
import { companyIdField, baseOptions, registerModel } from './common';

const categorySchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    code: { type: String, required: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  },
  baseOptions
);

categorySchema.index({ companyId: 1, code: 1 }, { unique: true });
categorySchema.index({ companyId: 1, parentId: 1 });

export default registerModel('Category', categorySchema, 'categories');
