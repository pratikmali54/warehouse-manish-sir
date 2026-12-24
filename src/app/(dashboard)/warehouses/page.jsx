'use client';

import MasterCrudView from '@/components/forms/MasterCrudView';

export default function WarehousesPage() {
  return (
    <MasterCrudView
      title="Warehouses"
      subtitle="Configure fulfillment centers, storage capacity, managers, and stock policies."
      endpoint="/api/masters/warehouses"
      wideModal
      defaultValues={{ type: 'Main', totalCapacitySqFt: 25000, allowNegativeStock: false, status: 'Active' }}
      columns={[
        { header: 'Code', accessorKey: 'code', cell: ({ getValue }) => <span style={{ fontWeight: 700, fontFamily: 'var(--font-primary)' }}>{getValue()}</span> },
        { header: 'Warehouse Name', accessorKey: 'name' },
        { header: 'Type', accessorKey: 'type' },
        { header: 'Manager', accessorKey: 'managerName' },
        { header: 'City', id: 'city', accessorFn: (r) => r.address?.city || '-' },
        { header: 'Capacity (sq.ft)', accessorKey: 'totalCapacitySqFt' },
      ]}
      fields={[
        { name: 'code', label: 'Warehouse Code', required: true, placeholder: 'WH-MUM-01' },
        { name: 'name', label: 'Warehouse Name', required: true },
        { name: 'type', label: 'Type', type: 'select', options: ['Main', 'Distribution', 'Regional', 'Transit', 'Cold Storage', 'Retail'] },
        { name: 'managerName', label: 'Manager Name' },
        { name: 'phone', label: 'Phone' },
        { name: 'email', label: 'Email', type: 'email' },
        { name: 'totalCapacitySqFt', label: 'Total Capacity (sq.ft)', type: 'number' },
        { name: 'gstin', label: 'GSTIN' },
        { name: 'address.line1', label: 'Street Address', full: true },
        { name: 'address.city', label: 'City' },
        { name: 'address.state', label: 'State' },
        { name: 'address.postalCode', label: 'Postal Code' },
        { name: 'allowNegativeStock', label: 'Allow Negative Stock', type: 'checkbox' },
        { name: 'isDefault', label: 'Default Warehouse', type: 'checkbox' },
      ]}
    />
  );
}
