import mongoose from 'mongoose';
import { PR_STATUSES } from '@/lib/constants';
import { companyIdField, approvalEntrySchema, baseOptions, registerModel } from './common';

const prItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productSku: { type: String, default: '' },
    productName: { type: String, default: '' },
    uomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Unit', required: true },
    uomSymbol: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 0.001 },
    estimatedPrice: { type: Number, default: 0, min: 0 },
    remarks: { type: String, default: '' },
  },
  { _id: false }
);

const prSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    prNumber: { type: String, required: true, trim: true, uppercase: true },
    date: { type: Date, default: Date.now },
    department: { type: String, default: 'Operations' },
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    requestedByName: { type: String, default: '' },
    warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse', required: true },
    requiredDate: { type: Date },
    priority: { type: String, enum: ['Low', 'Normal', 'High', 'Urgent'], default: 'Normal' },
    purpose: { type: String, default: '' },
    remarks: { type: String, default: '' },
    items: [prItemSchema],
    totalEstimatedAmount: { type: Number, default: 0 },
    status: { type: String, enum: PR_STATUSES, default: 'Draft' },
    convertedToRfqId: { type: mongoose.Schema.Types.ObjectId, ref: 'RFQ', default: null },
    convertedToPoId: { type: mongoose.Schema.Types.ObjectId, ref: 'PurchaseOrder', default: null },
    approvalHistory: [approvalEntrySchema],
  },
  baseOptions
);

prSchema.index({ companyId: 1, prNumber: 1 }, { unique: true });
prSchema.index({ companyId: 1, status: 1, createdAt: -1 });

export default registerModel('PurchaseRequisition', prSchema, 'purchaseRequisitions');
