'use client';

import MasterCrudView from '@/components/forms/MasterCrudView';

export default function SequencesPage() {
  return (
    <MasterCrudView
      title="Document Numbering Series"
      subtitle="Configure prefixes, financial year inclusion, padding, and atomic counters."
      endpoint="/api/masters/sequences"
      canDeactivate={false}
      defaultValues={{ padding: 6, separator: '-', nextNumber: 1, includeFinancialYear: false, status: 'Active' }}
      columns={[
        { header: 'Document Type', accessorKey: 'docType' },
        { header: 'Prefix', accessorKey: 'prefix' },
        { header: 'Financial Year', accessorKey: 'financialYear' },
        { header: 'Next Sequence', accessorKey: 'nextNumber' },
        { header: 'Padding', accessorKey: 'padding' },
      ]}
      fields={[
        { name: 'docType', label: 'Document Type', required: true, placeholder: 'PO' },
        { name: 'prefix', label: 'Prefix', required: true, placeholder: 'PO' },
        { name: 'financialYear', label: 'Financial Year', required: true, placeholder: '2026-27' },
        { name: 'nextNumber', label: 'Next Number', type: 'number', required: true },
        { name: 'padding', label: 'Zero Padding', type: 'number' },
        { name: 'includeFinancialYear', label: 'Include Financial Year in Number', type: 'checkbox' },
      ]}
    />
  );
}
