import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const COMPANY_ID = 'wms-default';
const isReset = process.argv.includes('--reset');

const MODULES = ['dashboard', 'masters', 'vendors', 'customers', 'warehouses', 'purchases', 'inventory', 'sales', 'dispatch', 'reports', 'notifications', 'audit', 'users', 'roles', 'settings'];
const ACTIONS = ['create', 'read', 'update', 'delete', 'approve', 'reject', 'export', 'cancel'];
const ALL_PERMS = MODULES.flatMap((m) => ACTIONS.map((a) => `${m}:${a}`));

const ROLE_DEFS = [
  { code: 'SUPER_ADMIN', name: 'Super Admin', description: 'Full unrestricted access across all modules and warehouses.', permissions: ALL_PERMS, isSystem: true, allWarehouses: true },
  { code: 'ADMIN', name: 'Administrator', description: 'Administrative access across operations and users.', permissions: ALL_PERMS.filter((p) => p !== 'roles:delete'), isSystem: true, allWarehouses: true },
  { code: 'PURCHASE_MANAGER', name: 'Purchase Manager', description: 'Procurement lifecycle, vendors, PR/PO approvals.', permissions: ['dashboard:read','masters:read','vendors:create','vendors:read','vendors:update','vendors:export','warehouses:read','purchases:create','purchases:read','purchases:update','purchases:approve','purchases:reject','purchases:cancel','purchases:export','inventory:read','reports:read','reports:export','notifications:read','notifications:update'], isSystem: true, allWarehouses: true },
  { code: 'PURCHASE_EXECUTIVE', name: 'Purchase Executive', description: 'Creates PRs, RFQs, quotes, and draft POs.', permissions: ['dashboard:read','masters:read','vendors:read','warehouses:read','purchases:create','purchases:read','purchases:update','inventory:read','notifications:read'], isSystem: true, allWarehouses: false },
  { code: 'WAREHOUSE_MANAGER', name: 'Warehouse Manager', description: 'Zones, bins, GRN posting, transfers, putaway, counts.', permissions: ['dashboard:read','masters:read','vendors:read','customers:read','warehouses:create','warehouses:read','warehouses:update','warehouses:approve','warehouses:reject','purchases:read','purchases:create','purchases:update','purchases:approve','inventory:create','inventory:read','inventory:update','inventory:approve','sales:read','dispatch:create','dispatch:read','dispatch:update','dispatch:approve','reports:read','reports:export','notifications:read','notifications:update'], isSystem: true, allWarehouses: true },
  { code: 'INVENTORY_MANAGER', name: 'Inventory Manager', description: 'Stock ledger, adjustments, valuation, reconciliations.', permissions: ['dashboard:read','masters:read','warehouses:read','purchases:read','inventory:create','inventory:read','inventory:update','inventory:approve','inventory:reject','inventory:export','reports:read','reports:export','notifications:read'], isSystem: true, allWarehouses: true },
  { code: 'STOREKEEPER', name: 'Storekeeper', description: 'Receiving, putaway, picking, and physical stock counts.', permissions: ['dashboard:read','masters:read','warehouses:read','purchases:read','purchases:create','inventory:read','inventory:update','dispatch:read','notifications:read'], isSystem: true, allWarehouses: false },
  { code: 'SALES_MANAGER', name: 'Sales Manager', description: 'Customers, enquiries, quotes, SO approvals, returns.', permissions: ['dashboard:read','masters:read','customers:create','customers:read','customers:update','warehouses:read','inventory:read','sales:create','sales:read','sales:update','sales:approve','sales:reject','sales:cancel','sales:export','dispatch:create','dispatch:read','dispatch:update','dispatch:approve','reports:read','reports:export','notifications:read','notifications:update'], isSystem: true, allWarehouses: true },
  { code: 'SALES_EXECUTIVE', name: 'Sales Executive', description: 'Creates enquiries, quotes, and draft sales orders.', permissions: ['dashboard:read','masters:read','customers:read','warehouses:read','inventory:read','sales:create','sales:read','sales:update','dispatch:read','notifications:read'], isSystem: true, allWarehouses: false },
  { code: 'DISPATCH_MANAGER', name: 'Dispatch Manager', description: 'Dispatch requests, picking, packing, shipments, POD.', permissions: ['dashboard:read','masters:read','customers:read','warehouses:read','inventory:read','sales:read','dispatch:create','dispatch:read','dispatch:update','dispatch:approve','dispatch:reject','dispatch:cancel','dispatch:export','reports:read','reports:export','notifications:read'], isSystem: true, allWarehouses: true },
  { code: 'ACCOUNTS_MANAGER', name: 'Accounts Manager', description: 'Purchase invoices, ledgers, financial reports.', permissions: ['dashboard:read','masters:read','vendors:read','customers:read','purchases:read','sales:read','inventory:read','reports:read','reports:export','audit:read','notifications:read'], isSystem: true, allWarehouses: true },
  { code: 'VIEWER', name: 'Viewer / Auditor', description: 'Read-only access and audit logs.', permissions: ['dashboard:read','masters:read','vendors:read','customers:read','warehouses:read','purchases:read','inventory:read','sales:read','dispatch:read','reports:read','reports:export','audit:read','audit:export','notifications:read'], isSystem: true, allWarehouses: true },
];

