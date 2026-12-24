import { ALL_PERMISSIONS, SYSTEM_ROLE_CODES } from '@/lib/constants';

export const DEFAULT_ROLE_DEFINITIONS = [
  {
    code: SYSTEM_ROLE_CODES.SUPER_ADMIN,
    name: 'Super Admin',
    description: 'Full unrestricted access across all warehouses, modules, roles, and system settings.',
    permissions: ALL_PERMISSIONS,
    isSystem: true,
    allWarehouses: true,
  },
  {
    code: SYSTEM_ROLE_CODES.ADMIN,
    name: 'Administrator',
    description: 'Administrative access across operations, users, and reporting.',
    permissions: ALL_PERMISSIONS.filter((p) => !p.startsWith('roles:delete')),
    isSystem: true,
    allWarehouses: true,
  },
  {
    code: SYSTEM_ROLE_CODES.PURCHASE_MANAGER,
    name: 'Purchase Manager',
    description: 'Manages procurement lifecycle, vendor onboarding, PR/PO approvals, and purchase reports.',
    permissions: [
      'dashboard:read',
      'masters:read',
      'vendors:create', 'vendors:read', 'vendors:update', 'vendors:export',
      'warehouses:read',
      'purchases:create', 'purchases:read', 'purchases:update', 'purchases:approve', 'purchases:reject', 'purchases:cancel', 'purchases:export',
      'inventory:read',
      'reports:read', 'reports:export',
      'notifications:read', 'notifications:update',
    ],
    isSystem: true,
    allWarehouses: true,
  },
  {
    code: SYSTEM_ROLE_CODES.PURCHASE_EXECUTIVE,
    name: 'Purchase Executive',
    description: 'Creates PRs, RFQs, vendor quotations, draft POs, and GRNs.',
    permissions: [
      'dashboard:read', 'masters:read',
      'vendors:create', 'vendors:read', 'vendors:update',
      'warehouses:read',
      'purchases:create', 'purchases:read', 'purchases:update',
      'inventory:read', 'reports:read',
      'notifications:read', 'notifications:update',
    ],
    isSystem: true,
    allWarehouses: false,
  },
  {
    code: SYSTEM_ROLE_CODES.WAREHOUSE_MANAGER,
    name: 'Warehouse Manager',
    description: 'Oversees warehouse zones, bins, GRN posting, transfers, putaway, picking, and stock counts.',
    permissions: [
      'dashboard:read', 'masters:read', 'vendors:read', 'customers:read',
      'warehouses:create', 'warehouses:read', 'warehouses:update', 'warehouses:approve', 'warehouses:reject', 'warehouses:export',
      'purchases:read', 'purchases:create', 'purchases:update',
      'inventory:create', 'inventory:read', 'inventory:update', 'inventory:approve', 'inventory:reject', 'inventory:export',
      'sales:read',
      'dispatch:create', 'dispatch:read', 'dispatch:update', 'dispatch:approve', 'dispatch:export',
      'reports:read', 'reports:export',
      'notifications:read', 'notifications:update',
    ],
    isSystem: true,
    allWarehouses: false,
  },
  {
    code: SYSTEM_ROLE_CODES.INVENTORY_MANAGER,
    name: 'Inventory Manager',
    description: 'Controls stock ledger, adjustments, valuation, batch/expiry tracking, and reconciliations.',
    permissions: [
      'dashboard:read', 'masters:read', 'masters:create', 'masters:update',
      'warehouses:read',
      'purchases:read',
      'inventory:create', 'inventory:read', 'inventory:update', 'inventory:approve', 'inventory:reject', 'inventory:export',
      'sales:read', 'dispatch:read',
      'reports:read', 'reports:export',
      'notifications:read', 'notifications:update',
    ],
    isSystem: true,
    allWarehouses: true,
  },
  {
    code: SYSTEM_ROLE_CODES.STOREKEEPER,
    name: 'Storekeeper',
    description: 'Executes GRN receiving, putaway tasks, picking, and physical stock counting.',
    permissions: [
      'dashboard:read', 'masters:read', 'warehouses:read',
      'purchases:read', 'purchases:create', 'purchases:update',
      'inventory:read', 'inventory:create', 'inventory:update',
      'dispatch:read', 'dispatch:update',
      'notifications:read', 'notifications:update',
    ],
    isSystem: true,
    allWarehouses: false,
  },
  {
    code: SYSTEM_ROLE_CODES.SALES_MANAGER,
    name: 'Sales Manager',
    description: 'Manages customers, enquiries, quotations, sales orders, approvals, and sales returns.',
    permissions: [
      'dashboard:read', 'masters:read',
      'customers:create', 'customers:read', 'customers:update', 'customers:export',
      'warehouses:read', 'inventory:read',
      'sales:create', 'sales:read', 'sales:update', 'sales:approve', 'sales:reject', 'sales:cancel', 'sales:export',
      'dispatch:read', 'dispatch:create',
      'reports:read', 'reports:export',
      'notifications:read', 'notifications:update',
    ],
    isSystem: true,
    allWarehouses: true,
  },
  {
    code: SYSTEM_ROLE_CODES.SALES_EXECUTIVE,
    name: 'Sales Executive',
    description: 'Creates enquiries, quotations, and draft sales orders.',
    permissions: [
      'dashboard:read', 'masters:read',
      'customers:create', 'customers:read', 'customers:update',
      'warehouses:read', 'inventory:read',
      'sales:create', 'sales:read', 'sales:update',
      'dispatch:read', 'reports:read',
      'notifications:read', 'notifications:update',
    ],
    isSystem: true,
    allWarehouses: false,
  },
  {
    code: SYSTEM_ROLE_CODES.DISPATCH_MANAGER,
    name: 'Dispatch Manager',
    description: 'Manages dispatch requests, picking, packing, challans, transporters, shipments, and POD.',
    permissions: [
      'dashboard:read', 'masters:read', 'customers:read', 'warehouses:read', 'inventory:read', 'sales:read',
      'dispatch:create', 'dispatch:read', 'dispatch:update', 'dispatch:approve', 'dispatch:reject', 'dispatch:cancel', 'dispatch:export',
      'reports:read', 'reports:export',
      'notifications:read', 'notifications:update',
    ],
    isSystem: true,
    allWarehouses: false,
  },
  {
    code: SYSTEM_ROLE_CODES.ACCOUNTS_MANAGER,
    name: 'Accounts Manager',
    description: 'Handles purchase invoices, vendor ledgers, credit limits, and financial reports.',
    permissions: [
      'dashboard:read', 'masters:read', 'vendors:read', 'vendors:export', 'customers:read', 'customers:export',
      'purchases:read', 'purchases:create', 'purchases:update', 'purchases:export',
      'sales:read', 'sales:export', 'inventory:read', 'dispatch:read',
      'reports:read', 'reports:export',
      'audit:read', 'notifications:read', 'notifications:update',
    ],
    isSystem: true,
    allWarehouses: true,
  },
  {
    code: SYSTEM_ROLE_CODES.VIEWER,
    name: 'Viewer / Auditor',
    description: 'Read-only access across operational records, reports, and audit logs.',
    permissions: [
      'dashboard:read', 'masters:read', 'vendors:read', 'customers:read',
      'warehouses:read', 'purchases:read', 'inventory:read', 'sales:read',
      'dispatch:read', 'reports:read', 'reports:export', 'audit:read', 'audit:export',
      'notifications:read',
    ],
    isSystem: true,
    allWarehouses: true,
  },
];

export function hasPermission(user, permission) {
  if (!user) return false;
  if (user.roleCode === SYSTEM_ROLE_CODES.SUPER_ADMIN) return true;
  const perms = user.permissions || [];
  return perms.includes('*') || perms.includes(permission);
}

export function canAccessWarehouse(user, warehouseId) {
  if (!user) return false;
  if (user.roleCode === SYSTEM_ROLE_CODES.SUPER_ADMIN || user.allWarehouses) return true;
  if (!warehouseId) return true;
  const allowed = (user.assignedWarehouses || []).map(String);
  if (allowed.length === 0) return true;
  return allowed.includes(String(warehouseId));
}

export function getWarehouseFilter(user, requestedWarehouseId) {
  if (requestedWarehouseId) {
    if (!canAccessWarehouse(user, requestedWarehouseId)) {
      return { denied: true };
    }
    return { warehouseId: requestedWarehouseId };
  }
  if (!user || user.roleCode === SYSTEM_ROLE_CODES.SUPER_ADMIN || user.allWarehouses) {
    return {};
  }
  const allowed = (user.assignedWarehouses || []).map(String);
  if (allowed.length === 0) return {};
  return { warehouseId: { $in: allowed } };
}
