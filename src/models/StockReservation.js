import mongoose from 'mongoose';
import { companyIdField, baseOptions, registerModel } from './common';

const stockReservationSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse', required: true },
    locationId: { type: mongoose.Schema.Types.ObjectId, ref: 'WarehouseLocation', default: null },
    batchNumber: { type: String, default: '' },
    referenceDocType: { type: String, required: true },
    referenceDocId: { type: String, required: true },
    referenceDocNumber: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 0.001 },
    releasedQty: { type: Number, default: 0, min: 0 },
    consumedQty: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ['Active', 'Partially Consumed', 'Consumed', 'Released', 'Expired'], default: 'Active' },
    expiresAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  baseOptions
);

stockReservationSchema.index({ referenceDocType: 1, referenceDocId: 1, status: 1 });
stockReservationSchema.index({ productId: 1, warehouseId: 1, status: 1 });

export default registerModel('StockReservation', stockReservationSchema, 'stockReservations');
