'use client';

import { useState, useEffect, useCallback } from 'react';
import { Check, PackageCheck, Plus, Truck } from 'lucide-react';
import DataTable from '@/components/tables/DataTable';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import Modal from '@/components/modals/Modal';
import { useToast } from '@/components/common/WmsToastContext';
import styles from '@/components/layout/wms.module.css';

export default function DispatchPage() {
  const { showToast } = useToast();
  const [rows, setRows] = useState([]);
  const [orders, setOrders] = useState([]);
  const [transporters, setTransporters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ salesOrderId: '', transporterId: '', vehicleNumber: '', driverName: '', trackingNumber: '', items: [] });

  const load = useCallback(async () => {
    setLoading(true);
    const [dR, oR, tR] = await Promise.all([
      fetch('/api/dispatch?limit=200'),
      fetch('/api/sales/orders?limit=200'),
      fetch('/api/masters/transporters?limit=100'),
    ]);
    if (dR.ok) setRows((await dR.json()).data?.items || []);
    if (oR.ok) {
      const all = (await oR.json()).data?.items || [];
      setOrders(all.filter((o) => ['Approved', 'Reserved', 'Released', 'Partially Dispatched'].includes(o.status)));
    }
    if (tR.ok) setTransporters((await tR.json()).data?.items || []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const onSelectOrder = (salesOrderId) => {
    const so = orders.find((o) => o._id === salesOrderId);
    setForm((f) => ({
      ...f,
      salesOrderId,
      items: (so?.items || [])
        .filter((i) => i.quantity - (i.dispatchedQty || 0) > 0)
        .map((i) => ({
          productId: i.productId,
          productSku: i.productSku,
          remaining: i.quantity - (i.dispatchedQty || 0),
          dispatchQty: i.quantity - (i.dispatchedQty || 0),
        })),
    }));
  };

  const createDispatch = async () => {
    const res = await fetch('/api/dispatch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        items: form.items.map((i) => ({ productId: i.productId, dispatchQty: Number(i.dispatchQty) })),
      }),
    });
    const j = await res.json();
    if (res.ok) { showToast('success', 'Dispatch Requested', j.data?.dispatchNumber); setOpen(false); load(); }
    else showToast('error', 'Failed', j.error);
  };

  const doAction = async (id, action) => {
    const res = await fetch(`/api/dispatch/${id}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    const j = await res.json();
    if (res.ok) { showToast('success', `Dispatch ${action}ed`, `Updated successfully.`); load(); }
    else showToast('error', 'Action Failed', j.error);
  };

  return (
    <>
      <PageHeader title="Dispatch & Shipments" subtitle="Approve, pick, pack, issue delivery challans, ship partial/full orders, and confirm delivery." actions={<button className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => setOpen(true)}><Plus size={16} /> New Dispatch Request</button>} />
      <DataTable
        data={rows}
        loading={loading}
        searchPlaceholder="Search dispatch, SO, or challan..."
        columns={[
          { header: 'Dispatch No', accessorKey: 'dispatchNumber', cell: ({ getValue }) => <span className={styles.mono}>{getValue()}</span> },
          { header: 'Challan', accessorKey: 'challanNumber', cell: ({ getValue }) => getValue() || '-' },
          { header: 'SO Ref', accessorKey: 'salesOrderNumber' },
          { header: 'Customer', id: 'cust', accessorFn: (r) => r.customerId?.name || '-' },
          { header: 'Transporter', accessorKey: 'transporterName', cell: ({ getValue }) => getValue() || '-' },
          { header: 'Vehicle', accessorKey: 'vehicleNumber', cell: ({ getValue }) => getValue() || '-' },
          { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
          {
            header: 'Workflow',
            id: 'actions',
            cell: ({ row }) => {
              const d = row.original;
              return (
                <div className={styles.actionRow}>
                  {d.status === 'Requested' && <button className={`${styles.btn} ${styles.btnSuccess} ${styles.btnSm}`} onClick={() => doAction(d._id, 'approve')}><Check size={12} /> Approve</button>}
                  {d.status === 'Approved' && <button className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSm}`} onClick={() => doAction(d._id, 'pick')}>Pick</button>}
                  {d.status === 'Picked' && <button className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSm}`} onClick={() => doAction(d._id, 'pack')}>Pack</button>}
                  {['Approved', 'Picked', 'Packed', 'Ready to Ship'].includes(d.status) && (
                    <button className={`${styles.btn} ${styles.btnPrimary} ${styles.btnSm}`} onClick={() => doAction(d._id, 'ship')}><Truck size={12} /> Ship</button>
                  )}
                  {['Dispatched', 'In Transit'].includes(d.status) && (
                    <button className={`${styles.btn} ${styles.btnSuccess} ${styles.btnSm}`} onClick={() => doAction(d._id, 'deliver')}><PackageCheck size={12} /> Deliver</button>
                  )}
                </div>
              );
            },
          },
        ]}
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Create Dispatch Request" wide footer={<><button className={`${styles.btn} ${styles.btnSecondary}`} onClick={() => setOpen(false)}>Cancel</button><button className={`${styles.btn} ${styles.btnPrimary}`} onClick={createDispatch}>Create Dispatch</button></>}>
        <div className={styles.formGrid}>
          <div className={styles.field}><label className={styles.label}>Sales Order</label><select className={styles.select} value={form.salesOrderId} onChange={(e) => onSelectOrder(e.target.value)}><option value="">Select Reserved SO</option>{orders.map((o) => <option key={o._id} value={o._id}>{o.soNumber} — {o.customerId?.name}</option>)}</select></div>
          <div className={styles.field}><label className={styles.label}>Transporter</label><select className={styles.select} value={form.transporterId} onChange={(e) => setForm((f) => ({ ...f, transporterId: e.target.value }))}><option value="">Select</option>{transporters.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}</select></div>
          <div className={styles.field}><label className={styles.label}>Vehicle Number</label><input className={styles.input} value={form.vehicleNumber} onChange={(e) => setForm((f) => ({ ...f, vehicleNumber: e.target.value }))} placeholder="MH-04-AB-1234" /></div>
          <div className={styles.field}><label className={styles.label}>Driver Name</label><input className={styles.input} value={form.driverName} onChange={(e) => setForm((f) => ({ ...f, driverName: e.target.value }))} /></div>
          <div className={styles.field}><label className={styles.label}>LR / Tracking Number</label><input className={styles.input} value={form.trackingNumber} onChange={(e) => setForm((f) => ({ ...f, trackingNumber: e.target.value }))} /></div>
        </div>
        {form.items.length > 0 && (
          <div className={styles.lineItemsBox}>
            <div className={styles.lineItemsHeader}><span>Dispatch Quantities (Supports Partial Dispatch)</span></div>
            {form.items.map((item, idx) => (
              <div key={idx} className={styles.lineItemRow} style={{ gridTemplateColumns: '2fr 1fr 1fr' }}>
                <span className={styles.mono}>{item.productSku}</span>
                <span className={styles.muted}>Unshipped: {item.remaining}</span>
                <input type="number" className={styles.input} max={item.remaining} value={item.dispatchQty} onChange={(e) => setForm((f) => { const n = [...f.items]; n[idx].dispatchQty = e.target.value; return { ...f, items: n }; })} />
              </div>
            ))}
          </div>
        )}
      </Modal>
    </>
  );
}
