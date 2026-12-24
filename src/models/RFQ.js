import mongoose from 'mongoose';
import { companyIdField, baseOptions, registerModel } from './common';

const rfqItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productSku: { type: String, default: '' },
    productName: { type: String, default: '' },
    uomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Unit' },
    uomSymbol: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 0.001 },
    specifications: { type: String, default: '' },
  },
  { _id: false }
);

const rfqSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    rfqNumber: { type: String, required: true, trim: true, uppercase: true },
    date: { type: Date, default: Date.now },
    prId: { type: mongoose.Schema.Types.ObjectId, ref: 'PurchaseRequisition', default: null },
    warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse', required: true },
    vendorIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' }],
    closingDate: { type: Date },
    items: [rfqItemSchema],
    remarks: { type: String, default: '' },
    status: { type: String, enum: ['Draft', 'Sent', 'Quotation Received', 'Awarded', 'Closed', 'Cancelled'], default: 'Draft' },
    awardedVendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  baseOptions
);

rfqSchema.index({ companyId: 1, rfqNumber: 1 }, { unique: true });

export default registerModel('RFQ', rfqSchema, 'rfqs');
