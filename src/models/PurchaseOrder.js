import mongoose from 'mongoose';
import { PO_STATUSES } from '@/lib/constants';
import { companyIdField, addressSchema, approvalEntrySchema, baseOptions, registerModel } from './common';

const poItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productSku: { type: String, default: '' },
    productName: { type: String, default: '' },
    uomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Unit', required: true },
    uomSymbol: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 0.001 },
    receivedQty: { type: Number, default: 0, min: 0 },
    rejectedQty: { type: Number, default: 0, min: 0 },
    pendingQty: { type: Number, default: 0, min: 0 },
    unitPrice: { type: Number, required: true, min: 0 },
    discountPercent: { type: Number, default: 0, min: 0, max: 100 },
    discountAmount: { type: Number, default: 0 },
    taxPercent: { type: Number, default: 0, min: 0, max: 100 },
    taxAmount: { type: Number, default: 0 },
    lineTotal: { type: Number, default: 0 },
  },
  { _id: false }
);

const poSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    poNumber: { type: String, required: true, trim: true, uppercase: true },
    revision: { type: Number, default: 1 },
    poDate: { type: Date, default: Date.now },
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
    warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse', required: true },
    prId: { type: mongoose.Schema.Types.ObjectId, ref: 'PurchaseRequisition', default: null },
    rfqId: { type: mongoose.Schema.Types.ObjectId, ref: 'RFQ', default: null },
    quotationId: { type: mongoose.Schema.Types.ObjectId, ref: 'VendorQuotation', default: null },
    billingAddress: { type: addressSchema, default: () => ({}) },
    deliveryAddress: { type: addressSchema, default: () => ({}) },
    expectedDeliveryDate: { type: Date },
    paymentTermId: { type: mongoose.Schema.Types.ObjectId, ref: 'PaymentTerm', default: null },
    paymentTermName: { type: String, default: '' },
    items: [poItemSchema],
    subtotal: { type: Number, default: 0 },
    discountTotal: { type: Number, default: 0 },
    taxTotal: { type: Number, default: 0 },
    freightCharges: { type: Number, default: 0, min: 0 },
    otherCharges: { type: Number, default: 0, min: 0 },
    grandTotal: { type: Number, default: 0 },
    notes: { type: String, default: '' },
    status: { type: String, enum: PO_STATUSES, default: 'Draft' },
    releasedAt: { type: Date, default: null },
    approvalHistory: [approvalEntrySchema],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  baseOptions
);

poSchema.index({ companyId: 1, poNumber: 1 }, { unique: true });
poSchema.index({ companyId: 1, vendorId: 1, status: 1 });
poSchema.index({ companyId: 1, warehouseId: 1, poDate: -1 });

export default registerModel('PurchaseOrder', poSchema, 'purchaseOrders');
