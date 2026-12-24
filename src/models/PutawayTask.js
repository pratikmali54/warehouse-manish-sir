import mongoose from 'mongoose';
import { companyIdField, baseOptions, registerModel } from './common';

const putawayTaskSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    taskNumber: { type: String, required: true, trim: true, uppercase: true },
    grnId: { type: mongoose.Schema.Types.ObjectId, ref: 'GoodsReceiptNote', default: null },
    grnNumber: { type: String, default: '' },
    warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse', required: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, default: '' },
    batchNumber: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 0.001 },
    sourceLocationId: { type: mongoose.Schema.Types.ObjectId, ref: 'WarehouseLocation', default: null },
    destinationLocationId: { type: mongoose.Schema.Types.ObjectId, ref: 'WarehouseLocation', default: null },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    status: { type: String, enum: ['Pending', 'In Progress', 'Completed', 'Cancelled'], default: 'Pending' },
    completedAt: { type: Date, default: null },
    notes: { type: String, default: '' },
  },
  baseOptions
);

putawayTaskSchema.index({ companyId: 1, taskNumber: 1 }, { unique: true });
putawayTaskSchema.index({ warehouseId: 1, status: 1 });

export default registerModel('PutawayTask', putawayTaskSchema, 'putawayTasks');
