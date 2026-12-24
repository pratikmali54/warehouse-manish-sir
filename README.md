# Warehouse Management System (WMS) (WMS)

A complete, modular monolithic **Enterprise Warehouse Management System** built with **Next.js App Router**, **React**, **MongoDB + Mongoose**, and the **Apple Human Interface Guidelines (HIG) UI Kit** (`ios-dashboard-UI-kit`).

---

## Features & Modules

- **Authentication & RBAC**: Secure bcrypt password hashing, HMAC-SHA256 HTTP-only cookie sessions (`jose`), forgot/reset password, password change, rate limiting, audit logging, 12 pre-configured system roles, and custom role builder with granular `module:action` permissions (`create`, `read`, `update`, `delete`, `approve`, `reject`, `export`, `cancel`).
- **Master Data Management**: Products, Categories/Subcategories, Brands, Units of Measurement (UOM), Unit Conversions, Taxes, Payment Terms, Transporters, Customers, and Concurrent-Safe Document Numbering Series.
- **Vendor Management**: Vendor profiles, GSTIN/PAN, bank details, payment terms, credit limits, ratings, and vendor-product price mapping.
- **Purchase Management**: Purchase Requisitions (PR) with approval workflow, RFQs & Vendor Quotations comparison, Purchase Orders (PO) with Draft â†’ Submit â†’ Approve â†’ Release â†’ Partial/Full Receive lifecycle, Goods Receipt Notes (GRN) with accepted/damaged/rejected split & automatic stock posting, Purchase Invoices, and Purchase Returns.
- **Inventory & Warehouse Management**: Multi-warehouse & Zone â†’ Rack â†’ Bin hierarchy, Stock Balances (`onHand`, `reserved`, `allocated`, `inTransit`, `damaged`, `quarantine`, `expired`, `available`), immutable transaction-based Stock Ledger, Weighted Average Cost valuation, Stock Adjustments, Physical Stock Verification & Reconciliation, Inter-Warehouse Transfers (`In Transit` tracking), and Putaway Tasks.
- **Sales & Dispatch Management**: Sales Enquiries & Quotations, Sales Orders with stock availability checks, atomic inventory reservation, backorders, cancellation reservation release, Sales Returns, Dispatch Orders with Approve â†’ Pick â†’ Pack â†’ Ship (Delivery Challan & Partial Dispatch) â†’ Delivery Confirmation (POD).
- **Analytics Dashboard & Reporting**: Live MongoDB-aggregated KPI cards with drill-down navigation, Recharts visualizations, operational alert widgets, centralized Reports Hub with CSV and Excel (`.xlsx`) exports, in-app Notifications, and immutable Audit Log viewer.
- **Apple HIG Design System**: Solid surfaces, zero pure `#000000`, sole brand color `#29367D` / `#3E51A4`, `Montserrat` + `Poppins` typography, light/dark modes with zero theme flash, responsive collapsible sidebar, accessible modals, and TanStack data tables.

---

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Environment Configuration
Copy `.env.example` to `.env.local` and configure your MongoDB Atlas URI (or local replica set) and a strong `AUTH_SECRET`:
```bash
cp .env.example .env.local
```

### 3. Seed Demo Data
```bash
npm run seed
```
*(Development reset & reseed: `npm run seed:reset`)*

### 4. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000)

### 5. Run Tests, Lint & Production Build
```bash
npm test
npm run lint
npm run build
npm start
```

---

## Demo Accounts (Password: `Admin@123`)

| Role | Email | Access |
| :--- | :--- | :--- |
| **Super Admin** | `admin@wms.com` | Full unrestricted access |
| **Purchase Manager** | `purchase@wms.com` | Vendors, PR, RFQ, PO, GRN |
| **Warehouse Manager** | `warehouse@wms.com` | Warehouses, stock, transfers, putaway |
| **Sales Manager** | `sales@wms.com` | Customers, enquiries, quotes, SO, dispatch |
| **Viewer / Auditor** | `auditor@wms.com` | Read-only + audit trail |

---

## Key Database Collections

`users`, `roles`, `categories`, `brands`, `units`, `unitConversions`, `taxes`, `paymentTerms`, `transporters`, `documentSequences`, `products`, `warehouses`, `warehouseLocations`, `vendors`, `vendorProducts`, `customers`, `purchaseRequisitions`, `rfqs`, `vendorQuotations`, `purchaseOrders`, `goodsReceiptNotes`, `purchaseInvoices`, `purchaseReturns`, `inventory`, `stockLedger`, `stockAdjustments`, `stockTransfers`, `stockReservations`, `stockCounts`, `putawayTasks`, `pickingLists`, `salesEnquiries`, `salesQuotations`, `salesOrders`, `salesReturns`, `dispatchOrders`, `notifications`, `attachments`, `auditLogs`, `systemSettings`.

## Production Deployment Notes

- Always use a **MongoDB Replica Set** or **MongoDB Atlas** so multi-document transactions guarantee stock ledger consistency.
- Set `FILE_STORAGE_PROVIDER=s3` and S3 credentials when deploying on ephemeral/serverless platforms; local disk (`./storage/uploads`) is intended for local development or persistent-volume VMs.
- Keep `AUTH_SECRET` and `MONGODB_URI` strictly in server environment variables (never `NEXT_PUBLIC_`).
