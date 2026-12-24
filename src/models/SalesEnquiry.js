import mongoose from 'mongoose';
import { companyIdField, baseOptions, registerModel } from './common';

const salesEnquiryItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 0.001 },
    expectedPrice: { type: Number, default: 0, min: 0 },
    remarks: { type: String, default: '' },
  },
  { _id: false }
);

const salesEnquirySchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    enquiryNumber: { type: String, required: true, trim: true, uppercase: true },
    date: { type: Date, default: Date.now },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    expectedDeliveryDate: { type: Date },
    items: [salesEnquiryItemSchema],
    notes: { type: String, default: '' },
    status: { type: String, enum: ['Open', 'Quoted', 'Converted', 'Closed', 'Cancelled'], default: 'Open' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  baseOptions
);

salesEnquirySchema.index({ companyId: 1, enquiryNumber: 1 }, { unique: true });

export default registerModel('SalesEnquiry', salesEnquirySchema, 'salesEnquiries');
