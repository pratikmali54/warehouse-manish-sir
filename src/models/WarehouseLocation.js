import mongoose from 'mongoose';
import { LOCATION_TYPES } from '@/lib/constants';
import { companyIdField, baseOptions, registerModel } from './common';

const warehouseLocationSchema = new mongoose.Schema(
  {
    companyId: companyIdField,
    warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse', required: true },
    code: { type: String, required: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: LOCATION_TYPES, required: true },
    parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'WarehouseLocation', default: null },
    zoneCode: { type: String, default: '', uppercase: true },
    rackCode: { type: String, default: '', uppercase: true },
    binCode: { type: String, default: '', uppercase: true },
    storageCondition: { type: String, enum: ['Ambient', 'Cool', 'Cold', 'Hazardous', 'Fragile', 'Any'], default: 'Any' },
    maxCapacityUnits: { type: Number, default: 0, min: 0 },
    currentOccupancyUnits: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ['Active', 'Blocked', 'Inactive'], default: 'Active' },
  },
  baseOptions
);

warehouseLocationSchema.index({ companyId: 1, warehouseId: 1, code: 1 }, { unique: true });
warehouseLocationSchema.index({ warehouseId: 1, type: 1, parentId: 1 });

export default registerModel('WarehouseLocation', warehouseLocationSchema, 'warehouseLocations');
