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

export default function PurchaseInvoicesPage() {
  const { showToast } = useToast();
  const [rows, setRows] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [pos, setPos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ vendorId: '', poId: '', vendorInvoiceRef: '', totalAmount: 0, taxTotal: 0, paidAmount: 0, dueDate: '' });

  const load = useCallback(async () => {
    setLoading(true);
    const [r1, r2, r3] = await Promise.all([fetch('/api/purchases/invoices'), fetch('/api/vendors?limit=200'), fetch('/api/purchases/orders?limit=200')]);
    if (r1.ok) setRows((await r1.json()).data?.items || []);
    if (r2.ok) setVendors((await r2.json()).data?.items || []);
    if (r3.ok) setPos((await r3.json()).data?.items || []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    const res = await fetch('/api/purchases/invoices', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
    const j = await res.json();
    if (res.ok) { showToast('success', 'Invoice Recorded', j.data?.invoiceNumber); setOpen(false); load(); }
    else showToast('error', 'Failed', j.error);
  };

  return (
    <>
      <PageHeader title="Purchase Invoices" subtitle="Track supplier bills, tax breakup, due dates, and payment status." actions={<button className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => setOpen(true)}><Plus size={16} /> Record Invoice</button>} />
      <DataTable
        data={rows}
        loading={loading}
        columns={[
          { header: 'Invoice No', accessorKey: 'invoiceNumber', cell: ({ getValue }) => <span className={styles.mono}>{getValue()}</span> },
          { header: 'Vendor Ref', accessorKey: 'vendorInvoiceRef' },
          { header: 'Vendor', id: 'vendor', accessorFn: (r) => r.vendorId?.name || '-' },
          { header: 'PO Ref', id: 'po', accessorFn: (r) => r.poId?.poNumber || '-' },
          { header: 'Total Amount', accessorKey: 'totalAmount', cell: ({ getValue }) => formatCurrency(getValue()) },
          { header: 'Paid', accessorKey: 'paidAmount', cell: ({ getValue }) => formatCurrency(getValue()) },
          { header: 'Status', accessorKey: 'paymentStatus', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
        ]}
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Record Purchase Invoice" footer={<><button className={`${styles.btn} ${styles.btnSecondary}`} onClick={() => setOpen(false)}>Cancel</button><button className={`${styles.btn} ${styles.btnPrimary}`} onClick={save}>Save Invoice</button></>}>
        <div className={styles.formGrid}>
          <div className={styles.field}><label className={styles.label}>Vendor</label><select className={styles.select} value={form.vendorId} onChange={(e) => setForm((f) => ({ ...f, vendorId: e.target.value }))}><option value="">Select</option>{vendors.map((v) => <option key={v._id} value={v._id}>{v.name}</option>)}</select></div>
          <div className={styles.field}><label className={styles.label}>PO Reference</label><select className={styles.select} value={form.poId} onChange={(e) => setForm((f) => ({ ...f, poId: e.target.value }))}><option value="">Optional</option>{pos.map((p) => <option key={p._id} value={p._id}>{p.poNumber}</option>)}</select></div>
          <div className={styles.field}><label className={styles.label}>Vendor Invoice No</label><input className={styles.input} value={form.vendorInvoiceRef} onChange={(e) => setForm((f) => ({ ...f, vendorInvoiceRef: e.target.value }))} /></div>
          <div className={styles.field}><label className={styles.label}>Due Date</label><input type="date" className={styles.input} value={form.dueDate} onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))} /></div>
          <div className={styles.field}><label className={styles.label}>Total Amount (₹)</label><input type="number" className={styles.input} value={form.totalAmount} onChange={(e) => setForm((f) => ({ ...f, totalAmount: Number(e.target.value) }))} /></div>
          <div className={styles.field}><label className={styles.label}>Paid Amount (₹)</label><input type="number" className={styles.input} value={form.paidAmount} onChange={(e) => setForm((f) => ({ ...f, paidAmount: Number(e.target.value) }))} /></div>
        </div>
      </Modal>
    </>
  );
}
