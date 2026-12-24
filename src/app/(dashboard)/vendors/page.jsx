'use client';

import MasterCrudView from '@/components/forms/MasterCrudView';
import { formatCurrency } from '@/lib/utilities/api';

export default function VendorsPage() {
  return (
    <MasterCrudView
      title="Vendors"
      subtitle="Manage supplier profiles, GSTIN, bank details, payment terms, credit limits, and status."
      endpoint="/api/vendors"
      wideModal
      lookups={{ paymentTerms: '/api/masters/payment-terms' }}
      defaultValues={{ creditLimit: 1000000, openingBalance: 0, rating: 4, status: 'Active' }}
      columns={[
        { header: 'Code', accessorKey: 'code', cell: ({ getValue }) => <span style={{ fontWeight: 700, fontFamily: 'var(--font-primary)' }}>{getValue()}</span> },
        { header: 'Vendor Name', accessorKey: 'name' },
        { header: 'Contact Person', accessorKey: 'contactPerson' },
        { header: 'Email', accessorKey: 'email' },
        { header: 'GSTIN', accessorKey: 'gstin' },
        { header: 'Credit Limit', accessorKey: 'creditLimit', cell: ({ getValue }) => formatCurrency(getValue()) },
        { header: 'Rating', accessorKey: 'rating', cell: ({ getValue }) => `${getValue() || 4} / 5` },
      ]}
      fields={[
        { name: 'code', label: 'Vendor Code', required: true, placeholder: 'VEND-001' },
        { name: 'name', label: 'Vendor Name', required: true },
        { name: 'contactPerson', label: 'Contact Person' },
        { name: 'email', label: 'Email', type: 'email' },
        { name: 'phone', label: 'Phone' },
        { name: 'altPhone', label: 'Alternate Phone' },
        { name: 'gstin', label: 'GSTIN / Tax ID' },
        { name: 'pan', label: 'PAN' },
        { name: 'paymentTermId', label: 'Payment Terms', type: 'select', lookup: 'paymentTerms' },
        { name: 'creditLimit', label: 'Credit Limit (₹)', type: 'number' },
        { name: 'openingBalance', label: 'Opening Balance (₹)', type: 'number' },
        { name: 'rating', label: 'Performance Rating (1-5)', type: 'number' },
        { name: 'billingAddress.line1', label: 'Billing Address', full: true },
        { name: 'billingAddress.city', label: 'City' },
        { name: 'billingAddress.state', label: 'State' },
        { name: 'billingAddress.postalCode', label: 'Postal Code' },
        { name: 'bankDetails.bankName', label: 'Bank Name' },
        { name: 'bankDetails.accountNumber', label: 'Account Number' },
        { name: 'bankDetails.ifscCode', label: 'IFSC Code' },
        { name: 'notes', label: 'Notes', type: 'textarea', full: true },
      ]}
    />
  );
}
