'use client';

import MasterCrudView from '@/components/forms/MasterCrudView';

export default function WarehouseLocationsPage() {
  return (
    <MasterCrudView
      title="Warehouse Locations (Zone / Rack / Bin)"
      subtitle="Define structured storage hierarchy: Warehouse → Zone → Rack → Bin."
      endpoint="/api/masters/locations"
      lookups={{
        warehouses: '/api/masters/warehouses',
        parents: '/api/masters/locations',
      }}
      defaultValues={{ type: 'Bin', storageCondition: 'Any', maxCapacityUnits: 500, status: 'Active' }}
      columns={[
        { header: 'Code', accessorKey: 'code', cell: ({ getValue }) => <span style={{ fontWeight: 700, fontFamily: 'var(--font-primary)' }}>{getValue()}</span> },
        { header: 'Name', accessorKey: 'name' },
        { header: 'Warehouse', id: 'wh', accessorFn: (r) => r.warehouseId?.code || '-' },
        { header: 'Type', accessorKey: 'type' },
        { header: 'Zone / Rack / Bin', id: 'hierarchy', accessorFn: (r) => [r.zoneCode, r.rackCode, r.binCode].filter(Boolean).join(' / ') || '-' },
        { header: 'Condition', accessorKey: 'storageCondition' },
        { header: 'Capacity', accessorKey: 'maxCapacityUnits' },
      ]}
      fields={[
        { name: 'warehouseId', label: 'Warehouse', type: 'select', lookup: 'warehouses', required: true },
        { name: 'code', label: 'Location Code', required: true, placeholder: 'A1-01-001' },
        { name: 'name', label: 'Location Name', required: true, placeholder: 'Zone A1 Rack 01 Bin 001' },
        { name: 'type', label: 'Location Type', type: 'select', options: ['Zone', 'Rack', 'Bin', 'Staging', 'Quarantine', 'Damaged'], required: true },
        { name: 'parentId', label: 'Parent Location', type: 'select', lookup: 'parents' },
        { name: 'zoneCode', label: 'Zone Code', placeholder: 'A1' },
        { name: 'rackCode', label: 'Rack Code', placeholder: 'A1-01' },
        { name: 'binCode', label: 'Bin Code', placeholder: 'A1-01-001' },
        { name: 'storageCondition', label: 'Storage Condition', type: 'select', options: ['Any', 'Ambient', 'Cool', 'Cold', 'Hazardous', 'Fragile'] },
        { name: 'maxCapacityUnits', label: 'Max Capacity (Units)', type: 'number' },
      ]}
    />
  );
}
