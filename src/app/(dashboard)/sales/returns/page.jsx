'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus } from 'lucide-react';
import DataTable from '@/components/tables/DataTable';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import Modal from '@/components/modals/Modal';
import { useToast } from '@/components/common/WmsToastContext';
import { formatCurrency } from '@/lib/utilities/api';
import styles from '@/components/layout/wms.module.css';

export default function SalesReturnsPage() {
  const { showToast } = useToast();
  const [rows, setRows] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ salesOrderId: '', productId: '', receivedQty: 1, acceptedQty: 1, damagedQty: 0, reason: '' });

  const load = useCallback(async () => {
    setLoading(true);
    const [r1, r2] = await Promise.all([fetch('/api/sales/returns'), fetch('/api/sales/orders?limit=100')]);
    if (r1.ok) setRows((await r1.json()).data?.items || []);
    if (r2.ok) setOrders((await r2.json()).data?.items || []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const so = orders.find((o) => o._id === form.salesOrderId);

  const save = async () => {
    if (!so) return;
    const line = so.items.find((i) => String(i.productId) === String(form.productId));
    const res = await fetch('/api/sales/returns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerId: so.customerId?._id || so.customerId,
        warehouseId: so.warehouseId?._id || so.warehouseId,
        salesOrderId: so._id,
        reason: form.reason,
        postImmediately: true,
        items: [{
          productId: form.productId,
          productName: line?.productName || '',
          receivedQty: Number(form.receivedQty),
          acceptedQty: Number(form.acceptedQty),
          damagedQty: Number(form.damagedQty),
          unitPrice: line?.unitPrice || 0,
          reason: form.reason,
        }],
      }),
    });
    const j = await res.json();
    if (res.ok) { showToast('success', 'Sales Return Posted', j.data?.returnNumber); setOpen(false); load(); }
    else showToast('error', 'Failed', j.error);
  };

  return (
    <>
      <PageHeader title="Sales Returns" subtitle="Process customer returns into available inventory or damaged quarantine." actions={<button className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => setOpen(true)}><Plus size={16} /> New Return</button>} />
      <DataTable
        data={rows}
        loading={loading}
        columns={[
          { header: 'Return No', accessorKey: 'returnNumber', cell: ({ getValue }) => <span className={styles.mono}>{getValue()}</span> },
          { header: 'SO Ref', id: 'so', accessorFn: (r) => r.salesOrderId?.soNumber || '-' },
          { header: 'Customer', id: 'cust', accessorFn: (r) => r.customerId?.name || '-' },
          { header: 'Reason', accessorKey: 'reason' },
          { header: 'Total Amount', accessorKey: 'totalAmount', cell: ({ getValue }) => formatCurrency(getValue()) },
          { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
        ]}
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Record Sales Return" footer={<><button className={`${styles.btn} ${styles.btnSecondary}`} onClick={() => setOpen(false)}>Cancel</button><button className={`${styles.btn} ${styles.btnPrimary}`} onClick={save}>Post Return</button></>}>
        <div className={styles.formGrid}>
          <div className={styles.field}><label className={styles.label}>Sales Order</label><select className={styles.select} value={form.salesOrderId} onChange={(e) => setForm((f) => ({ ...f, salesOrderId: e.target.value, productId: '' }))}><option value="">Select</option>{orders.map((o) => <option key={o._id} value={o._id}>{o.soNumber} — {o.customerId?.name}</option>)}</select></div>
          <div className={styles.field}><label className={styles.label}>Product</label><select className={styles.select} value={form.productId} onChange={(e) => setForm((f) => ({ ...f, productId: e.target.value }))}><option value="">Select</option>{(so?.items || []).map((i) => <option key={i.productId} value={i.productId}>{i.productSku} — {i.productName}</option>)}</select></div>
          <div className={styles.field}><label className={styles.label}>Received Qty</label><input type="number" className={styles.input} value={form.receivedQty} onChange={(e) => setForm((f) => ({ ...f, receivedQty: e.target.value }))} /></div>
          <div className={styles.field}><label className={styles.label}>Accepted (to Stock)</label><input type="number" className={styles.input} value={form.acceptedQty} onChange={(e) => setForm((f) => ({ ...f, acceptedQty: e.target.value }))} /></div>
          <div className={styles.field}><label className={styles.label}>Damaged (to Quarantine)</label><input type="number" className={styles.input} value={form.damagedQty} onChange={(e) => setForm((f) => ({ ...f, damagedQty: e.target.value }))} /></div>
          <div className={styles.field}><label className={styles.label}>Reason</label><input className={styles.input} value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))} /></div>
        </div>
      </Modal>
    </>
  );
}
