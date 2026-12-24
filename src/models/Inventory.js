import mongoose from 'mongoose';
import { companyIdField, baseOptions, registerModel } from './common';

const inventorySchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse', required: true },
    locationId: { type: mongoose.Schema.Types.ObjectId, ref: 'WarehouseLocation', default: null },
    batchNumber: { type: String, default: '', trim: true, uppercase: true },
    serialNumber: { type: String, default: '', trim: true, uppercase: true },
    manufacturingDate: { type: Date, default: null },
    expiryDate: { type: Date, default: null },
    onHandQty: { type: Number, default: 0, min: 0 },
    reservedQty: { type: Number, default: 0, min: 0 },
    allocatedQty: { type: Number, default: 0, min: 0 },
    inTransitQty: { type: Number, default: 0, min: 0 },
    damagedQty: { type: Number, default: 0, min: 0 },
    quarantineQty: { type: Number, default: 0, min: 0 },
    expiredQty: { type: Number, default: 0, min: 0 },
    blockedQty: { type: Number, default: 0, min: 0 },
    availableQty: { type: Number, default: 0 },
    weightedAvgCost: { type: Number, default: 0, min: 0 },
    totalValue: { type: Number, default: 0 },
    lastMovementAt: { type: Date, default: Date.now },
  },
  baseOptions
);

inventorySchema.pre('save', function (next) {
  const blocked = (this.blockedQty || 0) + (this.quarantineQty || 0) + (this.damagedQty || 0) + (this.expiredQty || 0);
  this.availableQty = Math.max(
    0,
    (this.onHandQty || 0) - (this.reservedQty || 0) - (this.allocatedQty || 0) - blocked
  );
  this.totalValue = Number(((this.onHandQty || 0) * (this.weightedAvgCost || 0)).toFixed(2));
  next();
});

inventorySchema.index(
  { companyId: 1, productId: 1, warehouseId: 1, locationId: 1, batchNumber: 1, serialNumber: 1 },
  { unique: true }
);
inventorySchema.index({ companyId: 1, warehouseId: 1, productId: 1 });
inventorySchema.index({ expiryDate: 1 });

export default registerModel('Inventory', inventorySchema, 'inventory');
