import mongoose from 'mongoose';
import { companyIdField, baseOptions, registerModel } from './common';

const vqItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, default: '' },
    quotedQty: { type: Number, required: true, min: 0.001 },
    unitPrice: { type: Number, required: true, min: 0 },
    discountPercent: { type: Number, default: 0, min: 0, max: 100 },
    taxPercent: { type: Number, default: 0, min: 0, max: 100 },
    lineTotal: { type: Number, default: 0 },
  },
  { _id: false }
);

const vendorQuotationSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    quotationNumber: { type: String, required: true, trim: true, uppercase: true },
    rfqId: { type: mongoose.Schema.Types.ObjectId, ref: 'RFQ', required: true },
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
    date: { type: Date, default: Date.now },
    validUntil: { type: Date },
    deliveryLeadTimeDays: { type: Number, default: 7, min: 0 },
    paymentTerms: { type: String, default: '' },
    additionalCharges: { type: Number, default: 0, min: 0 },
    items: [vqItemSchema],
    subtotal: { type: Number, default: 0 },
    taxAmount: { type: Number, default: 0 },
    grandTotal: { type: Number, default: 0 },
    status: { type: String, enum: ['Received', 'Shortlisted', 'Awarded', 'Rejected'], default: 'Received' },
    notes: { type: String, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  baseOptions
);

vendorQuotationSchema.index({ companyId: 1, quotationNumber: 1 }, { unique: true });
vendorQuotationSchema.index({ rfqId: 1, vendorId: 1 });

export default registerModel('VendorQuotation', vendorQuotationSchema, 'vendorQuotations');
