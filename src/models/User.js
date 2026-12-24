import mongoose from 'mongoose';
import { companyIdField, baseOptions, registerModel } from './common';

const userSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    employeeCode: { type: String, trim: true, default: '' },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: '' },
    department: { type: String, trim: true, default: '' },
    passwordHash: { type: String, required: true, select: false },
    roleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Role', required: true },
    roleCode: { type: String, required: true, uppercase: true },
    extraPermissions: [{ type: String }],
    assignedWarehouses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse' }],
    allWarehouses: { type: Boolean, default: false },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
    lastLoginAt: { type: Date },
    tokenVersion: { type: Number, default: 1 },
    resetTokenHash: { type: String, select: false },
    resetTokenExpiresAt: { type: Date, select: false },
    avatarInitials: { type: String, default: '' },
  },
  baseOptions
);

userSchema.index({ companyId: 1, email: 1 }, { unique: true });
userSchema.index({ roleCode: 1, status: 1 });

export default registerModel('User', userSchema, 'users');
