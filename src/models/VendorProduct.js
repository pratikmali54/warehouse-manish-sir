import mongoose from 'mongoose';
import { companyIdField, baseOptions, registerModel } from './common';

const vendorProductSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    vendorSku: { type: String, default: '' },
    purchasePrice: { type: Number, required: true, min: 0 },
    moq: { type: Number, default: 1, min: 1 },
    leadTimeDays: { type: Number, default: 7, min: 0 },
    lastPurchaseDate: { type: Date, default: null },
    priceValidFrom: { type: Date, default: null },
    priceValidTo: { type: Date, default: null },
    isPreferred: { type: Boolean, default: false },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  },
  baseOptions
);

vendorProductSchema.index({ companyId: 1, vendorId: 1, productId: 1 }, { unique: true });

export default registerModel('VendorProduct', vendorProductSchema, 'vendorProducts');
