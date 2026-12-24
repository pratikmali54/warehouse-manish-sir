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

export default function RfqsPage() {
  const { showToast } = useToast();
  const [rfqs, setRfqs] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [products, setProducts] = useState([]);
  const [tab, setTab] = useState('rfqs');
  const [loading, setLoading] = useState(true);
  const [rfqOpen, setRfqOpen] = useState(false);
  const [qOpen, setQOpen] = useState(false);
  const [rfqForm, setRfqForm] = useState({ warehouseId: '', productId: '', quantity: 50, remarks: '' });
  const [qForm, setQForm] = useState({ rfqId: '', vendorId: '', productId: '', quotedQty: 50, unitPrice: 0, deliveryLeadTimeDays: 7 });

  const load = useCallback(async () => {
    setLoading(true);
    const [r1, r2, r3, r4, r5] = await Promise.all([
      fetch('/api/purchases/rfqs'),
      fetch('/api/purchases/quotations'),
      fetch('/api/masters/warehouses?limit=100'),
      fetch('/api/vendors?limit=100'),
      fetch('/api/masters/products?limit=200'),
    ]);
    if (r1.ok) setRfqs((await r1.json()).data?.items || []);
    if (r2.ok) setQuotes((await r2.json()).data?.items || []);
    if (r3.ok) setWarehouses((await r3.json()).data?.items || []);
    if (r4.ok) setVendors((await r4.json()).data?.items || []);
    if (r5.ok) setProducts((await r5.json()).data?.items || []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const createRfq = async () => {
    const res = await fetch('/api/purchases/rfqs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        warehouseId: rfqForm.warehouseId,
        remarks: rfqForm.remarks,
        items: [{ productId: rfqForm.productId, quantity: Number(rfqForm.quantity) }],
      }),
    });
    const j = await res.json();
    if (res.ok) { showToast('success', 'RFQ Created', j.data?.rfqNumber); setRfqOpen(false); load(); }
    else showToast('error', 'Failed', j.error);
  };

  const createQuote = async () => {
    const res = await fetch('/api/purchases/quotations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rfqId: qForm.rfqId,
        vendorId: qForm.vendorId,
        deliveryLeadTimeDays: Number(qForm.deliveryLeadTimeDays),
        items: [{ productId: qForm.productId, quotedQty: Number(qForm.quotedQty), unitPrice: Number(qForm.unitPrice), taxPercent: 18 }],
      }),
    });
    const j = await res.json();
    if (res.ok) { showToast('success', 'Quotation Recorded', j.data?.quotationNumber); setQOpen(false); load(); }
    else showToast('error', 'Failed', j.error);
  };

  return (
    <>
      <PageHeader
        title="RFQs & Vendor Quotations"
        subtitle="Issue RFQs, record supplier quotes, and compare prices and lead times side by side."
        actions={
          <>
            <button className={`${styles.btn} ${styles.btnSecondary}`} onClick={() => setQOpen(true)}><Plus size={15} /> Record Quote</button>
            <button className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => setRfqOpen(true)}><Plus size={15} /> New RFQ</button>
          </>
        }
      />

      <div className={styles.tabs}>
        <button className={`${styles.tabBtn} ${tab === 'rfqs' ? styles.tabBtnActive : ''}`} onClick={() => setTab('rfqs')}>RFQs ({rfqs.length})</button>
        <button className={`${styles.tabBtn} ${tab === 'quotes' ? styles.tabBtnActive : ''}`} onClick={() => setTab('quotes')}>Quotation Comparison ({quotes.length})</button>
      </div>

      {tab === 'rfqs' ? (
        <DataTable
          data={rfqs}
          loading={loading}
          columns={[
            { header: 'RFQ No', accessorKey: 'rfqNumber', cell: ({ getValue }) => <span className={styles.mono}>{getValue()}</span> },
            { header: 'Warehouse', id: 'wh', accessorFn: (r) => r.warehouseId?.name || '-' },
            { header: 'Items', id: 'items', accessorFn: (r) => (r.items || []).length },
            { header: 'Remarks', accessorKey: 'remarks' },
            { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
          ]}
        />
      ) : (
        <DataTable
          data={quotes}
          loading={loading}
          columns={[
            { header: 'Quote No', accessorKey: 'quotationNumber', cell: ({ getValue }) => <span className={styles.mono}>{getValue()}</span> },
            { header: 'RFQ', id: 'rfq', accessorFn: (r) => r.rfqId?.rfqNumber || '-' },
            { header: 'Vendor', id: 'vendor', accessorFn: (r) => r.vendorId?.name || '-' },
            { header: 'Lead Time', accessorKey: 'deliveryLeadTimeDays', cell: ({ getValue }) => `${getValue()} days` },
            { header: 'Subtotal', accessorKey: 'subtotal', cell: ({ getValue }) => formatCurrency(getValue()) },
            { header: 'Grand Total', accessorKey: 'grandTotal', cell: ({ getValue }) => <strong>{formatCurrency(getValue())}</strong> },
            { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
          ]}
        />
      )}

      <Modal open={rfqOpen} onClose={() => setRfqOpen(false)} title="Create RFQ" footer={<><button className={`${styles.btn} ${styles.btnSecondary}`} onClick={() => setRfqOpen(false)}>Cancel</button><button className={`${styles.btn} ${styles.btnPrimary}`} onClick={createRfq}>Create RFQ</button></>}>
        <div className={styles.formGrid}>
          <div className={styles.field}><label className={styles.label}>Warehouse</label><select className={styles.select} value={rfqForm.warehouseId} onChange={(e) => setRfqForm((f) => ({ ...f, warehouseId: e.target.value }))}><option value="">Select</option>{warehouses.map((w) => <option key={w._id} value={w._id}>{w.name}</option>)}</select></div>
          <div className={styles.field}><label className={styles.label}>Product</label><select className={styles.select} value={rfqForm.productId} onChange={(e) => setRfqForm((f) => ({ ...f, productId: e.target.value }))}><option value="">Select</option>{products.map((p) => <option key={p._id} value={p._id}>{p.sku} — {p.name}</option>)}</select></div>
          <div className={styles.field}><label className={styles.label}>Quantity</label><input type="number" className={styles.input} value={rfqForm.quantity} onChange={(e) => setRfqForm((f) => ({ ...f, quantity: e.target.value }))} /></div>
          <div className={`${styles.field} ${styles.formFull}`}><label className={styles.label}>Remarks</label><textarea className={styles.textarea} value={rfqForm.remarks} onChange={(e) => setRfqForm((f) => ({ ...f, remarks: e.target.value }))} /></div>
        </div>
      </Modal>

      <Modal open={qOpen} onClose={() => setQOpen(false)} title="Record Vendor Quotation" footer={<><button className={`${styles.btn} ${styles.btnSecondary}`} onClick={() => setQOpen(false)}>Cancel</button><button className={`${styles.btn} ${styles.btnPrimary}`} onClick={createQuote}>Save Quotation</button></>}>
        <div className={styles.formGrid}>
          <div className={styles.field}><label className={styles.label}>RFQ</label><select className={styles.select} value={qForm.rfqId} onChange={(e) => setQForm((f) => ({ ...f, rfqId: e.target.value }))}><option value="">Select</option>{rfqs.map((r) => <option key={r._id} value={r._id}>{r.rfqNumber}</option>)}</select></div>
          <div className={styles.field}><label className={styles.label}>Vendor</label><select className={styles.select} value={qForm.vendorId} onChange={(e) => setQForm((f) => ({ ...f, vendorId: e.target.value }))}><option value="">Select</option>{vendors.map((v) => <option key={v._id} value={v._id}>{v.name}</option>)}</select></div>
          <div className={styles.field}><label className={styles.label}>Product</label><select className={styles.select} value={qForm.productId} onChange={(e) => setQForm((f) => ({ ...f, productId: e.target.value }))}><option value="">Select</option>{products.map((p) => <option key={p._id} value={p._id}>{p.sku} — {p.name}</option>)}</select></div>
          <div className={styles.field}><label className={styles.label}>Quoted Qty</label><input type="number" className={styles.input} value={qForm.quotedQty} onChange={(e) => setQForm((f) => ({ ...f, quotedQty: e.target.value }))} /></div>
          <div className={styles.field}><label className={styles.label}>Unit Price (₹)</label><input type="number" className={styles.input} value={qForm.unitPrice} onChange={(e) => setQForm((f) => ({ ...f, unitPrice: e.target.value }))} /></div>
          <div className={styles.field}><label className={styles.label}>Lead Time (Days)</label><input type="number" className={styles.input} value={qForm.deliveryLeadTimeDays} onChange={(e) => setQForm((f) => ({ ...f, deliveryLeadTimeDays: e.target.value }))} /></div>
        </div>
      </Modal>
    </>
  );
}