async function run() {
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB_NAME || 'wms_db';
  if (!uri) {
    throw new Error('MONGODB_URI is not configured in .env.local');
  }

  console.log(`Connecting to MongoDB (${dbName})...`);
  await mongoose.connect(uri, { dbName });
  const db = mongoose.connection.db;

  if (isReset) {
    console.log('--reset flag detected: clearing existing collections...');
    const cols = await db.listCollections().toArray();
    for (const c of cols) {
      await db.collection(c.name).deleteMany({});
    }
  }

  const upsertMany = async (colName, docs, keyFn) => {
    const col = db.collection(colName);
    const out = [];
    for (const d of docs) {
      const filter = keyFn(d);
      const res = await col.findOneAndUpdate(
        filter,
        { $setOnInsert: { ...d, companyId: COMPANY_ID, createdAt: new Date(), updatedAt: new Date() } },
        { upsert: true, returnDocument: 'after' }
      );
      out.push(res);
    }
    return out;
  };

  // 1. Roles
  const roles = await upsertMany('roles', ROLE_DEFS.map((r) => ({ ...r, status: 'Active' })), (r) => ({ companyId: COMPANY_ID, code: r.code }));
  const roleByCode = Object.fromEntries(roles.map((r) => [r.code, r]));

  // 2. Warehouses
  const warehouses = await upsertMany('warehouses', [
    { code: 'WH-MUM-01', name: 'Mumbai Central Hub', type: 'Main', managerName: 'Vikram Deshmukh', phone: '+91-22-40101000', email: 'mumbai@wms.com', address: { line1: 'Plot 14, MIDC Bhiwandi', city: 'Mumbai', state: 'Maharashtra', country: 'India', postalCode: '421302' }, totalCapacitySqFt: 85000, isDefault: true, allowNegativeStock: false, status: 'Active' },
    { code: 'WH-DEL-01', name: 'Delhi NCR Fulfillment', type: 'Distribution', managerName: 'Ananya Sharma', phone: '+91-11-40202000', email: 'delhi@wms.com', address: { line1: 'Sector 82, IMT Manesar', city: 'Gurugram', state: 'Haryana', country: 'India', postalCode: '122052' }, totalCapacitySqFt: 62000, isDefault: false, allowNegativeStock: false, status: 'Active' },
    { code: 'WH-BLR-01', name: 'Bengaluru Regional Depot', type: 'Regional', managerName: 'Karthik Nair', phone: '+91-80-40303000', email: 'blr@wms.com', address: { line1: 'Hosur Road Industrial Area', city: 'Bengaluru', state: 'Karnataka', country: 'India', postalCode: '560100' }, totalCapacitySqFt: 48000, isDefault: false, allowNegativeStock: false, status: 'Active' },
  ], (w) => ({ companyId: COMPANY_ID, code: w.code }));

  // 3. Users (password: Admin@123)
  const passwordHash = await bcrypt.hash('Admin@123', 10);
  const users = await upsertMany('users', [
    { employeeCode: 'EMP-001', name: 'Manish Kumar', email: 'admin@wms.com', department: 'Executive', passwordHash, roleId: roleByCode.SUPER_ADMIN._id, roleCode: 'SUPER_ADMIN', tokenVersion: 1, allWarehouses: true, assignedWarehouses: [], status: 'Active', avatarInitials: 'MK' },
    { employeeCode: 'EMP-002', name: 'Priya Menon', email: 'purchase@wms.com', department: 'Procurement', passwordHash, roleId: roleByCode.PURCHASE_MANAGER._id, roleCode: 'PURCHASE_MANAGER', tokenVersion: 1, allWarehouses: true, assignedWarehouses: [], status: 'Active', avatarInitials: 'PM' },
    { employeeCode: 'EMP-003', name: 'Vikram Deshmukh', email: 'warehouse@wms.com', department: 'Warehouse Ops', passwordHash, roleId: roleByCode.WAREHOUSE_MANAGER._id, roleCode: 'WAREHOUSE_MANAGER', tokenVersion: 1, allWarehouses: true, assignedWarehouses: [warehouses[0]._id], status: 'Active', avatarInitials: 'VD' },
    { employeeCode: 'EMP-004', name: 'Rohan Joshi', email: 'sales@wms.com', department: 'Sales & Dispatch', passwordHash, roleId: roleByCode.SALES_MANAGER._id, roleCode: 'SALES_MANAGER', tokenVersion: 1, allWarehouses: true, assignedWarehouses: [], status: 'Active', avatarInitials: 'RJ' },
    { employeeCode: 'EMP-005', name: 'Neha Verma', email: 'auditor@wms.com', department: 'Compliance', passwordHash, roleId: roleByCode.VIEWER._id, roleCode: 'VIEWER', tokenVersion: 1, allWarehouses: true, assignedWarehouses: [], status: 'Active', avatarInitials: 'NV' },
  ], (u) => ({ companyId: COMPANY_ID, email: u.email }));

  // 4. Locations (Zone -> Rack -> Bin)
  const locs = await upsertMany('warehouseLocations', [
    { warehouseId: warehouses[0]._id, code: 'A1-01-001', name: 'Zone A1 Rack 01 Bin 001', type: 'Bin', zoneCode: 'A1', rackCode: 'A1-01', binCode: '001', storageCondition: 'Ambient', maxCapacityUnits: 1000, status: 'Active' },
    { warehouseId: warehouses[0]._id, code: 'A1-01-002', name: 'Zone A1 Rack 01 Bin 002', type: 'Bin', zoneCode: 'A1', rackCode: 'A1-01', binCode: '002', storageCondition: 'Ambient', maxCapacityUnits: 1000, status: 'Active' },
    { warehouseId: warehouses[0]._id, code: 'B1-STG', name: 'Inbound Staging Area', type: 'Staging', zoneCode: 'B1', rackCode: 'STG', binCode: '001', storageCondition: 'Any', maxCapacityUnits: 2500, status: 'Active' },
    { warehouseId: warehouses[1]._id, code: 'D1-01-001', name: 'Delhi Rack 01 Bin 001', type: 'Bin', zoneCode: 'D1', rackCode: 'D1-01', binCode: '001', storageCondition: 'Ambient', maxCapacityUnits: 1200, status: 'Active' },
    { warehouseId: warehouses[2]._id, code: 'K1-01-001', name: 'Bengaluru Rack 01 Bin 001', type: 'Bin', zoneCode: 'K1', rackCode: 'K1-01', binCode: '001', storageCondition: 'Cool', maxCapacityUnits: 800, status: 'Active' },
  ], (l) => ({ companyId: COMPANY_ID, warehouseId: l.warehouseId, code: l.code }));

  // 5. Masters
  const categories = await upsertMany('categories', [
    { code: 'PKG', name: 'Packaging Materials', description: 'Corrugated boxes, stretch film, tapes', status: 'Active' },
    { code: 'ELEC', name: 'Industrial Electronics', description: 'Scanners, sensors, relays, PLC modules', status: 'Active' },
    { code: 'MHE', name: 'Material Handling', description: 'Pallets, trolleys, lifting straps', status: 'Active' },
    { code: 'SAFE', name: 'Safety Equipment', description: 'Helmets, gloves, reflective vests', status: 'Active' },
  ], (c) => ({ companyId: COMPANY_ID, code: c.code }));

  const brands = await upsertMany('brands', [
    { code: 'ASMT', name: 'WMS Pro', manufacturer: 'WMS Industrial Corp', status: 'Active' },
    { code: 'HNW', name: 'Honeywell', manufacturer: 'Honeywell Automation', status: 'Active' },
    { code: '3M', name: '3M Industrial', manufacturer: '3M India Ltd', status: 'Active' },
    { code: 'SCH', name: 'Schneider Electric', manufacturer: 'Schneider', status: 'Active' },
  ], (b) => ({ companyId: COMPANY_ID, code: b.code }));

  const units = await upsertMany('units', [
    { code: 'PCS', name: 'Pieces', symbol: 'pcs', category: 'Count', decimalPlaces: 0, status: 'Active' },
    { code: 'BOX', name: 'Boxes', symbol: 'box', category: 'Count', decimalPlaces: 0, status: 'Active' },
    { code: 'CTN', name: 'Cartons', symbol: 'ctn', category: 'Count', decimalPlaces: 0, status: 'Active' },
    { code: 'KG', name: 'Kilograms', symbol: 'kg', category: 'Weight', decimalPlaces: 2, status: 'Active' },
    { code: 'ROLL', name: 'Rolls', symbol: 'roll', category: 'Count', decimalPlaces: 0, status: 'Active' },
  ], (u) => ({ companyId: COMPANY_ID, code: u.code }));

  await upsertMany('unitConversions', [
    { fromUnitId: units[2]._id, toUnitId: units[0]._id, factor: 12, description: '1 Carton = 12 Pieces', status: 'Active' },
    { fromUnitId: units[1]._id, toUnitId: units[0]._id, factor: 6, description: '1 Box = 6 Pieces', status: 'Active' },
  ], (c) => ({ companyId: COMPANY_ID, fromUnitId: c.fromUnitId, toUnitId: c.toUnitId }));

  const taxes = await upsertMany('taxes', [
    { code: 'GST18', name: 'GST 18%', rate: 18, cgstRate: 9, sgstRate: 9, igstRate: 18, status: 'Active' },
    { code: 'GST12', name: 'GST 12%', rate: 12, cgstRate: 6, sgstRate: 6, igstRate: 12, status: 'Active' },
    { code: 'GST5', name: 'GST 5%', rate: 5, cgstRate: 2.5, sgstRate: 2.5, igstRate: 5, status: 'Active' },
  ], (t) => ({ companyId: COMPANY_ID, code: t.code }));

  const payTerms = await upsertMany('paymentTerms', [
    { code: 'NET15', name: 'Net 15 Days', dueDays: 15, status: 'Active' },
    { code: 'NET30', name: 'Net 30 Days', dueDays: 30, status: 'Active' },
    { code: 'NET45', name: 'Net 45 Days', dueDays: 45, status: 'Active' },
  ], (p) => ({ companyId: COMPANY_ID, code: p.code }));

  const transporters = await upsertMany('transporters', [
    { code: 'TRN-BLU', name: 'BlueDart Freight', contactPerson: 'Suresh Iyer', phone: '+91-9820011223', serviceAreas: 'Pan India', status: 'Active' },
    { code: 'TRN-DLV', name: 'Delhivery Cargo', contactPerson: 'Amit Rao', phone: '+91-9820044556', serviceAreas: 'West, North, South', status: 'Active' },
    { code: 'TRN-VRL', name: 'VRL Logistics', contactPerson: 'Deepak Patil', phone: '+91-9820077889', serviceAreas: 'Pan India Surface', status: 'Active' },
  ], (t) => ({ companyId: COMPANY_ID, code: t.code }));

  // 6. Products
  const products = await upsertMany('products', [
    { sku: 'PKG-WRAP-500', name: 'Industrial Stretch Film 500mm', categoryId: categories[0]._id, brandId: brands[0]._id, uomId: units[4]._id, taxId: taxes[0]._id, hsnSacCode: '3920', minStock: 40, reorderLevel: 80, maxStock: 800, purchasePrice: 420, sellingPrice: 560, batchTracking: true, valuationMethod: 'WEIGHTED_AVG', storageCondition: 'Ambient', status: 'Active' },
    { sku: 'PKG-BOX-L', name: 'Corrugated Shipping Box Large', categoryId: categories[0]._id, brandId: brands[0]._id, uomId: units[0]._id, taxId: taxes[1]._id, hsnSacCode: '4819', minStock: 200, reorderLevel: 350, maxStock: 4000, purchasePrice: 55, sellingPrice: 82, valuationMethod: 'WEIGHTED_AVG', storageCondition: 'Ambient', status: 'Active' },
    { sku: 'PKG-TAPE-3M', name: '3M Heavy Duty Packing Tape', categoryId: categories[0]._id, brandId: brands[2]._id, uomId: units[4]._id, taxId: taxes[0]._id, hsnSacCode: '3919', minStock: 60, reorderLevel: 120, maxStock: 1000, purchasePrice: 85, sellingPrice: 125, valuationMethod: 'WEIGHTED_AVG', storageCondition: 'Ambient', status: 'Active' },
    { sku: 'ELC-SCN-2D', name: 'Honeywell 2D Barcode Scanner', categoryId: categories[1]._id, brandId: brands[1]._id, uomId: units[0]._id, taxId: taxes[0]._id, hsnSacCode: '8471', minStock: 5, reorderLevel: 12, maxStock: 100, purchasePrice: 6800, sellingPrice: 9200, serialTracking: true, valuationMethod: 'WEIGHTED_AVG', storageCondition: 'Cool', status: 'Active' },
    { sku: 'ELC-RLY-24V', name: 'Schneider 24V Control Relay', categoryId: categories[1]._id, brandId: brands[3]._id, uomId: units[0]._id, taxId: taxes[0]._id, hsnSacCode: '8536', minStock: 30, reorderLevel: 60, maxStock: 500, purchasePrice: 520, sellingPrice: 760, batchTracking: true, valuationMethod: 'WEIGHTED_AVG', storageCondition: 'Ambient', status: 'Active' },
    { sku: 'MHE-PLT-EUR', name: 'Euro Wooden Pallet 1200x800', categoryId: categories[2]._id, brandId: brands[0]._id, uomId: units[0]._id, taxId: taxes[1]._id, hsnSacCode: '4415', minStock: 30, reorderLevel: 60, maxStock: 600, purchasePrice: 950, sellingPrice: 1350, valuationMethod: 'WEIGHTED_AVG', storageCondition: 'Ambient', status: 'Active' },
    { sku: 'MHE-STR-5T', name: 'Webbing Lifting Sling 5 Ton', categoryId: categories[2]._id, brandId: brands[0]._id, uomId: units[0]._id, taxId: taxes[0]._id, hsnSacCode: '5609', minStock: 15, reorderLevel: 30, maxStock: 250, purchasePrice: 1180, sellingPrice: 1690, batchTracking: true, valuationMethod: 'WEIGHTED_AVG', storageCondition: 'Ambient', status: 'Active' },
    { sku: 'SAF-HLM-WHT', name: 'Industrial Safety Helmet White', categoryId: categories[3]._id, brandId: brands[2]._id, uomId: units[0]._id, taxId: taxes[1]._id, hsnSacCode: '6506', minStock: 50, reorderLevel: 100, maxStock: 800, purchasePrice: 240, sellingPrice: 360, expiryTracking: true, valuationMethod: 'WEIGHTED_AVG', storageCondition: 'Ambient', status: 'Active' },
    { sku: 'SAF-GLV-NIT', name: 'Nitrile Grip Gloves (Box of 100)', categoryId: categories[3]._id, brandId: brands[2]._id, uomId: units[1]._id, taxId: taxes[1]._id, hsnSacCode: '4015', minStock: 25, reorderLevel: 50, maxStock: 400, purchasePrice: 480, sellingPrice: 690, batchTracking: true, expiryTracking: true, valuationMethod: 'WEIGHTED_AVG', storageCondition: 'Ambient', status: 'Active' },
    { sku: 'SAF-VST-REF', name: 'High-Vis Reflective Vest', categoryId: categories[3]._id, brandId: brands[0]._id, uomId: units[0]._id, taxId: taxes[2]._id, hsnSacCode: '6211', minStock: 40, reorderLevel: 80, maxStock: 600, purchasePrice: 160, sellingPrice: 250, valuationMethod: 'WEIGHTED_AVG', storageCondition: 'Ambient', status: 'Active' },
  ], (p) => ({ companyId: COMPANY_ID, sku: p.sku }));

  // 7. Vendors & Customers
  const vendors = await upsertMany('vendors', [
    { code: 'VEND-001', name: 'Apex Packaging Pvt Ltd', contactPerson: 'Rajeev Malhotra', email: 'sales@apexpackaging.in', phone: '+91-9811001100', gstin: '27AAECA1234F1Z5', paymentTermId: payTerms[1]._id, creditLimit: 1500000, rating: 5, status: 'Active' },
    { code: 'VEND-002', name: 'Metro Industrial Automation', contactPerson: 'Sneha Kulkarni', email: 'orders@metroauto.in', phone: '+91-9822002200', gstin: '27AABCM5678K1Z2', paymentTermId: payTerms[1]._id, creditLimit: 2500000, rating: 4, status: 'Active' },
    { code: 'VEND-003', name: 'Bharat Safety Gear LLP', contactPerson: 'Harshvardhan Rao', email: 'supply@bharatsafety.in', phone: '+91-9833003300', gstin: '29AABCB9012M1Z8', paymentTermId: payTerms[0]._id, creditLimit: 800000, rating: 4, status: 'Active' },
    { code: 'VEND-004', name: 'Prime Pallets & Timber', contactPerson: 'Karan Bedi', email: 'info@primepallets.in', phone: '+91-9844004400', gstin: '06AABCP3456N1Z1', paymentTermId: payTerms[2]._id, creditLimit: 1200000, rating: 4, status: 'Active' },
  ], (v) => ({ companyId: COMPANY_ID, code: v.code }));

  const customers = await upsertMany('customers', [
    { code: 'CUST-001', name: 'Reliance Retail Logistics', contactPerson: 'Siddharth Shah', email: 'procurement@rrl.in', phone: '+91-9700011122', gstin: '27AAACR1234A1Z9', paymentTermId: payTerms[1]._id, creditLimit: 5000000, status: 'Active' },
    { code: 'CUST-002', name: 'Tata Supply Chain Solutions', contactPerson: 'Meera Iyer', email: 'orders@tatasupply.in', phone: '+91-9700022233', gstin: '27AAACT5678B1Z3', paymentTermId: payTerms[1]._id, creditLimit: 4000000, status: 'Active' },
    { code: 'CUST-003', name: 'Mahindra Logistics Hub', contactPerson: 'Arjun Verma', email: 'ops@mahindrahub.in', phone: '+91-9700033344', gstin: '27AAACM9012C1Z7', paymentTermId: payTerms[2]._id, creditLimit: 3500000, status: 'Active' },
    { code: 'CUST-004', name: 'Flipkart Fulfillment India', contactPerson: 'Divya Nair', email: 'inbound@fkf.in', phone: '+91-9700044455', gstin: '29AAACF3456D1Z4', paymentTermId: payTerms[0]._id, creditLimit: 6000000, status: 'Active' },
  ], (c) => ({ companyId: COMPANY_ID, code: c.code }));

  // 8. Opening Inventory & Ledger Entries
  const invCount = await db.collection('inventory').countDocuments({ companyId: COMPANY_ID });
  if (invCount === 0) {
    const stockSeed = [
      { p: 0, w: 0, l: 0, qty: 240, res: 20 },
      { p: 1, w: 0, l: 0, qty: 1200, res: 100 },
      { p: 2, w: 0, l: 1, qty: 95, res: 0 }, // Low stock alert (< 120)
      { p: 3, w: 0, l: 1, qty: 28, res: 4 },
      { p: 4, w: 1, l: 3, qty: 180, res: 0 },
      { p: 5, w: 0, l: 2, qty: 140, res: 15 },
      { p: 6, w: 1, l: 3, qty: 45, res: 0 },
      { p: 7, w: 2, l: 4, qty: 65, res: 0 }, // Low stock alert (< 100)
      { p: 8, w: 0, l: 0, qty: 160, res: 10 },
      { p: 9, w: 2, l: 4, qty: 220, res: 0 },
    ];

    for (let i = 0; i < stockSeed.length; i++) {
      const s = stockSeed[i];
      const prod = products[s.p];
      const wh = warehouses[s.w];
      const loc = locs[s.l];
      const availableQty = s.qty - s.res;
      const totalValue = Number((s.qty * prod.purchasePrice).toFixed(2));
      await db.collection('inventory').insertOne({
        companyId: COMPANY_ID,
        productId: prod._id,
        warehouseId: wh._id,
        locationId: loc._id,
        batchNumber: prod.batchTracking ? `BATCH-260${i + 1}` : '',
        serialNumber: '',
        expiryDate: prod.expiryTracking ? new Date(Date.now() + 20 * 24 * 60 * 60 * 1000) : null,
        onHandQty: s.qty,
        reservedQty: s.res,
        allocatedQty: 0,
        inTransitQty: 0,
        damagedQty: i === 1 ? 8 : 0,
        quarantineQty: 0,
        expiredQty: 0,
        blockedQty: 0,
        availableQty,
        weightedAvgCost: prod.purchasePrice,
        totalValue,
        lastMovementAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      await db.collection('stockLedger').insertOne({
        companyId: COMPANY_ID,
        transactionNumber: `LED-${String(i + 1).padStart(6, '0')}`,
        transactionDate: new Date(Date.now() - (15 - i) * 24 * 60 * 60 * 1000),
        productId: prod._id,
        warehouseId: wh._id,
        destinationLocationId: loc._id,
        batchNumber: prod.batchTracking ? `BATCH-260${i + 1}` : '',
        qtyIn: s.qty,
        qtyOut: 0,
        balanceAfter: s.qty,
        unitCost: prod.purchasePrice,
        totalValue,
        transactionType: 'OPENING_STOCK',
        referenceDocType: 'SeedOpening',
        referenceDocNumber: `OPN-00000${i + 1}`,
        remarks: 'Initial opening stock balance',
        createdBy: users[0]._id,
        createdByName: users[0].name,
        isImmutable: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }

    // Seed sample PO, GRN, SO, Dispatch, Stock Transfer
    const po1 = await db.collection('purchaseOrders').insertOne({
      companyId: COMPANY_ID,
      poNumber: 'PO-000001',
      revision: 1,
      poDate: new Date(Date.now() - 10 * 86400000),
      vendorId: vendors[0]._id,
      warehouseId: warehouses[0]._id,
      items: [{ productId: products[0]._id, productSku: products[0].sku, productName: products[0].name, uomId: units[4]._id, uomSymbol: 'roll', quantity: 100, receivedQty: 60, rejectedQty: 0, pendingQty: 40, unitPrice: 420, discountPercent: 0, discountAmount: 0, taxPercent: 18, taxAmount: 7560, lineTotal: 49560 }],
      subtotal: 42000,
      discountTotal: 0,
      taxTotal: 7560,
      freightCharges: 1500,
      otherCharges: 0,
      grandTotal: 51060,
      status: 'Partially Received',
      approvalHistory: [{ action: 'APPROVE', status: 'Approved', by: users[0]._id, byName: users[0].name, at: new Date() }],
      createdBy: users[1]._id,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await db.collection('goodsReceiptNotes').insertOne({
      companyId: COMPANY_ID,
      grnNumber: 'GRN-000001',
      grnDate: new Date(Date.now() - 6 * 86400000),
      poId: po1.insertedId,
      poNumber: 'PO-000001',
      vendorId: vendors[0]._id,
      warehouseId: warehouses[0]._id,
      vendorInvoiceNumber: 'APX-2026-884',
      receivedBy: users[2]._id,
      receivedByName: users[2].name,
      items: [{ productId: products[0]._id, productSku: products[0].sku, productName: products[0].name, orderedQty: 100, previouslyReceivedQty: 0, receivedQty: 62, acceptedQty: 60, damagedQty: 2, rejectedQty: 0, unitPrice: 420, lineValue: 25200 }],
      totalAcceptedQty: 60,
      totalDamagedQty: 2,
      totalRejectedQty: 0,
      totalValue: 25200,
      status: 'Posted',
      postedAt: new Date(Date.now() - 6 * 86400000),
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const so1 = await db.collection('salesOrders').insertOne({
      companyId: COMPANY_ID,
      soNumber: 'SO-000001',
      revision: 1,
      orderDate: new Date(Date.now() - 4 * 86400000),
      customerId: customers[0]._id,
      warehouseId: warehouses[0]._id,
      items: [{ productId: products[1]._id, productSku: products[1].sku, productName: products[1].name, quantity: 200, reservedQty: 100, dispatchedQty: 100, backorderQty: 0, remainingQty: 100, unitPrice: 82, discountPercent: 0, discountAmount: 0, taxPercent: 12, taxAmount: 1968, lineTotal: 18368 }],
      subtotal: 16400,
      discountTotal: 0,
      taxTotal: 1968,
      grandTotal: 18368,
      status: 'Partially Dispatched',
      approvalHistory: [{ action: 'APPROVE_RESERVE', status: 'Reserved', by: users[3]._id, byName: users[3].name, at: new Date() }],
      createdBy: users[3]._id,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await db.collection('dispatchOrders').insertOne({
      companyId: COMPANY_ID,
      dispatchNumber: 'DO-000001',
      challanNumber: 'DC-000001',
      salesOrderId: so1.insertedId,
      salesOrderNumber: 'SO-000001',
      customerId: customers[0]._id,
      warehouseId: warehouses[0]._id,
      dispatchDate: new Date(Date.now() - 2 * 86400000),
      transporterId: transporters[0]._id,
      transporterName: transporters[0].name,
      vehicleNumber: 'MH-04-JK-9081',
      driverName: 'Ramesh Yadav',
      items: [{ productId: products[1]._id, productSku: products[1].sku, productName: products[1].name, orderedQty: 200, dispatchQty: 100, pickedQty: 100, packedQty: 100, deliveredQty: 0, unitPrice: 82 }],
      status: 'In Transit',
      approvalHistory: [{ action: 'SHIP', status: 'Dispatched', by: users[2]._id, byName: users[2].name, at: new Date() }],
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await db.collection('stockTransfers').insertMany([
      {
        companyId: COMPANY_ID,
        transferNumber: 'ST-000001',
        date: new Date(Date.now() - 1 * 86400000),
        sourceWarehouseId: warehouses[0]._id,
        destinationWarehouseId: warehouses[1]._id,
        vehicleNumber: 'MH-12-TR-4455',
        items: [{ productId: products[0]._id, productSku: products[0].sku, productName: products[0].name, requestedQty: 30, shippedQty: 30, receivedQty: 0, damagedQty: 0, shortageQty: 0, unitCost: 420 }],
        status: 'In Transit',
        approvalHistory: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        companyId: COMPANY_ID,
        transferNumber: 'ST-000002',
        date: new Date(),
        sourceWarehouseId: warehouses[1]._id,
        destinationWarehouseId: warehouses[2]._id,
        vehicleNumber: 'HR-26-AB-7744',
        items: [{ productId: products[4]._id, productSku: products[4].sku, productName: products[4].name, requestedQty: 25, shippedQty: 0, receivedQty: 0, damagedQty: 0, shortageQty: 0, unitCost: 520 }],
        status: 'Approved',
        approvalHistory: [{ action: 'APPROVE', status: 'Approved', by: users[2]._id, byName: users[2].name, at: new Date() }],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    // Additional rich sample data across all modules for testing
    const pr1 = await db.collection('purchaseRequisitions').insertOne({
      companyId: COMPANY_ID,
      prNumber: 'PR-000001',
      date: new Date(Date.now() - 12 * 86400000),
      department: 'Warehouse Ops',
      requestedBy: users[2]._id,
      requestedByName: users[2].name,
      warehouseId: warehouses[0]._id,
      requiredDate: new Date(Date.now() + 7 * 86400000),
      priority: 'High',
      purpose: 'Replenish low-stock packing tape and helmets',
      items: [{ productId: products[2]._id, productSku: products[2].sku, productName: products[2].name, uomId: units[4]._id, uomSymbol: 'roll', quantity: 100, estimatedPrice: 85, remarks: 'Urgent reorder' }],
      totalEstimatedAmount: 8500,
      status: 'Pending Approval',
      approvalHistory: [{ action: 'SUBMIT', status: 'Pending Approval', by: users[2]._id, byName: users[2].name, at: new Date() }],
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const rfq1 = await db.collection('rfqs').insertOne({
      companyId: COMPANY_ID,
      rfqNumber: 'RFQ-000001',
      date: new Date(Date.now() - 9 * 86400000),
      prId: pr1.insertedId,
      warehouseId: warehouses[0]._id,
      vendorIds: [vendors[0]._id, vendors[2]._id],
      items: [{ productId: products[2]._id, productSku: products[2].sku, productName: products[2].name, uomId: units[4]._id, quantity: 100 }],
      remarks: 'Quote best price with 5-day delivery',
      status: 'Quotation Received',
      createdBy: users[1]._id,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await db.collection('vendorQuotations').insertMany([
      {
        companyId: COMPANY_ID,
        quotationNumber: 'VQ-000001',
        rfqId: rfq1.insertedId,
        vendorId: vendors[0]._id,
        deliveryLeadTimeDays: 4,
        items: [{ productId: products[2]._id, productName: products[2].name, quotedQty: 100, unitPrice: 82, discountPercent: 0, taxPercent: 18, lineTotal: 9676 }],
        subtotal: 8200,
        taxAmount: 1476,
        grandTotal: 9676,
        status: 'Shortlisted',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        companyId: COMPANY_ID,
        quotationNumber: 'VQ-000002',
        rfqId: rfq1.insertedId,
        vendorId: vendors[2]._id,
        deliveryLeadTimeDays: 7,
        items: [{ productId: products[2]._id, productName: products[2].name, quotedQty: 100, unitPrice: 86, discountPercent: 0, taxPercent: 18, lineTotal: 10148 }],
        subtotal: 8600,
        taxAmount: 1548,
        grandTotal: 10148,
        status: 'Received',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    const po2 = await db.collection('purchaseOrders').insertOne({
      companyId: COMPANY_ID,
      poNumber: 'PO-000002',
      revision: 1,
      poDate: new Date(Date.now() - 5 * 86400000),
      vendorId: vendors[1]._id,
      warehouseId: warehouses[1]._id,
      items: [{ productId: products[3]._id, productSku: products[3].sku, productName: products[3].name, uomId: units[0]._id, uomSymbol: 'pcs', quantity: 10, receivedQty: 0, rejectedQty: 0, pendingQty: 10, unitPrice: 6800, discountPercent: 0, discountAmount: 0, taxPercent: 18, taxAmount: 12240, lineTotal: 80240 }],
      subtotal: 68000,
      discountTotal: 0,
      taxTotal: 12240,
      freightCharges: 800,
      otherCharges: 0,
      grandTotal: 81040,
      status: 'Released',
      releasedAt: new Date(Date.now() - 4 * 86400000),
      approvalHistory: [{ action: 'RELEASE', status: 'Released', by: users[0]._id, byName: users[0].name, at: new Date() }],
      createdBy: users[1]._id,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await db.collection('purchaseInvoices').insertOne({
      companyId: COMPANY_ID,
      invoiceNumber: 'PINV-000001',
      vendorInvoiceRef: 'APX-2026-884',
      vendorId: vendors[0]._id,
      poId: po1.insertedId,
      invoiceDate: new Date(Date.now() - 5 * 86400000),
      dueDate: new Date(Date.now() + 25 * 86400000),
      subtotal: 25200,
      taxTotal: 4536,
      totalAmount: 29736,
      paidAmount: 15000,
      paymentStatus: 'Partial',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await db.collection('putawayTasks').insertOne({
      companyId: COMPANY_ID,
      taskNumber: 'PUT-000001',
      grnNumber: 'GRN-000001',
      warehouseId: warehouses[0]._id,
      productId: products[0]._id,
      productName: products[0].name,
      quantity: 60,
      destinationLocationId: locs[0]._id,
      status: 'Pending',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await db.collection('salesEnquiries').insertOne({
      companyId: COMPANY_ID,
      enquiryNumber: 'SE-000001',
      date: new Date(Date.now() - 3 * 86400000),
      customerId: customers[1]._id,
      items: [{ productId: products[5]._id, productName: products[5].name, quantity: 40, expectedPrice: 1350 }],
      notes: 'Requires wooden pallets for Q1 warehouse launch',
      status: 'Open',
      createdBy: users[3]._id,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await db.collection('salesQuotations').insertOne({
      companyId: COMPANY_ID,
      quotationNumber: 'SQ-000001',
      date: new Date(Date.now() - 2 * 86400000),
      customerId: customers[2]._id,
      warehouseId: warehouses[0]._id,
      items: [{ productId: products[3]._id, productName: products[3].name, quantity: 5, unitPrice: 9200, discountPercent: 5, taxPercent: 18, lineTotal: 51566 }],
      subtotal: 46000,
      taxTotal: 7866,
      grandTotal: 51566,
      status: 'Sent',
      createdBy: users[3]._id,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const so2 = await db.collection('salesOrders').insertOne({
      companyId: COMPANY_ID,
      soNumber: 'SO-000002',
      revision: 1,
      orderDate: new Date(Date.now() - 1 * 86400000),
      customerId: customers[3]._id,
      warehouseId: warehouses[1]._id,
      items: [{ productId: products[4]._id, productSku: products[4].sku, productName: products[4].name, quantity: 30, reservedQty: 30, dispatchedQty: 0, backorderQty: 0, remainingQty: 30, unitPrice: 760, discountPercent: 0, discountAmount: 0, taxPercent: 18, taxAmount: 4104, lineTotal: 26904 }],
      subtotal: 22800,
      discountTotal: 0,
      taxTotal: 4104,
      grandTotal: 26904,
      status: 'Reserved',
      approvalHistory: [{ action: 'APPROVE_RESERVE', status: 'Reserved', by: users[3]._id, byName: users[3].name, at: new Date() }],
      createdBy: users[3]._id,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await db.collection('dispatchOrders').insertOne({
      companyId: COMPANY_ID,
      dispatchNumber: 'DO-000002',
      salesOrderId: so2.insertedId,
      salesOrderNumber: 'SO-000002',
      customerId: customers[3]._id,
      warehouseId: warehouses[1]._id,
      dispatchDate: new Date(),
      transporterId: transporters[1]._id,
      transporterName: transporters[1].name,
      vehicleNumber: 'DL-01-GC-5521',
      driverName: 'Sandeep Singh',
      items: [{ productId: products[4]._id, productSku: products[4].sku, productName: products[4].name, orderedQty: 30, dispatchQty: 30, pickedQty: 0, packedQty: 0, deliveredQty: 0, unitPrice: 760 }],
      status: 'Requested',
      approvalHistory: [{ action: 'REQUEST', status: 'Requested', by: users[3]._id, byName: users[3].name, at: new Date() }],
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await db.collection('stockAdjustments').insertOne({
      companyId: COMPANY_ID,
      adjustmentNumber: 'SA-000001',
      date: new Date(Date.now() - 3 * 86400000),
      warehouseId: warehouses[0]._id,
      type: 'Damage Write-Off',
      reason: 'Forklift handling damage in Bay 3',
      items: [{ productId: products[1]._id, productName: products[1].name, direction: 'DAMAGE', quantity: 8, unitCost: 55, reason: 'Crushed boxes' }],
      status: 'Posted',
      postedAt: new Date(Date.now() - 3 * 86400000),
      createdBy: users[2]._id,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await db.collection('stockCounts').insertOne({
      companyId: COMPANY_ID,
      countNumber: 'SC-000001',
      countDate: new Date(),
      warehouseId: warehouses[0]._id,
      scope: 'Zone A1 Cycle Count',
      items: [
        { productId: products[0]._id, productName: products[0].name, systemQty: 240, physicalQty: 238, varianceQty: -2, unitCost: 420 },
        { productId: products[2]._id, productName: products[2].name, systemQty: 95, physicalQty: 95, varianceQty: 0, unitCost: 85 },
      ],
      status: 'Counting',
      notes: 'Monthly cycle verification',
      createdBy: users[2]._id,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await db.collection('vendorProducts').insertMany([
      { companyId: COMPANY_ID, vendorId: vendors[0]._id, productId: products[0]._id, vendorSku: 'APX-SF500', purchasePrice: 420, moq: 20, leadTimeDays: 4, isPreferred: true, status: 'Active', createdAt: new Date(), updatedAt: new Date() },
      { companyId: COMPANY_ID, vendorId: vendors[1]._id, productId: products[3]._id, vendorSku: 'MTR-HNW2D', purchasePrice: 6800, moq: 2, leadTimeDays: 7, isPreferred: true, status: 'Active', createdAt: new Date(), updatedAt: new Date() },
      { companyId: COMPANY_ID, vendorId: vendors[2]._id, productId: products[7]._id, vendorSku: 'BSG-HLM-W', purchasePrice: 240, moq: 25, leadTimeDays: 5, isPreferred: true, status: 'Active', createdAt: new Date(), updatedAt: new Date() },
    ]);

    await db.collection('auditLogs').insertMany([
      { companyId: COMPANY_ID, userId: users[0]._id, userName: users[0].name, userEmail: users[0].email, action: 'SEED_DATABASE', module: 'system', referenceDoc: 'INIT', description: 'Initialized WMS master data, inventory, and sample transactions', status: 'SUCCESS', createdAt: new Date(), updatedAt: new Date() },
      { companyId: COMPANY_ID, userId: users[0]._id, userName: users[0].name, userEmail: users[0].email, action: 'PO_RELEASE', module: 'purchases', referenceDoc: 'PO-000002', description: `Released PO-000002 (${po2.insertedId}) to vendor`, status: 'SUCCESS', createdAt: new Date(), updatedAt: new Date() },
      { companyId: COMPANY_ID, userId: users[2]._id, userName: users[2].name, userEmail: users[2].email, action: 'POST_GRN', module: 'purchases', referenceDoc: 'GRN-000001', description: 'Posted GRN-000001 against PO-000001 (60 accepted, 2 damaged)', status: 'SUCCESS', createdAt: new Date(), updatedAt: new Date() },
    ]);

    await db.collection('notifications').insertMany([
      { companyId: COMPANY_ID, targetRoles: ['SUPER_ADMIN', 'ADMIN', 'INVENTORY_MANAGER'], category: 'ALERT', severity: 'warning', title: 'Low Stock Alert: PKG-TAPE-3M', message: '3M Heavy Duty Packing Tape available stock (95) is below reorder level (120).', link: '/inventory', referenceDoc: 'PKG-TAPE-3M', isRead: false, readBy: [], createdAt: new Date(), updatedAt: new Date() },
      { companyId: COMPANY_ID, targetRoles: ['SUPER_ADMIN', 'ADMIN', 'WAREHOUSE_MANAGER'], category: 'WAREHOUSE', severity: 'info', title: 'Transfer In Transit: ST-000001', message: '30 rolls of PKG-WRAP-500 are en route to Delhi NCR Fulfillment.', link: '/warehouses/transfers', referenceDoc: 'ST-000001', isRead: false, readBy: [], createdAt: new Date(), updatedAt: new Date() },
      { companyId: COMPANY_ID, targetRoles: ['SUPER_ADMIN', 'ADMIN', 'PURCHASE_MANAGER'], category: 'PURCHASE', severity: 'success', title: 'GRN Posted: GRN-000001', message: '60 accepted rolls received against PO-000001 (2 damaged tracked separately).', link: '/purchases/grn', referenceDoc: 'GRN-000001', isRead: false, readBy: [], createdAt: new Date(), updatedAt: new Date() },
      { companyId: COMPANY_ID, targetRoles: ['SUPER_ADMIN', 'ADMIN', 'PURCHASE_MANAGER'], category: 'APPROVAL', severity: 'warning', title: 'PR Awaiting Approval: PR-000001', message: 'High-priority requisition for 100 rolls of packing tape needs review.', link: '/purchases/requisitions', referenceDoc: 'PR-000001', isRead: false, readBy: [], createdAt: new Date(), updatedAt: new Date() },
    ]);

    // Advance document sequences past seeded docs
    const seqSeeds = [
      { docType: 'PR', prefix: 'PR', nextNumber: 2 },
      { docType: 'RFQ', prefix: 'RFQ', nextNumber: 2 },
      { docType: 'VQ', prefix: 'VQ', nextNumber: 3 },
      { docType: 'PO', prefix: 'PO', nextNumber: 3 },
      { docType: 'GRN', prefix: 'GRN', nextNumber: 2 },
      { docType: 'PI', prefix: 'PINV', nextNumber: 2 },
      { docType: 'SE', prefix: 'SE', nextNumber: 2 },
      { docType: 'SQ', prefix: 'SQ', nextNumber: 2 },
      { docType: 'SO', prefix: 'SO', nextNumber: 3 },
      { docType: 'DO', prefix: 'DO', nextNumber: 3 },
      { docType: 'DC', prefix: 'DC', nextNumber: 2 },
      { docType: 'ST', prefix: 'ST', nextNumber: 3 },
      { docType: 'SA', prefix: 'SA', nextNumber: 2 },
      { docType: 'SC', prefix: 'SC', nextNumber: 2 },
      { docType: 'PUT', prefix: 'PUT', nextNumber: 2 },
      { docType: 'LED', prefix: 'LED', nextNumber: 11 },
    ];
    for (const s of seqSeeds) {
      await db.collection('documentSequences').updateOne(
        { companyId: COMPANY_ID, docType: s.docType, financialYear: '2026-27' },
        { $set: { prefix: s.prefix, nextNumber: s.nextNumber, padding: 6, includeFinancialYear: false, separator: '-', status: 'Active' } },
        { upsert: true }
      );
    }
  }

  console.log('Seed complete! Demo login credentials (Password: Admin@123):');
  console.log('  Super Admin:      admin@wms.com');
  console.log('  Purchase Manager: purchase@wms.com');
  console.log('  Warehouse Mgr:    warehouse@wms.com');
  console.log('  Sales Manager:    sales@wms.com');
  console.log('  Viewer / Auditor: auditor@wms.com');
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
