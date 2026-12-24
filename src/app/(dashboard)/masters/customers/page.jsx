'use client';

import MasterCrudView from '@/components/forms/MasterCrudView';
import { formatCurrency } from '@/lib/utilities/api';

export default function CustomersPage() {
  return (
    <MasterCrudView
      title="Customers"
      subtitle="Manage B2B buyers, delivery addresses, GSTIN, and credit limits."
      endpoint="/api/masters/customers"
      wideModal
      lookups={{ paymentTerms: '/api/masters/payment-terms' }}
      defaultValues={{ creditLimit: 500000, openingBalance: 0, status: 'Active' }}
      columns={[
        { header: 'Code', accessorKey: 'code' },
        { header: 'Customer Name', accessorKey: 'name' },
        { header: 'Contact Person', accessorKey: 'contactPerson' },
        { header: 'Phone', accessorKey: 'phone' },
        { header: 'GSTIN', accessorKey: 'gstin' },
        { header: 'Credit Limit', accessorKey: 'creditLimit', cell: ({ getValue }) => formatCurrency(getValue()) },
      ]}
      fields={[
        { name: 'code', label: 'Customer Code', required: true, placeholder: 'CUST-001' },
        { name: 'name', label: 'Customer Name', required: true },
        { name: 'contactPerson', label: 'Contact Person' },
        { name: 'email', label: 'Email', type: 'email' },
        { name: 'phone', label: 'Phone' },
        { name: 'gstin', label: 'GSTIN / Tax ID' },
        { name: 'paymentTermId', label: 'Payment Terms', type: 'select', lookup: 'paymentTerms' },
        { name: 'creditLimit', label: 'Credit Limit (₹)', type: 'number' },
        { name: 'openingBalance', label: 'Opening Balance (₹)', type: 'number' },
        { name: 'billingAddress.line1', label: 'Billing Address', full: true },
        { name: 'billingAddress.city', label: 'City' },
        { name: 'billingAddress.state', label: 'State' },
        { name: 'notes', label: 'Notes', type: 'textarea', full: true },
      ]}
    />
  );
}
