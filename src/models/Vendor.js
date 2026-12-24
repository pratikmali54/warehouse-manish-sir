import mongoose from 'mongoose';
import { companyIdField, addressSchema, baseOptions, registerModel } from './common';

const vendorSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    code: { type: String, required: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    contactPerson: { type: String, default: '' },
    email: { type: String, lowercase: true, trim: true, default: '' },
    phone: { type: String, default: '' },
    altPhone: { type: String, default: '' },
    billingAddress: { type: addressSchema, default: () => ({}) },
    shippingAddress: { type: addressSchema, default: () => ({}) },
    gstin: { type: String, uppercase: true, trim: true, default: '' },
    pan: { type: String, uppercase: true, trim: true, default: '' },
    paymentTermId: { type: mongoose.Schema.Types.ObjectId, ref: 'PaymentTerm', default: null },
    bankDetails: {
      bankName: { type: String, default: '' },
      accountName: { type: String, default: '' },
      accountNumber: { type: String, default: '' },
      ifscCode: { type: String, default: '' },
    },
    creditLimit: { type: Number, default: 0, min: 0 },
    openingBalance: { type: Number, default: 0 },
    currentBalance: { type: Number, default: 0 },
    rating: { type: Number, default: 4, min: 1, max: 5 },
    notes: { type: String, default: '' },
    status: { type: String, enum: ['Active', 'Inactive', 'Blocked'], default: 'Active' },
  },
  baseOptions
);

vendorSchema.index({ companyId: 1, code: 1 }, { unique: true });
vendorSchema.index({ companyId: 1, name: 'text', code: 'text', gstin: 'text' });

export default registerModel('Vendor', vendorSchema, 'vendors');
