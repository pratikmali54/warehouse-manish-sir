import mongoose from 'mongoose';
import { companyIdField, addressSchema, baseOptions, registerModel } from './common';

const warehouseSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    code: { type: String, required: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: ['Main', 'Distribution', 'Regional', 'Transit', 'Cold Storage', 'Retail'], default: 'Main' },
    managerName: { type: String, default: '' },
    managerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
    address: { type: addressSchema, default: () => ({}) },
    gstin: { type: String, default: '' },
    totalCapacitySqFt: { type: Number, default: 10000, min: 0 },
    usedCapacitySqFt: { type: Number, default: 0, min: 0 },
    allowNegativeStock: { type: Boolean, default: false },
    isDefault: { type: Boolean, default: false },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  },
  baseOptions
);

warehouseSchema.index({ companyId: 1, code: 1 }, { unique: true });

export default registerModel('Warehouse', warehouseSchema, 'warehouses');
