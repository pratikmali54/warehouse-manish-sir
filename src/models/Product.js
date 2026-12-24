import mongoose from 'mongoose';
import { companyIdField, baseOptions, registerModel } from './common';

const productSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    sku: { type: String, required: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    subcategoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
    brandId: { type: mongoose.Schema.Types.ObjectId, ref: 'Brand', default: null },
    uomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Unit', required: true },
    secondaryUomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Unit', default: null },
    hsnSacCode: { type: String, trim: true, default: '' },
    barcode: { type: String, trim: true, default: '' },
    taxId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tax', default: null },
    minStock: { type: Number, default: 0, min: 0 },
    reorderLevel: { type: Number, default: 10, min: 0 },
    maxStock: { type: Number, default: 1000, min: 0 },
    purchasePrice: { type: Number, default: 0, min: 0 },
    sellingPrice: { type: Number, default: 0, min: 0 },
    imageUrl: { type: String, default: '' },
    batchTracking: { type: Boolean, default: false },
    serialTracking: { type: Boolean, default: false },
    expiryTracking: { type: Boolean, default: false },
    valuationMethod: { type: String, enum: ['WEIGHTED_AVG', 'FIFO'], default: 'WEIGHTED_AVG' },
    storageCondition: { type: String, enum: ['Ambient', 'Cool', 'Cold', 'Hazardous', 'Fragile'], default: 'Ambient' },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  baseOptions
);

productSchema.index({ companyId: 1, sku: 1 }, { unique: true });
productSchema.index({ companyId: 1, name: 'text', sku: 'text', barcode: 'text' });
productSchema.index({ companyId: 1, categoryId: 1, status: 1 });

export default registerModel('Product', productSchema, 'products');
