import mongoose from 'mongoose';
import { companyIdField, baseOptions, registerModel } from './common';

const purchaseInvoiceSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    invoiceNumber: { type: String, required: true, trim: true, uppercase: true },
    vendorInvoiceRef: { type: String, default: '', trim: true },
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
    poId: { type: mongoose.Schema.Types.ObjectId, ref: 'PurchaseOrder', default: null },
    grnId: { type: mongoose.Schema.Types.ObjectId, ref: 'GoodsReceiptNote', default: null },
    invoiceDate: { type: Date, default: Date.now },
    dueDate: { type: Date },
    subtotal: { type: Number, default: 0, min: 0 },
    cgstAmount: { type: Number, default: 0, min: 0 },
    sgstAmount: { type: Number, default: 0, min: 0 },
    igstAmount: { type: Number, default: 0, min: 0 },
    taxTotal: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    paidAmount: { type: Number, default: 0, min: 0 },
    paymentStatus: { type: String, enum: ['Unpaid', 'Partial', 'Paid', 'Overdue'], default: 'Unpaid' },
    notes: { type: String, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  baseOptions
);

purchaseInvoiceSchema.index({ companyId: 1, invoiceNumber: 1 }, { unique: true });
purchaseInvoiceSchema.index({ companyId: 1, vendorId: 1, paymentStatus: 1 });

export default registerModel('PurchaseInvoice', purchaseInvoiceSchema, 'purchaseInvoices');
