'use client';

import MasterCrudView from '@/components/forms/MasterCrudView';

export default function TransportersPage() {
  return (
    <MasterCrudView
      title="Transporters & Carriers"
      subtitle="Manage logistics partners and freight providers."
      endpoint="/api/masters/transporters"
      defaultValues={{ status: 'Active' }}
      columns={[
        { header: 'Code', accessorKey: 'code' },
        { header: 'Transporter Name', accessorKey: 'name' },
        { header: 'Contact Person', accessorKey: 'contactPerson' },
        { header: 'Phone', accessorKey: 'phone' },
        { header: 'Service Areas', accessorKey: 'serviceAreas' },
      ]}
      fields={[
        { name: 'code', label: 'Code', required: true, placeholder: 'TRN-01' },
        { name: 'name', label: 'Transporter Name', required: true },
        { name: 'contactPerson', label: 'Contact Person' },
        { name: 'phone', label: 'Phone' },
        { name: 'email', label: 'Email', type: 'email' },
        { name: 'gstin', label: 'GSTIN' },
        { name: 'serviceAreas', label: 'Service Areas', full: true },
        { name: 'address', label: 'Address', type: 'textarea', full: true },
      ]}
    />
  );
}
