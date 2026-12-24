'use client';

import MasterCrudView from '@/components/forms/MasterCrudView';

export default function PaymentTermsPage() {
  return (
    <MasterCrudView
      title="Payment Terms"
      subtitle="Configure credit periods and payment schedules."
      endpoint="/api/masters/payment-terms"
      defaultValues={{ dueDays: 30, status: 'Active' }}
      columns={[
        { header: 'Code', accessorKey: 'code' },
        { header: 'Name', accessorKey: 'name' },
        { header: 'Due Days', accessorKey: 'dueDays' },
        { header: 'Description', accessorKey: 'description' },
      ]}
      fields={[
        { name: 'code', label: 'Code', required: true, placeholder: 'NET30' },
        { name: 'name', label: 'Name', required: true, placeholder: 'Net 30 Days' },
        { name: 'dueDays', label: 'Due Days', type: 'number', required: true },
        { name: 'description', label: 'Description', type: 'textarea', full: true },
      ]}
    />
  );
}
