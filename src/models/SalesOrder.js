import mongoose from 'mongoose';
import { SO_STATUSES } from '@/lib/constants';
import { companyIdField, addressSchema, approvalEntrySchema, baseOptions, registerModel } from './common';

const soItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productSku: { type: String, default: '' },
    productName: { type: String, default: '' },
    uomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Unit' },
    uomSymbol: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 0.001 },
    reservedQty: { type: Number, default: 0, min: 0 },
    dispatchedQty: { type: Number, default: 0, min: 0 },
    backorderQty: { type: Number, default: 0, min: 0 },
    remainingQty: { type: Number, default: 0, min: 0 },
    unitPrice: { type: Number, required: true, min: 0 },
    discountPercent: { type: Number, default: 0, min: 0, max: 100 },
    discountAmount: { type: Number, default: 0 },
    taxPercent: { type: Number, default: 0, min: 0, max: 100 },
    taxAmount: { type: Number, default: 0 },
    lineTotal: { type: Number, default: 0 },
  },
  { _id: false }
);

const salesOrderSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    soNumber: { type: String, required: true, trim: true, uppercase: true },
    revision: { type: Number, default: 1 },
    orderDate: { type: Date, default: Date.now },
    requiredDeliveryDate: { type: Date },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse', required: true },
    quotationId: { type: mongoose.Schema.Types.ObjectId, ref: 'SalesQuotation', default: null },
    deliveryAddress: { type: addressSchema, default: () => ({}) },
    allowBackorder: { type: Boolean, default: false },
    items: [soItemSchema],
    subtotal: { type: Number, default: 0 },
    discountTotal: { type: Number, default: 0 },
    taxTotal: { type: Number, default: 0 },
    grandTotal: { type: Number, default: 0 },
    salesInvoiceRef: { type: String, default: '' },
    notes: { type: String, default: '' },
    status: { type: String, enum: SO_STATUSES, default: 'Draft' },
    approvalHistory: [approvalEntrySchema],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  baseOptions
);

salesOrderSchema.index({ companyId: 1, soNumber: 1 }, { unique: true });
salesOrderSchema.index({ companyId: 1, customerId: 1, status: 1 });
salesOrderSchema.index({ companyId: 1, warehouseId: 1, orderDate: -1 });

export default registerModel('SalesOrder', salesOrderSchema, 'salesOrders');
