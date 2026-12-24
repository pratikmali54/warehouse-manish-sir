'use client';

import MasterCrudView from '@/components/forms/MasterCrudView';

export default function UnitsPage() {
  return (
    <MasterCrudView
      title="Units of Measurement (UOM)"
      subtitle="Configure units such as Pieces, Boxes, Cartons, Kg, Litres, and Metres."
      endpoint="/api/masters/units"
      defaultValues={{ category: 'Count', decimalPlaces: 2, status: 'Active' }}
      columns={[
        { header: 'Code', accessorKey: 'code' },
        { header: 'Unit Name', accessorKey: 'name' },
        { header: 'Symbol', accessorKey: 'symbol' },
        { header: 'Category', accessorKey: 'category' },
        { header: 'Decimals', accessorKey: 'decimalPlaces' },
      ]}
      fields={[
        { name: 'code', label: 'Code', required: true, placeholder: 'PCS' },
        { name: 'name', label: 'Unit Name', required: true, placeholder: 'Pieces' },
        { name: 'symbol', label: 'Symbol', required: true, placeholder: 'pcs' },
        { name: 'category', label: 'Category', type: 'select', options: ['Count', 'Weight', 'Volume', 'Length', 'Area'] },
        { name: 'decimalPlaces', label: 'Decimal Places', type: 'number' },
      ]}
    />
  );
}
