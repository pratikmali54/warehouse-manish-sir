import mongoose from 'mongoose';
import { companyIdField, addressSchema, baseOptions, registerModel } from './common';

const customerSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    code: { type: String, required: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    contactPerson: { type: String, default: '' },
    email: { type: String, lowercase: true, trim: true, default: '' },
    phone: { type: String, default: '' },
    billingAddress: { type: addressSchema, default: () => ({}) },
    deliveryAddress: { type: addressSchema, default: () => ({}) },
    gstin: { type: String, uppercase: true, trim: true, default: '' },
    creditLimit: { type: Number, default: 0, min: 0 },
    paymentTermId: { type: mongoose.Schema.Types.ObjectId, ref: 'PaymentTerm', default: null },
    openingBalance: { type: Number, default: 0 },
    currentBalance: { type: Number, default: 0 },
    notes: { type: String, default: '' },
    status: { type: String, enum: ['Active', 'Inactive', 'Blocked'], default: 'Active' },
  },
  baseOptions
);

customerSchema.index({ companyId: 1, code: 1 }, { unique: true });
customerSchema.index({ companyId: 1, name: 'text', code: 'text' });

export default registerModel('Customer', customerSchema, 'customers');
