'use client';

import { useState, useEffect, useCallback } from 'react';
import { Check } from 'lucide-react';
import DataTable from '@/components/tables/DataTable';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import { useToast } from '@/components/common/WmsToastContext';
import styles from '@/components/layout/wms.module.css';

export default function PutawayPage() {
  const { showToast } = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch('/api/warehouses/putaway');
    if (res.ok) setRows((await res.json()).data?.items || []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const complete = async (id) => {
    const res = await fetch('/api/warehouses/putaway', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status: 'Completed' }),
    });
    if (res.ok) { showToast('success', 'Putaway Complete', 'Task marked completed.'); load(); }
  };

  return (
    <>
      <PageHeader title="Putaway Tasks" subtitle="Tasks automatically generated from posted GRNs to move accepted stock into storage bins." />
      <DataTable
        data={rows}
        loading={loading}
        columns={[
          { header: 'Task No', accessorKey: 'taskNumber', cell: ({ getValue }) => <span className={styles.mono}>{getValue()}</span> },
          { header: 'GRN Ref', accessorKey: 'grnNumber' },
          { header: 'Product', accessorKey: 'productName' },
          { header: 'Warehouse', id: 'wh', accessorFn: (r) => r.warehouseId?.code || '-' },
          { header: 'Destination Bin', id: 'bin', accessorFn: (r) => r.destinationLocationId?.code || 'Staging' },
          { header: 'Qty', accessorKey: 'quantity' },
          { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
          {
            header: 'Action',
            id: 'act',
            cell: ({ row }) =>
              row.original.status !== 'Completed' ? (
                <button className={`${styles.btn} ${styles.btnSuccess} ${styles.btnSm}`} onClick={() => complete(row.original._id)}>
                  <Check size={12} /> Complete
                </button>
              ) : (
                <span className={styles.muted}>Stored</span>
              ),
          },
        ]}
      />
    </>
  );
}
