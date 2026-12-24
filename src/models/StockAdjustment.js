import mongoose from 'mongoose';
import { companyIdField, approvalEntrySchema, baseOptions, registerModel } from './common';

const adjustmentItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, default: '' },
    locationId: { type: mongoose.Schema.Types.ObjectId, ref: 'WarehouseLocation', default: null },
    batchNumber: { type: String, default: '' },
    direction: { type: String, enum: ['IN', 'OUT', 'DAMAGE', 'EXPIRED'], required: true },
    quantity: { type: Number, required: true, min: 0.001 },
    unitCost: { type: Number, default: 0, min: 0 },
    reason: { type: String, default: '' },
  },
  { _id: false }
);

const stockAdjustmentSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    adjustmentNumber: { type: String, required: true, trim: true, uppercase: true },
    date: { type: Date, default: Date.now },
    warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse', required: true },
    type: { type: String, enum: ['Opening Stock', 'Manual Adjustment', 'Damage Write-Off', 'Expiry Write-Off', 'Reconciliation'], default: 'Manual Adjustment' },
    reason: { type: String, default: '' },
    items: [adjustmentItemSchema],
    status: { type: String, enum: ['Draft', 'Pending Approval', 'Approved', 'Posted', 'Rejected', 'Cancelled'], default: 'Draft' },
    postedAt: { type: Date, default: null },
    idempotencyKey: { type: String, default: null },
    approvalHistory: [approvalEntrySchema],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  baseOptions
);

stockAdjustmentSchema.index({ companyId: 1, adjustmentNumber: 1 }, { unique: true });
stockAdjustmentSchema.index({ idempotencyKey: 1 }, { sparse: true, unique: true });

export default registerModel('StockAdjustment', stockAdjustmentSchema, 'stockAdjustments');
