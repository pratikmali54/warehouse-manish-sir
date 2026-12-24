'use client';

import MasterCrudView from '@/components/forms/MasterCrudView';

export default function TaxesPage() {
  return (
    <MasterCrudView
      title="Tax Master"
      subtitle="Configure GST and tax slabs for purchasing and sales."
      endpoint="/api/masters/taxes"
      defaultValues={{ rate: 18, cgstRate: 9, sgstRate: 9, igstRate: 18, status: 'Active' }}
      columns={[
        { header: 'Code', accessorKey: 'code' },
        { header: 'Tax Name', accessorKey: 'name' },
        { header: 'Total Rate (%)', accessorKey: 'rate' },
        { header: 'CGST (%)', accessorKey: 'cgstRate' },
        { header: 'SGST (%)', accessorKey: 'sgstRate' },
        { header: 'IGST (%)', accessorKey: 'igstRate' },
      ]}
      fields={[
        { name: 'code', label: 'Code', required: true, placeholder: 'GST18' },
        { name: 'name', label: 'Tax Name', required: true, placeholder: 'GST 18%' },
        { name: 'rate', label: 'Total Rate %', type: 'number', required: true },
        { name: 'cgstRate', label: 'CGST %', type: 'number' },
        { name: 'sgstRate', label: 'SGST %', type: 'number' },
        { name: 'igstRate', label: 'IGST %', type: 'number' },
      ]}
    />
  );
}
