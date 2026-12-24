import mongoose from 'mongoose';
import { ST_STATUSES } from '@/lib/constants';
import { companyIdField, approvalEntrySchema, baseOptions, registerModel } from './common';

const stItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productSku: { type: String, default: '' },
    productName: { type: String, default: '' },
    sourceLocationId: { type: mongoose.Schema.Types.ObjectId, ref: 'WarehouseLocation', default: null },
    destinationLocationId: { type: mongoose.Schema.Types.ObjectId, ref: 'WarehouseLocation', default: null },
    batchNumber: { type: String, default: '' },
    requestedQty: { type: Number, required: true, min: 0.001 },
    pickedQty: { type: Number, default: 0, min: 0 },
    shippedQty: { type: Number, default: 0, min: 0 },
    receivedQty: { type: Number, default: 0, min: 0 },
    damagedQty: { type: Number, default: 0, min: 0 },
    shortageQty: { type: Number, default: 0, min: 0 },
    unitCost: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const stockTransferSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    transferNumber: { type: String, required: true, trim: true, uppercase: true },
    date: { type: Date, default: Date.now },
    sourceWarehouseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse', required: true },
    destinationWarehouseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse', required: true },
    expectedDeliveryDate: { type: Date },
    transporterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Transporter', default: null },
    vehicleNumber: { type: String, default: '' },
    driverName: { type: String, default: '' },
    notes: { type: String, default: '' },
    items: [stItemSchema],
    status: { type: String, enum: ST_STATUSES, default: 'Draft' },
    shippedAt: { type: Date, default: null },
    receivedAt: { type: Date, default: null },
    shipIdempotencyKey: { type: String, default: null },
    receiveIdempotencyKey: { type: String, default: null },
    approvalHistory: [approvalEntrySchema],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  baseOptions
);

stockTransferSchema.index({ companyId: 1, transferNumber: 1 }, { unique: true });
stockTransferSchema.index({ companyId: 1, status: 1, date: -1 });
stockTransferSchema.index({ shipIdempotencyKey: 1 }, { sparse: true, unique: true });
stockTransferSchema.index({ receiveIdempotencyKey: 1 }, { sparse: true, unique: true });

export default registerModel('StockTransfer', stockTransferSchema, 'stockTransfers');
