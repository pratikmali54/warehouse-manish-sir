'use client';

import { useState, useEffect, useCallback } from 'react';
import { Check, PackageCheck, Plus, Send, Truck } from 'lucide-react';
import DataTable from '@/components/tables/DataTable';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import Modal from '@/components/modals/Modal';
import { useToast } from '@/components/common/WmsToastContext';
import styles from '@/components/layout/wms.module.css';

export default function StockTransfersPage() {
  const { showToast } = useToast();
  const [rows, setRows] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ sourceWarehouseId: '', destinationWarehouseId: '', productId: '', requestedQty: 10, vehicleNumber: '', notes: '' });

  const load = useCallback(async () => {
    setLoading(true);
    const [tR, wR, pR] = await Promise.all([
      fetch('/api/warehouses/transfers'),
      fetch('/api/masters/warehouses?limit=100'),
      fetch('/api/masters/products?limit=200'),
    ]);
    if (tR.ok) setRows((await tR.json()).data?.items || []);
    if (wR.ok) setWarehouses((await wR.json()).data?.items || []);
    if (pR.ok) setProducts((await pR.json()).data?.items || []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const createTransfer = async () => {
    const res = await fetch('/api/warehouses/transfers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sourceWarehouseId: form.sourceWarehouseId,
        destinationWarehouseId: form.destinationWarehouseId,
        vehicleNumber: form.vehicleNumber,
        notes: form.notes,
        items: [{ productId: form.productId, requestedQty: Number(form.requestedQty) }],
      }),
    });
    const j = await res.json();
    if (res.ok) { showToast('success', 'Transfer Created', j.data?.transferNumber); setOpen(false); load(); }
    else showToast('error', 'Failed', j.error);
  };

  const doAction = async (id, action) => {
    const res = await fetch(`/api/warehouses/transfers/${id}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    const j = await res.json();
    if (res.ok) { showToast('success', `Transfer ${action}ed`, 'Stock ledger updated accurately.'); load(); }
    else showToast('error', 'Action Failed', j.error);
  };

  return (
    <>
      <PageHeader title="Inter-Warehouse Stock Transfers" subtitle="Move stock safely through Draft → Approved → In Transit → Received workflow." actions={<button className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => setOpen(true)}><Plus size={16} /> New Transfer</button>} />
      <DataTable
        data={rows}
        loading={loading}
        columns={[
          { header: 'Transfer No', accessorKey: 'transferNumber', cell: ({ getValue }) => <span className={styles.mono}>{getValue()}</span> },
          { header: 'From', id: 'from', accessorFn: (r) => r.sourceWarehouseId?.name || '-' },
          { header: 'To', id: 'to', accessorFn: (r) => r.destinationWarehouseId?.name || '-' },
          { header: 'Items', id: 'items', accessorFn: (r) => (r.items || []).map((i) => `${i.productSku} (${i.requestedQty})`).join(', ') },
          { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
          {
            header: 'Workflow',
            id: 'actions',
            cell: ({ row }) => {
              const t = row.original;
              return (
                <div className={styles.actionRow}>
                  {t.status === 'Draft' && <button className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSm}`} onClick={() => doAction(t._id, 'submit')}><Send size={12} /> Submit</button>}
                  {['Draft', 'Submitted'].includes(t.status) && <button className={`${styles.btn} ${styles.btnSuccess} ${styles.btnSm}`} onClick={() => doAction(t._id, 'approve')}><Check size={12} /> Approve</button>}
                  {t.status === 'Approved' && <button className={`${styles.btn} ${styles.btnPrimary} ${styles.btnSm}`} onClick={() => doAction(t._id, 'ship')}><Truck size={12} /> Ship</button>}
                  {t.status === 'In Transit' && <button className={`${styles.btn} ${styles.btnSuccess} ${styles.btnSm}`} onClick={() => doAction(t._id, 'receive')}><PackageCheck size={12} /> Receive</button>}
                </div>
              );
            },
          },
        ]}
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Create Stock Transfer" footer={<><button className={`${styles.btn} ${styles.btnSecondary}`} onClick={() => setOpen(false)}>Cancel</button><button className={`${styles.btn} ${styles.btnPrimary}`} onClick={createTransfer}>Create Draft</button></>}>
        <div className={styles.formGrid}>
          <div className={styles.field}><label className={styles.label}>Source Warehouse</label><select className={styles.select} value={form.sourceWarehouseId} onChange={(e) => setForm((f) => ({ ...f, sourceWarehouseId: e.target.value }))}><option value="">Select</option>{warehouses.map((w) => <option key={w._id} value={w._id}>{w.code} — {w.name}</option>)}</select></div>
          <div className={styles.field}><label className={styles.label}>Destination Warehouse</label><select className={styles.select} value={form.destinationWarehouseId} onChange={(e) => setForm((f) => ({ ...f, destinationWarehouseId: e.target.value }))}><option value="">Select</option>{warehouses.map((w) => <option key={w._id} value={w._id}>{w.code} — {w.name}</option>)}</select></div>
          <div className={styles.field}><label className={styles.label}>Product</label><select className={styles.select} value={form.productId} onChange={(e) => setForm((f) => ({ ...f, productId: e.target.value }))}><option value="">Select</option>{products.map((p) => <option key={p._id} value={p._id}>{p.sku} — {p.name}</option>)}</select></div>
          <div className={styles.field}><label className={styles.label}>Quantity</label><input type="number" className={styles.input} value={form.requestedQty} onChange={(e) => setForm((f) => ({ ...f, requestedQty: e.target.value }))} /></div>
          <div className={styles.field}><label className={styles.label}>Vehicle Number</label><input className={styles.input} value={form.vehicleNumber} onChange={(e) => setForm((f) => ({ ...f, vehicleNumber: e.target.value }))} /></div>
          <div className={styles.field}><label className={styles.label}>Notes</label><input className={styles.input} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} /></div>
        </div>
      </Modal>
    </>
  );
}
