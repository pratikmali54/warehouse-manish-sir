import mongoose from 'mongoose';
import { companyIdField, baseOptions, registerModel } from './common';

const salesQuotationItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 0.001 },
    unitPrice: { type: Number, required: true, min: 0 },
    discountPercent: { type: Number, default: 0, min: 0, max: 100 },
    taxPercent: { type: Number, default: 0, min: 0, max: 100 },
    lineTotal: { type: Number, default: 0 },
  },
  { _id: false }
);

const salesQuotationSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    quotationNumber: { type: String, required: true, trim: true, uppercase: true },
    date: { type: Date, default: Date.now },
    validUntil: { type: Date },
    enquiryId: { type: mongoose.Schema.Types.ObjectId, ref: 'SalesEnquiry', default: null },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse', required: true },
    items: [salesQuotationItemSchema],
    subtotal: { type: Number, default: 0 },
    taxTotal: { type: Number, default: 0 },
    grandTotal: { type: Number, default: 0 },
    notes: { type: String, default: '' },
    status: { type: String, enum: ['Draft', 'Sent', 'Accepted', 'Rejected', 'Converted', 'Expired'], default: 'Draft' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  baseOptions
);

salesQuotationSchema.index({ companyId: 1, quotationNumber: 1 }, { unique: true });

export default registerModel('SalesQuotation', salesQuotationSchema, 'salesQuotations');
