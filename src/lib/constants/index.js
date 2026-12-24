export const DEFAULT_COMPANY_ID = 'wms-default';

export const MODULES = [
  'dashboard',
  'masters',
  'vendors',
  'customers',
  'warehouses',
  'purchases',
  'inventory',
  'sales',
  'dispatch',
  'reports',
  'notifications',
  'audit',
  'users',
  'roles',
  'settings',
];

export const ACTIONS = [
  'create',
  'read',
  'update',
  'delete',
  'approve',
  'reject',
  'export',
  'cancel',
];

export const ALL_PERMISSIONS = MODULES.flatMap((mod) =>
  ACTIONS.map((action) => `${mod}:${action}`)
);

export const SYSTEM_ROLE_CODES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  PURCHASE_MANAGER: 'PURCHASE_MANAGER',
  PURCHASE_EXECUTIVE: 'PURCHASE_EXECUTIVE',
  WAREHOUSE_MANAGER: 'WAREHOUSE_MANAGER',
  INVENTORY_MANAGER: 'INVENTORY_MANAGER',
  STOREKEEPER: 'STOREKEEPER',
  SALES_MANAGER: 'SALES_MANAGER',
  SALES_EXECUTIVE: 'SALES_EXECUTIVE',
  DISPATCH_MANAGER: 'DISPATCH_MANAGER',
  ACCOUNTS_MANAGER: 'ACCOUNTS_MANAGER',
  VIEWER: 'VIEWER',
};

export const DOCUMENT_TYPES = {
  PR: { code: 'PR', prefix: 'PR', label: 'Purchase Requisition' },
  RFQ: { code: 'RFQ', prefix: 'RFQ', label: 'Request for Quotation' },
  VQ: { code: 'VQ', prefix: 'VQ', label: 'Vendor Quotation' },
  PO: { code: 'PO', prefix: 'PO', label: 'Purchase Order' },
  GRN: { code: 'GRN', prefix: 'GRN', label: 'Goods Receipt Note' },
  PI: { code: 'PI', prefix: 'PINV', label: 'Purchase Invoice' },
  PRET: { code: 'PRET', prefix: 'PRET', label: 'Purchase Return' },
  SE: { code: 'SE', prefix: 'SE', label: 'Sales Enquiry' },
  SQ: { code: 'SQ', prefix: 'SQ', label: 'Sales Quotation' },
  SO: { code: 'SO', prefix: 'SO', label: 'Sales Order' },
  SRET: { code: 'SRET', prefix: 'SRET', label: 'Sales Return' },
  INV: { code: 'INV', prefix: 'INV', label: 'Invoice' },
  ST: { code: 'ST', prefix: 'ST', label: 'Stock Transfer' },
  SA: { code: 'SA', prefix: 'SA', label: 'Stock Adjustment' },
  SC: { code: 'SC', prefix: 'SC', label: 'Physical Stock Count' },
  PUT: { code: 'PUT', prefix: 'PUT', label: 'Putaway Task' },
  DR: { code: 'DR', prefix: 'DR', label: 'Dispatch Request' },
  PK: { code: 'PK', prefix: 'PK', label: 'Picking List' },
  PKG: { code: 'PKG', prefix: 'PKG', label: 'Packing List' },
  DC: { code: 'DC', prefix: 'DC', label: 'Delivery Challan' },
  DO: { code: 'DO', prefix: 'DO', label: 'Dispatch Order' },
  SHP: { code: 'SHP', prefix: 'SHP', label: 'Shipment' },
  LED: { code: 'LED', prefix: 'LED', label: 'Stock Ledger' },
};

export const PR_STATUSES = [
  'Draft',
  'Submitted',
  'Pending Approval',
  'Approved',
  'Rejected',
  'Converted to RFQ',
  'Converted to PO',
  'Cancelled',
];

export const PO_STATUSES = [
  'Draft',
  'Submitted',
  'Pending Approval',
  'Approved',
  'Rejected',
  'Released',
  'Partially Received',
  'Fully Received',
  'Closed',
  'Cancelled',
];

export const GRN_STATUSES = ['Draft', 'Posted', 'Cancelled'];

export const ST_STATUSES = [
  'Draft',
  'Submitted',
  'Approved',
  'Rejected',
  'Picked',
  'In Transit',
  'Partially Received',
  'Received',
  'Completed',
  'Cancelled',
];

export const SO_STATUSES = [
  'Draft',
  'Submitted',
  'Pending Approval',
  'Approved',
  'Rejected',
  'Stock Checked',
  'Reserved',
  'Released',
  'Partially Dispatched',
  'Fully Dispatched',
  'Completed',
  'Cancelled',
];

export const DISPATCH_STATUSES = [
  'Draft',
  'Requested',
  'Approved',
  'Rejected',
  'Picking',
  'Picked',
  'Packing',
  'Packed',
  'Ready to Ship',
  'Dispatched',
  'In Transit',
  'Delivered',
  'Partially Delivered',
  'Cancelled',
  'Returned',
];

export const LEDGER_TXN_TYPES = [
  'OPENING_STOCK',
  'GRN_RECEIPT',
  'PURCHASE_RETURN',
  'ADJUSTMENT_IN',
  'ADJUSTMENT_OUT',
  'RECONCILIATION_IN',
  'RECONCILIATION_OUT',
  'TRANSFER_OUT',
  'TRANSFER_IN',
  'TRANSFER_DAMAGE',
  'RESERVATION',
  'RESERVATION_RELEASE',
  'ALLOCATION',
  'ALLOCATION_RELEASE',
  'PICK',
  'DISPATCH_OUT',
  'SALES_RETURN',
  'SALES_RETURN_QUARANTINE',
  'DAMAGE_WRITE_OFF',
  'EXPIRY_WRITE_OFF',
  'PUTAWAY_MOVE',
  'REVERSAL',
];

export const LOCATION_TYPES = ['Zone', 'Rack', 'Bin', 'Staging', 'Quarantine', 'Damaged'];

export const UOM_CATEGORIES = ['Count', 'Weight', 'Volume', 'Length', 'Area'];

export const CURRENCY_SYMBOL = '₹';

export const STATUS_TONE_MAP = {
  Draft: 'default',
  Submitted: 'brand',
  'Pending Approval': 'warning',
  Requested: 'warning',
  Approved: 'success',
  Released: 'brand',
  Posted: 'success',
  Active: 'success',
  Inactive: 'locked',
  Rejected: 'danger',
  Cancelled: 'danger',
  Closed: 'locked',
  Completed: 'success',
  Delivered: 'success',
  'Fully Received': 'success',
  'Fully Dispatched': 'success',
  'Partially Received': 'warning',
  'Partially Dispatched': 'warning',
  'Partially Delivered': 'warning',
  'In Transit': 'brand',
  Dispatched: 'brand',
  Reserved: 'brand',
  Picked: 'brand',
  Packing: 'warning',
  Packed: 'brand',
  'Ready to Ship': 'brand',
  'Converted to RFQ': 'brand',
  'Converted to PO': 'success',
  'Stock Checked': 'brand',
  Returned: 'danger',
  Paid: 'success',
  Unpaid: 'warning',
  Partial: 'warning',
  Overdue: 'danger',
  Open: 'brand',
  Verified: 'success',
  Pending: 'warning',
  Low: 'default',
  Normal: 'default',
  High: 'warning',
  Urgent: 'danger',
};
