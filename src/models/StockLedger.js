import mongoose from 'mongoose';
import { LEDGER_TXN_TYPES } from '@/lib/constants';
import { companyIdField, baseOptions, registerModel } from './common';

const stockLedgerSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    transactionNumber: { type: String, required: true, trim: true, uppercase: true },
    transactionDate: { type: Date, default: Date.now },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse', required: true },
    sourceLocationId: { type: mongoose.Schema.Types.ObjectId, ref: 'WarehouseLocation', default: null },
    destinationLocationId: { type: mongoose.Schema.Types.ObjectId, ref: 'WarehouseLocation', default: null },
    batchNumber: { type: String, default: '' },
    serialNumber: { type: String, default: '' },
    qtyIn: { type: Number, default: 0, min: 0 },
    qtyOut: { type: Number, default: 0, min: 0 },
    balanceAfter: { type: Number, required: true },
    unitCost: { type: Number, default: 0, min: 0 },
    totalValue: { type: Number, default: 0 },
    transactionType: { type: String, enum: LEDGER_TXN_TYPES, required: true },
    referenceDocType: { type: String, required: true },
    referenceDocId: { type: String, default: '' },
    referenceDocNumber: { type: String, default: '' },
    remarks: { type: String, default: '' },
    idempotencyKey: { type: String, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    createdByName: { type: String, default: 'System' },
    isImmutable: { type: Boolean, default: true },
  },
  baseOptions
);

// Prevent updates or deletes to immutable posted ledger entries
stockLedgerSchema.pre('findOneAndUpdate', function () {
  throw new Error('Posted stock ledger entries are immutable and cannot be modified. Use a reversal/adjustment.');
});
stockLedgerSchema.pre('updateOne', function () {
  throw new Error('Posted stock ledger entries are immutable and cannot be modified.');
});
stockLedgerSchema.pre('deleteOne', function () {
  throw new Error('Posted stock ledger entries cannot be deleted.');
});

stockLedgerSchema.index({ companyId: 1, transactionDate: -1 });
stockLedgerSchema.index({ companyId: 1, productId: 1, warehouseId: 1, createdAt: -1 });
stockLedgerSchema.index({ referenceDocType: 1, referenceDocId: 1 });
stockLedgerSchema.index({ idempotencyKey: 1 }, { sparse: true, unique: true });

export default registerModel('StockLedger', stockLedgerSchema, 'stockLedger');
