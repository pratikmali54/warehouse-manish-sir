import mongoose from 'mongoose';
import { companyIdField, baseOptions, registerModel } from './common';

const salesReturnItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, default: '' },
    receivedQty: { type: Number, required: true, min: 0.001 },
    acceptedQty: { type: Number, default: 0, min: 0 },
    damagedQty: { type: Number, default: 0, min: 0 },
    unitPrice: { type: Number, default: 0, min: 0 },
    lineTotal: { type: Number, default: 0 },
    batchNumber: { type: String, default: '' },
    locationId: { type: mongoose.Schema.Types.ObjectId, ref: 'WarehouseLocation', default: null },
    reason: { type: String, default: '' },
  },
  { _id: false }
);

const salesReturnSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    returnNumber: { type: String, required: true, trim: true, uppercase: true },
    returnDate: { type: Date, default: Date.now },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse', required: true },
    salesOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'SalesOrder', required: true },
    dispatchOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'DispatchOrder', default: null },
    reason: { type: String, default: '' },
    items: [salesReturnItemSchema],
    totalAmount: { type: Number, default: 0 },
    status: { type: String, enum: ['Draft', 'Posted', 'Cancelled'], default: 'Draft' },
    postedAt: { type: Date, default: null },
    idempotencyKey: { type: String, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  baseOptions
);

salesReturnSchema.index({ companyId: 1, returnNumber: 1 }, { unique: true });
salesReturnSchema.index({ idempotencyKey: 1 }, { sparse: true, unique: true });

export default registerModel('SalesReturn', salesReturnSchema, 'salesReturns');
