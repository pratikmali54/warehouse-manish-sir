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

export default function PurchaseReturnsPage() {
  const { showToast } = useToast();
  const [rows, setRows] = useState([]);
  const [grns, setGrns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ grnId: '', productId: '', returnQty: 1, reason: '' });

  const load = useCallback(async () => {
    setLoading(true);
    const [r1, r2] = await Promise.all([fetch('/api/purchases/returns'), fetch('/api/purchases/grns?status=Posted&limit=100')]);
    if (r1.ok) setRows((await r1.json()).data?.items || []);
    if (r2.ok) setGrns((await r2.json()).data?.items || []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const selectedGrn = grns.find((g) => g._id === form.grnId);

  const save = async () => {
    if (!selectedGrn) return;
    const line = selectedGrn.items.find((i) => String(i.productId) === String(form.productId));
    const res = await fetch('/api/purchases/returns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        vendorId: selectedGrn.vendorId?._id || selectedGrn.vendorId,
        warehouseId: selectedGrn.warehouseId?._id || selectedGrn.warehouseId,
        grnId: selectedGrn._id,
        reason: form.reason,
        postImmediately: true,
        items: [{ productId: form.productId, productName: line?.productName || '', returnQty: Number(form.returnQty), unitPrice: line?.unitPrice || 0, reason: form.reason }],
      }),
    });
    const j = await res.json();
    if (res.ok) { showToast('success', 'Return Posted', j.data?.returnNumber); setOpen(false); load(); }
    else showToast('error', 'Failed', j.error);
  };

  return (
    <>
      <PageHeader title="Purchase Returns" subtitle="Return defective or excess items against posted GRNs and update stock ledger." actions={<button className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => setOpen(true)}><Plus size={16} /> New Return</button>} />
      <DataTable
        data={rows}
        loading={loading}
        columns={[
          { header: 'Return No', accessorKey: 'returnNumber', cell: ({ getValue }) => <span className={styles.mono}>{getValue()}</span> },
          { header: 'GRN Ref', id: 'grn', accessorFn: (r) => r.grnId?.grnNumber || '-' },
          { header: 'Vendor', id: 'vendor', accessorFn: (r) => r.vendorId?.name || '-' },
          { header: 'Reason', accessorKey: 'reason' },
          { header: 'Total Amount', accessorKey: 'totalAmount', cell: ({ getValue }) => formatCurrency(getValue()) },
          { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
        ]}
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Create Purchase Return" footer={<><button className={`${styles.btn} ${styles.btnSecondary}`} onClick={() => setOpen(false)}>Cancel</button><button className={`${styles.btn} ${styles.btnPrimary}`} onClick={save}>Post Return</button></>}>
        <div className={styles.formGrid}>
          <div className={styles.field}><label className={styles.label}>Posted GRN</label><select className={styles.select} value={form.grnId} onChange={(e) => setForm((f) => ({ ...f, grnId: e.target.value, productId: '' }))}><option value="">Select GRN</option>{grns.map((g) => <option key={g._id} value={g._id}>{g.grnNumber} — {g.vendorId?.name}</option>)}</select></div>
          <div className={styles.field}><label className={styles.label}>Product</label><select className={styles.select} value={form.productId} onChange={(e) => setForm((f) => ({ ...f, productId: e.target.value }))}><option value="">Select Product</option>{(selectedGrn?.items || []).map((i) => <option key={i.productId} value={i.productId}>{i.productSku} (Accepted: {i.acceptedQty})</option>)}</select></div>
          <div className={styles.field}><label className={styles.label}>Return Qty</label><input type="number" className={styles.input} value={form.returnQty} onChange={(e) => setForm((f) => ({ ...f, returnQty: e.target.value }))} /></div>
          <div className={styles.field}><label className={styles.label}>Reason</label><input className={styles.input} value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))} placeholder="Quality mismatch" /></div>
        </div>
      </Modal>
    </>
  );
}
