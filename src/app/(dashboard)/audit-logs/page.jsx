'use client';

import { useState, useEffect, useCallback } from 'react';
import DataTable from '@/components/tables/DataTable';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import styles from '@/components/layout/wms.module.css';

export default function AuditLogsPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch('/api/audit-logs?limit=200');
    if (res.ok) setRows((await res.json()).data?.items || []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <>
      <PageHeader title="Audit Logs" subtitle="Immutable trail of logins, approvals, cancellations, stock postings, and role changes." />
      <DataTable
        data={rows}
        loading={loading}
        searchPlaceholder="Search action, user, or reference..."
        columns={[
          { header: 'Timestamp', accessorKey: 'createdAt', cell: ({ getValue }) => new Date(getValue()).toLocaleString('en-IN') },
          { header: 'User', accessorKey: 'userName' },
          { header: 'Module', accessorKey: 'module' },
          { header: 'Action', accessorKey: 'action', cell: ({ getValue }) => <span className={styles.mono}>{getValue()}</span> },
          { header: 'Reference', accessorKey: 'referenceDoc', cell: ({ getValue }) => getValue() || '-' },
          { header: 'Description', accessorKey: 'description' },
          { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <StatusBadge status={getValue()} tone={getValue() === 'SUCCESS' ? 'success' : 'danger'} /> },
        ]}
      />
    </>
  );
}
