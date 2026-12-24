'use client';

import MasterCrudView from '@/components/forms/MasterCrudView';

export default function CategoriesPage() {
  return (
    <MasterCrudView
      title="Categories & Subcategories"
      subtitle="Organize products into hierarchical categories."
      endpoint="/api/masters/categories"
      lookups={{ parents: '/api/masters/categories' }}
      defaultValues={{ status: 'Active' }}
      columns={[
        { header: 'Code', accessorKey: 'code' },
        { header: 'Name', accessorKey: 'name' },
        { header: 'Parent Category', id: 'parent', accessorFn: (r) => r.parentId?.name || 'Root' },
        { header: 'Description', accessorKey: 'description' },
      ]}
      fields={[
        { name: 'code', label: 'Category Code', required: true, placeholder: 'CAT-ELEC' },
        { name: 'name', label: 'Category Name', required: true },
        { name: 'parentId', label: 'Parent Category', type: 'select', lookup: 'parents' },
        { name: 'description', label: 'Description', type: 'textarea', full: true },
      ]}
    />
  );
}
