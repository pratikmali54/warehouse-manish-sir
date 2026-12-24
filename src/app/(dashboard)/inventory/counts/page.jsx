'use client';

import { useState, useEffect, useCallback } from 'react';
import { Check, Plus } from 'lucide-react';
import DataTable from '@/components/tables/DataTable';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import Modal from '@/components/modals/Modal';
import { useToast } from '@/components/common/WmsToastContext';
import styles from '@/components/layout/wms.module.css';

export default function StockCountsPage() {
  const { showToast } = useToast();
  const [rows, setRows] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ warehouseId: '', scope: 'Full Warehouse', notes: '' });

  const load = useCallback(async () => {
    setLoading(true);
    const [cR, wR] = await Promise.all([fetch('/api/inventory/counts'), fetch('/api/masters/warehouses?limit=100')]);
    if (cR.ok) setRows((await cR.json()).data?.items || []);
    if (wR.ok) setWarehouses((await wR.json()).data?.items || []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const startCount = async () => {
    const res = await fetch('/api/inventory/counts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
    const j = await res.json();
    if (res.ok) { showToast('success', 'Count Started', j.data?.countNumber); setOpen(false); load(); }
    else showToast('error', 'Failed', j.error);
  };

  const reconcile = async (id) => {
    const res = await fetch(`/api/inventory/counts/${id}/reconcile`, { method: 'POST' });
    const j = await res.json();
    if (res.ok) { showToast('success', 'Reconciled', 'Variances posted to ledger.'); load(); }
    else showToast('error', 'Failed', j.error);
  };

  return (
    <>
      <PageHeader title="Physical Stock Counts" subtitle="Run warehouse cycle counts and reconcile variances into the stock ledger." actions={<button className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => setOpen(true)}><Plus size={16} /> Start Count Session</button>} />
      <DataTable
        data={rows}
        loading={loading}
        columns={[
          { header: 'Count No', accessorKey: 'countNumber', cell: ({ getValue }) => <span className={styles.mono}>{getValue()}</span> },
          { header: 'Warehouse', id: 'wh', accessorFn: (r) => r.warehouseId?.name || '-' },
          { header: 'Scope', accessorKey: 'scope' },
          { header: 'Lines', id: 'lines', accessorFn: (r) => (r.items || []).length },
          { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
          {
            header: 'Action',
            id: 'act',
            cell: ({ row }) =>
              row.original.status !== 'Reconciled' ? (
                <button className={`${styles.btn} ${styles.btnSuccess} ${styles.btnSm}`} onClick={() => reconcile(row.original._id)}><Check size={12} /> Reconcile</button>
              ) : (
                <span className={styles.muted}>Done</span>
              ),
          },
        ]}
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Start Physical Stock Count" footer={<><button className={`${styles.btn} ${styles.btnSecondary}`} onClick={() => setOpen(false)}>Cancel</button><button className={`${styles.btn} ${styles.btnPrimary}`} onClick={startCount}>Create Session</button></>}>
        <div className={styles.formGrid}>
          <div className={styles.field}><label className={styles.label}>Warehouse</label><select className={styles.select} value={form.warehouseId} onChange={(e) => setForm((f) => ({ ...f, warehouseId: e.target.value }))}><option value="">Select</option>{warehouses.map((w) => <option key={w._id} value={w._id}>{w.name}</option>)}</select></div>
          <div className={styles.field}><label className={styles.label}>Scope</label><input className={styles.input} value={form.scope} onChange={(e) => setForm((f) => ({ ...f, scope: e.target.value }))} /></div>
          <div className={`${styles.field} ${styles.formFull}`}><label className={styles.label}>Notes</label><textarea className={styles.textarea} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} /></div>
        </div>
      </Modal>
    </>
  );
}
