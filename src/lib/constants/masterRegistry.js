import Category from '@/models/Category';
import Brand from '@/models/Brand';
import Unit from '@/models/Unit';
import UnitConversion from '@/models/UnitConversion';
import Tax from '@/models/Tax';
import PaymentTerm from '@/models/PaymentTerm';
import Transporter from '@/models/Transporter';
import DocumentSequence from '@/models/DocumentSequence';
import Product from '@/models/Product';
import Customer from '@/models/Customer';
import Warehouse from '@/models/Warehouse';
import WarehouseLocation from '@/models/WarehouseLocation';
import { productSchema, customerSchema, warehouseSchema, locationSchema } from '@/lib/validations';

export const MASTER_REGISTRY = {
  categories: {
    model: Category,
    permission: 'masters',
    searchFields: ['code', 'name', 'description'],
    populate: [{ path: 'parentId', select: 'code name' }],
  },
  brands: {
    model: Brand,
    permission: 'masters',
    searchFields: ['code', 'name', 'manufacturer'],
    populate: [],
  },
  units: {
    model: Unit,
    permission: 'masters',
    searchFields: ['code', 'name', 'symbol'],
    populate: [],
  },
  'unit-conversions': {
    model: UnitConversion,
    permission: 'masters',
    searchFields: ['description'],
    populate: [
      { path: 'fromUnitId', select: 'code name symbol' },
      { path: 'toUnitId', select: 'code name symbol' },
    ],
  },
  taxes: {
    model: Tax,
    permission: 'masters',
    searchFields: ['code', 'name'],
    populate: [],
  },
  'payment-terms': {
    model: PaymentTerm,
    permission: 'masters',
    searchFields: ['code', 'name'],
    populate: [],
  },
  transporters: {
    model: Transporter,
    permission: 'masters',
    searchFields: ['code', 'name', 'contactPerson', 'phone'],
    populate: [],
  },
  sequences: {
    model: DocumentSequence,
    permission: 'masters',
    searchFields: ['docType', 'prefix', 'financialYear'],
    populate: [],
  },
  products: {
    model: Product,
    permission: 'masters',
    searchFields: ['sku', 'name', 'barcode', 'hsnSacCode'],
    populate: [
      { path: 'categoryId', select: 'code name' },
      { path: 'subcategoryId', select: 'code name' },
      { path: 'brandId', select: 'code name' },
      { path: 'uomId', select: 'code name symbol' },
      { path: 'taxId', select: 'code name rate' },
    ],
    schema: productSchema,
  },
  customers: {
    model: Customer,
    permission: 'customers',
    searchFields: ['code', 'name', 'email', 'phone', 'gstin'],
    populate: [{ path: 'paymentTermId', select: 'code name dueDays' }],
    schema: customerSchema,
  },
  warehouses: {
    model: Warehouse,
    permission: 'warehouses',
    searchFields: ['code', 'name', 'managerName', 'address.city'],
    populate: [],
    schema: warehouseSchema,
  },
  locations: {
    model: WarehouseLocation,
    permission: 'warehouses',
    searchFields: ['code', 'name', 'zoneCode', 'rackCode', 'binCode'],
    populate: [
      { path: 'warehouseId', select: 'code name' },
      { path: 'parentId', select: 'code name type' },
    ],
    schema: locationSchema,
  },
};
