'use client';

import { useState, useEffect, useCallback } from 'react';
import DataTable from '@/components/tables/DataTable';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import { formatCurrency } from '@/lib/utilities/api';
import styles from '@/components/layout/wms.module.css';

export default function StockLedgerPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch('/api/inventory/ledger?limit=200');
    if (res.ok) setRows((await res.json()).data?.items || []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const columns = [
    { header: 'Txn No', accessorKey: 'transactionNumber', cell: ({ getValue }) => <span className={styles.mono}>{getValue()}</span> },
    { header: 'Date', accessorKey: 'transactionDate', cell: ({ getValue }) => new Date(getValue()).toLocaleString('en-IN') },
    { header: 'Type', accessorKey: 'transactionType', cell: ({ getValue }) => <StatusBadge status={getValue()} tone="brand" /> },
    { header: 'Reference', accessorKey: 'referenceDocNumber' },
    { header: 'SKU', id: 'sku', accessorFn: (r) => r.productId?.sku || '-' },
    { header: 'Warehouse', id: 'wh', accessorFn: (r) => r.warehouseId?.code || '-' },
    { header: 'Qty In', accessorKey: 'qtyIn', cell: ({ getValue }) => (getValue() > 0 ? <strong style={{ color: 'var(--system-green)' }}>+{getValue()}</strong> : '-') },
    { header: 'Qty Out', accessorKey: 'qtyOut', cell: ({ getValue }) => (getValue() > 0 ? <strong style={{ color: 'var(--system-red)' }}>-{getValue()}</strong> : '-') },
    { header: 'Balance', accessorKey: 'balanceAfter', cell: ({ getValue }) => <strong>{getValue()}</strong> },
    { header: 'Value', accessorKey: 'totalValue', cell: ({ getValue }) => formatCurrency(getValue()) },
    { header: 'By', accessorKey: 'createdByName' },
  ];

  return (
    <>
      <PageHeader title="Immutable Stock Ledger" subtitle="Permanent transaction trail of every stock inward, outward, transfer, and adjustment movement." />
      <DataTable data={rows} columns={columns} loading={loading} searchPlaceholder="Search txn no or reference doc..." />
    </>
  );
}
