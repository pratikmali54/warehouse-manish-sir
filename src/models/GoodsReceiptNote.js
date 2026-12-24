import mongoose from 'mongoose';
import { GRN_STATUSES } from '@/lib/constants';
import { companyIdField, baseOptions, registerModel } from './common';

const grnItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productSku: { type: String, default: '' },
    productName: { type: String, default: '' },
    uomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Unit' },
    uomSymbol: { type: String, default: '' },
    orderedQty: { type: Number, default: 0, min: 0 },
    previouslyReceivedQty: { type: Number, default: 0, min: 0 },
    receivedQty: { type: Number, required: true, min: 0 },
    acceptedQty: { type: Number, required: true, min: 0 },
    damagedQty: { type: Number, default: 0, min: 0 },
    rejectedQty: { type: Number, default: 0, min: 0 },
    unitPrice: { type: Number, default: 0, min: 0 },
    lineValue: { type: Number, default: 0 },
    locationId: { type: mongoose.Schema.Types.ObjectId, ref: 'WarehouseLocation', default: null },
    batchNumber: { type: String, default: '' },
    serialNumbers: [{ type: String }],
    manufacturingDate: { type: Date, default: null },
    expiryDate: { type: Date, default: null },
    remarks: { type: String, default: '' },
  },
  { _id: false }
);

const grnSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    grnNumber: { type: String, required: true, trim: true, uppercase: true },
    grnDate: { type: Date, default: Date.now },
    poId: { type: mongoose.Schema.Types.ObjectId, ref: 'PurchaseOrder', required: true },
    poNumber: { type: String, default: '' },
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
    warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse', required: true },
    vendorInvoiceNumber: { type: String, default: '' },
    vendorChallanNumber: { type: String, default: '' },
    vehicleNumber: { type: String, default: '' },
    receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    receivedByName: { type: String, default: '' },
    items: [grnItemSchema],
    totalAcceptedQty: { type: Number, default: 0 },
    totalDamagedQty: { type: Number, default: 0 },
    totalRejectedQty: { type: Number, default: 0 },
    totalValue: { type: Number, default: 0 },
    status: { type: String, enum: GRN_STATUSES, default: 'Draft' },
    postedAt: { type: Date, default: null },
    postedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    idempotencyKey: { type: String, default: null },
    notes: { type: String, default: '' },
  },
  baseOptions
);

grnSchema.index({ companyId: 1, grnNumber: 1 }, { unique: true });
grnSchema.index({ companyId: 1, poId: 1, status: 1 });
grnSchema.index({ idempotencyKey: 1 }, { sparse: true, unique: true });

export default registerModel('GoodsReceiptNote', grnSchema, 'goodsReceiptNotes');
