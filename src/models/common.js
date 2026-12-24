import mongoose from 'mongoose';
import { DEFAULT_COMPANY_ID } from '@/lib/constants';

export const companyIdField = {
  type: String,
  default: DEFAULT_COMPANY_ID,
  index: true,
  required: true,
};

export const addressSchema = new mongoose.Schema(
  {
    line1: { type: String, trim: true, default: '' },
    line2: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    state: { type: String, trim: true, default: '' },
    country: { type: String, trim: true, default: 'India' },
    postalCode: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

export const approvalEntrySchema = new mongoose.Schema(
  {
    action: { type: String, required: true },
    status: { type: String, required: true },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    byName: { type: String, default: '' },
    remarks: { type: String, default: '' },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

export const baseOptions = {
  timestamps: true,
  versionKey: false,
};

export function registerModel(name, schema, collection) {
  if (mongoose.models[name]) {
    return mongoose.models[name];
  }
  return collection
    ? mongoose.model(name, schema, collection)
    : mongoose.model(name, schema);
}
