import mongoose from 'mongoose';
import { companyIdField, baseOptions, registerModel } from './common';

const transporterSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    code: { type: String, required: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    contactPerson: { type: String, default: '' },
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
    gstin: { type: String, default: '' },
    address: { type: String, default: '' },
    serviceAreas: { type: String, default: '' },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  },
  baseOptions
);

transporterSchema.index({ companyId: 1, code: 1 }, { unique: true });

export default registerModel('Transporter', transporterSchema, 'transporters');
