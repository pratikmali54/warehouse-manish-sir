import mongoose from 'mongoose';
import { companyIdField, baseOptions, registerModel } from './common';

const purchaseReturnItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, default: '' },
    returnQty: { type: Number, required: true, min: 0.001 },
    unitPrice: { type: Number, default: 0, min: 0 },
    lineTotal: { type: Number, default: 0 },
    batchNumber: { type: String, default: '' },
    locationId: { type: mongoose.Schema.Types.ObjectId, ref: 'WarehouseLocation', default: null },
    reason: { type: String, default: '' },
  },
  { _id: false }
);

const purchaseReturnSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    returnNumber: { type: String, required: true, trim: true, uppercase: true },
    returnDate: { type: Date, default: Date.now },
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
    warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse', required: true },
    grnId: { type: mongoose.Schema.Types.ObjectId, ref: 'GoodsReceiptNote', required: true },
    purchaseInvoiceId: { type: mongoose.Schema.Types.ObjectId, ref: 'PurchaseInvoice', default: null },
    reason: { type: String, default: '' },
    items: [purchaseReturnItemSchema],
    totalAmount: { type: Number, default: 0 },
    status: { type: String, enum: ['Draft', 'Posted', 'Cancelled'], default: 'Draft' },
    postedAt: { type: Date, default: null },
    idempotencyKey: { type: String, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  baseOptions
);

purchaseReturnSchema.index({ companyId: 1, returnNumber: 1 }, { unique: true });
purchaseReturnSchema.index({ idempotencyKey: 1 }, { sparse: true, unique: true });

export default registerModel('PurchaseReturn', purchaseReturnSchema, 'purchaseReturns');
