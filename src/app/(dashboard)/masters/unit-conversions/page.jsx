'use client';

import MasterCrudView from '@/components/forms/MasterCrudView';

export default function UnitConversionsPage() {
  return (
    <MasterCrudView
      title="Unit Conversions"
      subtitle="Define conversion ratios (e.g., 1 Carton = 12 Pieces)."
      endpoint="/api/masters/unit-conversions"
      lookups={{ units: '/api/masters/units' }}
      defaultValues={{ factor: 1, status: 'Active' }}
      columns={[
        { header: 'From Unit', id: 'from', accessorFn: (r) => r.fromUnitId?.name || '-' },
        { header: 'To Unit', id: 'to', accessorFn: (r) => r.toUnitId?.name || '-' },
        { header: 'Conversion Factor', accessorKey: 'factor', cell: ({ row }) => `1 ${row.original.fromUnitId?.symbol || ''} = ${row.original.factor} ${row.original.toUnitId?.symbol || ''}` },
        { header: 'Description', accessorKey: 'description' },
      ]}
      fields={[
        { name: 'fromUnitId', label: 'From Unit', type: 'select', lookup: 'units', required: true },
        { name: 'toUnitId', label: 'To Unit', type: 'select', lookup: 'units', required: true },
        { name: 'factor', label: 'Factor (From × Factor = To)', type: 'number', required: true },
        { name: 'description', label: 'Description', full: true, placeholder: '1 Carton = 12 Pieces' },
      ]}
    />
  );
}
