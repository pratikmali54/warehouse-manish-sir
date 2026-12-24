'use client';

import MasterCrudView from '@/components/forms/MasterCrudView';

export default function BrandsPage() {
  return (
    <MasterCrudView
      title="Brands"
      subtitle="Manage product brands and manufacturers."
      endpoint="/api/masters/brands"
      defaultValues={{ status: 'Active' }}
      columns={[
        { header: 'Code', accessorKey: 'code' },
        { header: 'Brand Name', accessorKey: 'name' },
        { header: 'Manufacturer', accessorKey: 'manufacturer' },
        { header: 'Description', accessorKey: 'description' },
      ]}
      fields={[
        { name: 'code', label: 'Brand Code', required: true },
        { name: 'name', label: 'Brand Name', required: true },
        { name: 'manufacturer', label: 'Manufacturer', full: true },
        { name: 'description', label: 'Description', type: 'textarea', full: true },
      ]}
    />
  );
}
