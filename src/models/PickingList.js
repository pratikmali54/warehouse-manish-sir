import mongoose from 'mongoose';
import { companyIdField, baseOptions, registerModel } from './common';

const pickingItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productSku: { type: String, default: '' },
    productName: { type: String, default: '' },
    locationId: { type: mongoose.Schema.Types.ObjectId, ref: 'WarehouseLocation', default: null },
    locationCode: { type: String, default: '' },
    batchNumber: { type: String, default: '' },
    requiredQty: { type: Number, required: true, min: 0.001 },
    pickedQty: { type: Number, default: 0, min: 0 },
    shortPickQty: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ['Pending', 'Picked', 'Short Picked'], default: 'Pending' },
  },
  { _id: false }
);

const pickingListSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    pickingNumber: { type: String, required: true, trim: true, uppercase: true },
    salesOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'SalesOrder', default: null },
    salesOrderNumber: { type: String, default: '' },
    dispatchOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'DispatchOrder', default: null },
    warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse', required: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    items: [pickingItemSchema],
    status: { type: String, enum: ['Pending', 'In Progress', 'Picked', 'Short Picked', 'Cancelled'], default: 'Pending' },
    completedAt: { type: Date, default: null },
    notes: { type: String, default: '' },
  },
  baseOptions
);

pickingListSchema.index({ companyId: 1, pickingNumber: 1 }, { unique: true });

export default registerModel('PickingList', pickingListSchema, 'pickingLists');
