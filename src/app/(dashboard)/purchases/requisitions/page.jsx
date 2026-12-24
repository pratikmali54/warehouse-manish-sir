'use client';

import { useState, useEffect, useCallback } from 'react';
import { Check, Plus, Send, Trash2, X } from 'lucide-react';
import DataTable from '@/components/tables/DataTable';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import Modal from '@/components/modals/Modal';
import { useToast } from '@/components/common/WmsToastContext';
import { formatCurrency } from '@/lib/utilities/api';
import styles from '@/components/layout/wms.module.css';

export default function PurchaseRequisitionsPage() {
  const { showToast } = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({ warehouseId: '', department: 'Operations', priority: 'Normal', purpose: '', requiredDate: '', items: [{ productId: '', quantity: 10, estimatedPrice: 0 }] });

  const load = useCallback(async () => {
    setLoading(true);
    const [prRes, whRes, pRes] = await Promise.all([
      fetch('/api/purchases/requisitions?limit=200'),
      fetch('/api/masters/warehouses?limit=100'),
      fetch('/api/masters/products?limit=200'),
    ]);
    if (prRes.ok) setRows((await prRes.json()).data?.items || []);
    if (whRes.ok) setWarehouses((await whRes.json()).data?.items || []);
    if (pRes.ok) setProducts((await pRes.json()).data?.items || []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleAction = async (id, action) => {
    const res = await fetch(`/api/purchases/requisitions/${id}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    const json = await res.json();
    if (res.ok) {
      showToast('success', `PR ${action}d`, `Status updated to ${json.data?.status}.`);
      load();
    } else {
      showToast('error', 'Action Failed', json.error);
    }
  };

  const handleSave = async (submit = false) => {
    const res = await fetch('/api/purchases/requisitions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        submit,
        items: form.items.filter((i) => i.productId).map((i) => ({ ...i, quantity: Number(i.quantity), estimatedPrice: Number(i.estimatedPrice) })),
      }),
    });
    const json = await res.json();
    if (res.ok) {
      showToast('success', 'PR Created', `Created ${json.data?.prNumber}.`);
      setOpen(false);
      load();
    } else {
      showToast('error', 'Create Failed', json.error);
    }
  };

  const columns = [
    { header: 'PR Number', accessorKey: 'prNumber', cell: ({ getValue }) => <span className={styles.mono}>{getValue()}</span> },
    { header: 'Warehouse', id: 'wh', accessorFn: (r) => r.warehouseId?.name || '-' },
    { header: 'Department', accessorKey: 'department' },
    { header: 'Requested By', accessorKey: 'requestedByName' },
    { header: 'Priority', accessorKey: 'priority', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    { header: 'Items', id: 'count', accessorFn: (r) => (r.items || []).length },
    { header: 'Est. Amount', accessorKey: 'totalEstimatedAmount', cell: ({ getValue }) => formatCurrency(getValue()) },
    { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    {
      header: 'Actions',
      id: 'actions',
      enableSorting: false,
      cell: ({ row }) => {
        const pr = row.original;
        return (
          <div className={styles.actionRow}>
            {pr.status === 'Draft' && (
              <button className={`${styles.btn} ${styles.btnPrimary} ${styles.btnSm}`} onClick={() => handleAction(pr._id, 'submit')}>
                <Send size={12} /> Submit
              </button>
            )}
            {['Submitted', 'Pending Approval'].includes(pr.status) && (
              <>
                <button className={`${styles.btn} ${styles.btnSuccess} ${styles.btnSm}`} onClick={() => handleAction(pr._id, 'approve')}>
                  <Check size={12} /> Approve
                </button>
                <button className={`${styles.btn} ${styles.btnDanger} ${styles.btnSm}`} onClick={() => handleAction(pr._id, 'reject')}>
                  <X size={12} /> Reject
                </button>
              </>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <>
      <PageHeader
        title="Purchase Requisitions (PR)"
        subtitle="Internal procurement requests with approval workflow before RFQ or PO conversion."
        actions={
          <button className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => setOpen(true)}>
            <Plus size={16} /> New PR
          </button>
        }
      />

      <DataTable data={rows} columns={columns} loading={loading} searchPlaceholder="Search PR number or department..." />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Create Purchase Requisition"
        wide
        footer={
          <>
            <button className={`${styles.btn} ${styles.btnSecondary}`} onClick={() => setOpen(false)}>Cancel</button>
            <button className={`${styles.btn} ${styles.btnSecondary}`} onClick={() => handleSave(false)}>Save Draft</button>
            <button className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => handleSave(true)}>Submit for Approval</button>
          </>
        }
      >
        <div className={styles.formGrid3}>
          <div className={styles.field}>
            <label className={styles.label}>Warehouse <span className={styles.required}>*</span></label>
            <select className={styles.select} value={form.warehouseId} onChange={(e) => setForm((f) => ({ ...f, warehouseId: e.target.value }))}>
              <option value="">Select Warehouse</option>
              {warehouses.map((w) => <option key={w._id} value={w._id}>{w.code} — {w.name}</option>)}
            </select>
          </div>
          <div className={styles.field}>
            <label className={styles.label}>Department</label>
            <input className={styles.input} value={form.department} onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))} />
          </div>
          <div className={styles.field}>
            <label className={styles.label}>Priority</label>
            <select className={styles.select} value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}>
              {['Low', 'Normal', 'High', 'Urgent'].map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
          <div className={styles.field}>
            <label className={styles.label}>Required By Date</label>
            <input type="date" className={styles.input} value={form.requiredDate} onChange={(e) => setForm((f) => ({ ...f, requiredDate: e.target.value }))} />
          </div>
          <div className={`${styles.field} ${styles.formFull}`}>
            <label className={styles.label}>Purpose / Justification</label>
            <input className={styles.input} value={form.purpose} onChange={(e) => setForm((f) => ({ ...f, purpose: e.target.value }))} placeholder="Replenish safety stock for Q1" />
          </div>
        </div>

        <div className={styles.lineItemsBox}>
          <div className={styles.lineItemsHeader}>
            <span>Requisition Items</span>
            <button
              type="button"
              className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSm}`}
              onClick={() => setForm((f) => ({ ...f, items: [...f.items, { productId: '', quantity: 10, estimatedPrice: 0 }] }))}
            >
              <Plus size={12} /> Add Line
            </button>
          </div>
          {form.items.map((item, idx) => (
            <div key={idx} className={styles.lineItemRow} style={{ gridTemplateColumns: '2fr 1fr 1fr auto' }}>
              <select
                className={styles.select}
                value={item.productId}
                onChange={(e) => {
                  const prod = products.find((p) => p._id === e.target.value);
                  setForm((f) => {
                    const next = [...f.items];
                    next[idx] = { ...next[idx], productId: e.target.value, estimatedPrice: prod?.purchasePrice || 0 };
                    return { ...f, items: next };
                  });
                }}
              >
                <option value="">Select Product</option>
                {products.map((p) => <option key={p._id} value={p._id}>{p.sku} — {p.name}</option>)}
              </select>
              <input
                type="number"
                className={styles.input}
                placeholder="Qty"
                value={item.quantity}
                onChange={(e) => setForm((f) => { const n = [...f.items]; n[idx] = { ...n[idx], quantity: e.target.value }; return { ...f, items: n }; })}
              />
              <input
                type="number"
                className={styles.input}
                placeholder="Est. Price"
                value={item.estimatedPrice}
                onChange={(e) => setForm((f) => { const n = [...f.items]; n[idx] = { ...n[idx], estimatedPrice: e.target.value }; return { ...f, items: n }; })}
              />
              <button
                type="button"
                className={`${styles.btn} ${styles.btnDanger} ${styles.btnSm}`}
                onClick={() => setForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== idx) }))}
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
      </Modal>
    </>
  );
}
