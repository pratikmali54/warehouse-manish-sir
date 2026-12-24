import mongoose from 'mongoose';
import { DISPATCH_STATUSES } from '@/lib/constants';
import { companyIdField, addressSchema, approvalEntrySchema, baseOptions, registerModel } from './common';

const dispatchItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productSku: { type: String, default: '' },
    productName: { type: String, default: '' },
    locationId: { type: mongoose.Schema.Types.ObjectId, ref: 'WarehouseLocation', default: null },
    batchNumber: { type: String, default: '' },
    serialNumbers: [{ type: String }],
    orderedQty: { type: Number, default: 0, min: 0 },
    dispatchQty: { type: Number, required: true, min: 0.001 },
    pickedQty: { type: Number, default: 0, min: 0 },
    packedQty: { type: Number, default: 0, min: 0 },
    deliveredQty: { type: Number, default: 0, min: 0 },
    unitPrice: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const dispatchOrderSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    dispatchNumber: { type: String, required: true, trim: true, uppercase: true },
    challanNumber: { type: String, default: '' },
    packingNumber: { type: String, default: '' },
    pickingNumber: { type: String, default: '' },
    salesOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'SalesOrder', required: true },
    salesOrderNumber: { type: String, default: '' },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse', required: true },
    dispatchDate: { type: Date, default: Date.now },
    deliveryAddress: { type: addressSchema, default: () => ({}) },
    items: [dispatchItemSchema],
    transporterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Transporter', default: null },
    transporterName: { type: String, default: '' },
    vehicleNumber: { type: String, default: '' },
    driverName: { type: String, default: '' },
    driverContact: { type: String, default: '' },
    trackingNumber: { type: String, default: '' },
    expectedDeliveryDate: { type: Date },
    actualDeliveryDate: { type: Date, default: null },
    proofOfDeliveryNote: { type: String, default: '' },
    status: { type: String, enum: DISPATCH_STATUSES, default: 'Requested' },
    shippedAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    shipIdempotencyKey: { type: String, default: null },
    remarks: { type: String, default: '' },
    approvalHistory: [approvalEntrySchema],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  baseOptions
);

dispatchOrderSchema.index({ companyId: 1, dispatchNumber: 1 }, { unique: true });
dispatchOrderSchema.index({ companyId: 1, salesOrderId: 1, status: 1 });
dispatchOrderSchema.index({ companyId: 1, status: 1, dispatchDate: -1 });
dispatchOrderSchema.index({ shipIdempotencyKey: 1 }, { sparse: true, unique: true });

export default registerModel('DispatchOrder', dispatchOrderSchema, 'dispatchOrders');
