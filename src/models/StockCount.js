import mongoose from 'mongoose';
import { companyIdField, approvalEntrySchema, baseOptions, registerModel } from './common';

const countItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, default: '' },
    locationId: { type: mongoose.Schema.Types.ObjectId, ref: 'WarehouseLocation', default: null },
    batchNumber: { type: String, default: '' },
    systemQty: { type: Number, required: true, default: 0 },
    physicalQty: { type: Number, required: true, default: 0, min: 0 },
    varianceQty: { type: Number, default: 0 },
    unitCost: { type: Number, default: 0 },
    remarks: { type: String, default: '' },
  },
  { _id: false }
);

const stockCountSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    countNumber: { type: String, required: true, trim: true, uppercase: true },
    countDate: { type: Date, default: Date.now },
    warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse', required: true },
    scope: { type: String, default: 'Full Warehouse' },
    items: [countItemSchema],
    status: { type: String, enum: ['Draft', 'Counting', 'Pending Approval', 'Reconciled', 'Rejected', 'Cancelled'], default: 'Draft' },
    notes: { type: String, default: '' },
    reconciledAt: { type: Date, default: null },
    idempotencyKey: { type: String, default: null },
    approvalHistory: [approvalEntrySchema],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  baseOptions
);

stockCountSchema.index({ companyId: 1, countNumber: 1 }, { unique: true });

export default registerModel('StockCount', stockCountSchema, 'stockCounts');
