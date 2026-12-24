'use client';

import { useState, useEffect, useCallback } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import DataTable from '@/components/tables/DataTable';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import Modal from '@/components/modals/Modal';
import { useToast } from '@/components/common/WmsToastContext';
import { formatCurrency } from '@/lib/utilities/api';
import styles from '@/components/layout/wms.module.css';

export default function SalesOrdersPage() {
  const { showToast } = useToast();
  const [rows, setRows] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    customerId: '',
    warehouseId: '',
    requiredDeliveryDate: '',
    allowBackorder: false,
    notes: '',
    items: [{ productId: '', quantity: 5, unitPrice: 0, discountPercent: 0, taxPercent: 18 }],
  });

  const load = useCallback(async () => {
    setLoading(true);
    const [sR, cR, wR, pR] = await Promise.all([
      fetch('/api/sales/orders?limit=200'),
      fetch('/api/masters/customers?limit=200'),
      fetch('/api/masters/warehouses?limit=100'),
      fetch('/api/masters/products?limit=200'),
    ]);
    if (sR.ok) setRows((await sR.json()).data?.items || []);
    if (cR.ok) setCustomers((await cR.json()).data?.items || []);
    if (wR.ok) setWarehouses((await wR.json()).data?.items || []);
    if (pR.ok) setProducts((await pR.json()).data?.items || []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const createOrder = async (submit = false) => {
    const res = await fetch('/api/sales/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        submit,
        items: form.items.filter((i) => i.productId).map((i) => ({ ...i, quantity: Number(i.quantity), unitPrice: Number(i.unitPrice), discountPercent: Number(i.discountPercent || 0), taxPercent: Number(i.taxPercent || 0) })),
      }),
    });
    const j = await res.json();
    if (res.ok) { showToast('success', 'Sales Order Created', j.data?.soNumber); setOpen(false); load(); }
    else showToast('error', 'Failed', j.error);
  };

  const doAction = async (id, action) => {
    const res = await fetch(`/api/sales/orders/${id}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    const j = await res.json();
    if (res.ok) {
      showToast('success', 'Order Updated', action === 'reserve' ? 'Stock reserved successfully.' : action === 'cancel' ? `Cancelled (released ${j.data?.releasedQty || 0} units).` : 'Status updated.');
      load();
    } else showToast('error', 'Action Failed', j.error);
  };

  return (
    <>
      <PageHeader title="Sales Orders (SO)" subtitle="Manage customer orders, availability checks, stock reservations, backorders, and cancellations." actions={<button className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => setOpen(true)}><Plus size={16} /> New Sales Order</button>} />
      <DataTable
        data={rows}
        loading={loading}
        searchPlaceholder="Search SO number..."
        columns={[
          { header: 'SO Number', accessorKey: 'soNumber', cell: ({ getValue }) => <span className={styles.mono}>{getValue()}</span> },
          { header: 'Customer', id: 'cust', accessorFn: (r) => r.customerId?.name || '-' },
          { header: 'Warehouse', id: 'wh', accessorFn: (r) => r.warehouseId?.name || '-' },
          { header: 'Items', id: 'items', accessorFn: (r) => (r.items || []).length },
          { header: 'Grand Total', accessorKey: 'grandTotal', cell: ({ getValue }) => <strong>{formatCurrency(getValue())}</strong> },
          { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
          {
            header: 'Workflow',
            id: 'actions',
            cell: ({ row }) => {
              const so = row.original;
              return (
                <div className={styles.actionRow}>
                  {['Draft', 'Submitted', 'Pending Approval', 'Approved'].includes(so.status) && (
                    <button className={`${styles.btn} ${styles.btnSuccess} ${styles.btnSm}`} onClick={() => doAction(so._id, 'reserve')}>
                      <Check size={12} /> Approve & Reserve
                    </button>
                  )}
                  {['Draft', 'Submitted', 'Pending Approval', 'Approved', 'Reserved'].includes(so.status) && (
                    <button className={`${styles.btn} ${styles.btnDanger} ${styles.btnSm}`} onClick={() => doAction(so._id, 'cancel')}>
                      <X size={12} />
                    </button>
                  )}
                </div>
              );
            },
          },
        ]}
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Create Sales Order" wide footer={<><button className={`${styles.btn} ${styles.btnSecondary}`} onClick={() => setOpen(false)}>Cancel</button><button className={`${styles.btn} ${styles.btnSecondary}`} onClick={() => createOrder(false)}>Save Draft</button><button className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => createOrder(true)}>Submit Order</button></>}>
        <div className={styles.formGrid3}>
          <div className={styles.field}><label className={styles.label}>Customer <span className={styles.required}>*</span></label><select className={styles.select} value={form.customerId} onChange={(e) => setForm((f) => ({ ...f, customerId: e.target.value }))}><option value="">Select</option>{customers.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></div>
          <div className={styles.field}><label className={styles.label}>Warehouse <span className={styles.required}>*</span></label><select className={styles.select} value={form.warehouseId} onChange={(e) => setForm((f) => ({ ...f, warehouseId: e.target.value }))}><option value="">Select</option>{warehouses.map((w) => <option key={w._id} value={w._id}>{w.code} — {w.name}</option>)}</select></div>
          <div className={styles.field}><label className={styles.label}>Delivery Date</label><input type="date" className={styles.input} value={form.requiredDeliveryDate} onChange={(e) => setForm((f) => ({ ...f, requiredDeliveryDate: e.target.value }))} /></div>
        </div>
        <label className={styles.checkboxRow}>
          <input type="checkbox" checked={form.allowBackorder} onChange={(e) => setForm((f) => ({ ...f, allowBackorder: e.target.checked }))} />
          <span>Allow backorder if warehouse stock is insufficient</span>
        </label>
        <div className={styles.lineItemsBox}>
          <div className={styles.lineItemsHeader}>
            <span>Order Items</span>
            <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSm}`} onClick={() => setForm((f) => ({ ...f, items: [...f.items, { productId: '', quantity: 5, unitPrice: 0, discountPercent: 0, taxPercent: 18 }] }))}><Plus size={12} /> Add Line</button>
          </div>
          {form.items.map((item, idx) => (
            <div key={idx} className={styles.lineItemRow} style={{ gridTemplateColumns: '2fr 0.8fr 1fr 0.7fr auto' }}>
              <select className={styles.select} value={item.productId} onChange={(e) => { const p = products.find((x) => x._id === e.target.value); setForm((f) => { const n = [...f.items]; n[idx] = { ...n[idx], productId: e.target.value, unitPrice: p?.sellingPrice || 0 }; return { ...f, items: n }; }); }}><option value="">Product</option>{products.map((p) => <option key={p._id} value={p._id}>{p.sku} — {p.name}</option>)}</select>
              <input type="number" className={styles.input} placeholder="Qty" value={item.quantity} onChange={(e) => setForm((f) => { const n = [...f.items]; n[idx].quantity = e.target.value; return { ...f, items: n }; })} />
              <input type="number" className={styles.input} placeholder="Price" value={item.unitPrice} onChange={(e) => setForm((f) => { const n = [...f.items]; n[idx].unitPrice = e.target.value; return { ...f, items: n }; })} />
              <input type="number" className={styles.input} placeholder="Tax%" value={item.taxPercent} onChange={(e) => setForm((f) => { const n = [...f.items]; n[idx].taxPercent = e.target.value; return { ...f, items: n }; })} />
              <button type="button" className={`${styles.btn} ${styles.btnDanger} ${styles.btnSm}`} onClick={() => setForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== idx) }))}><Trash2 size={13} /></button>
            </div>
          ))}
        </div>
      </Modal>
    </>
  );
}
