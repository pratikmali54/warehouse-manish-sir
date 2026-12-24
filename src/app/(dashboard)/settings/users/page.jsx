'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, Power } from 'lucide-react';
import DataTable from '@/components/tables/DataTable';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import Modal from '@/components/modals/Modal';
import { useToast } from '@/components/common/WmsToastContext';
import styles from '@/components/layout/wms.module.css';

export default function UsersPage() {
  const { showToast } = useToast();
  const [rows, setRows] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', roleId: '', department: 'Operations', phone: '' });

  const load = useCallback(async () => {
    setLoading(true);
    const [uR, rR] = await Promise.all([fetch('/api/users?limit=200'), fetch('/api/roles')]);
    if (uR.ok) setRows((await uR.json()).data?.items || []);
    if (rR.ok) setRoles((await rR.json()).data?.items || []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const create = async () => {
    const res = await fetch('/api/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
    const j = await res.json();
    if (res.ok) { showToast('success', 'User Created', j.data?.email); setOpen(false); load(); }
    else showToast('error', 'Failed', j.error);
  };

  const toggle = async (u) => {
    const next = u.status === 'Active' ? 'Inactive' : 'Active';
    const res = await fetch(`/api/users/${u._id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: next }) });
    if (res.ok) { showToast('success', `User ${next}`, u.email); load(); }
  };

  return (
    <>
      <PageHeader title="Users & Access" subtitle="Manage enterprise accounts, role assignments, and activation status." actions={<button className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => setOpen(true)}><Plus size={16} /> Add User</button>} />
      <DataTable
        data={rows}
        loading={loading}
        columns={[
          { header: 'Name', accessorKey: 'name' },
          { header: 'Email', accessorKey: 'email' },
          { header: 'Role', id: 'role', accessorFn: (r) => r.roleId?.name || r.roleCode },
          { header: 'Department', accessorKey: 'department' },
          { header: 'Last Login', accessorKey: 'lastLoginAt', cell: ({ getValue }) => (getValue() ? new Date(getValue()).toLocaleString('en-IN') : 'Never') },
          { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
          {
            header: 'Action',
            id: 'act',
            cell: ({ row }) => (
              <button className={`${styles.btn} ${row.original.status === 'Active' ? styles.btnDanger : styles.btnSuccess} ${styles.btnSm}`} onClick={() => toggle(row.original)}>
                <Power size={12} /> {row.original.status === 'Active' ? 'Deactivate' : 'Activate'}
              </button>
            ),
          },
        ]}
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Create User Account" footer={<><button className={`${styles.btn} ${styles.btnSecondary}`} onClick={() => setOpen(false)}>Cancel</button><button className={`${styles.btn} ${styles.btnPrimary}`} onClick={create}>Create User</button></>}>
        <div className={styles.formGrid}>
          <div className={styles.field}><label className={styles.label}>Full Name</label><input className={styles.input} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /></div>
          <div className={styles.field}><label className={styles.label}>Email</label><input type="email" className={styles.input} value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} /></div>
          <div className={styles.field}><label className={styles.label}>Password</label><input type="password" className={styles.input} value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} /></div>
          <div className={styles.field}><label className={styles.label}>Role</label><select className={styles.select} value={form.roleId} onChange={(e) => setForm((f) => ({ ...f, roleId: e.target.value }))}><option value="">Select Role</option>{roles.map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}</select></div>
          <div className={styles.field}><label className={styles.label}>Department</label><input className={styles.input} value={form.department} onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))} /></div>
          <div className={styles.field}><label className={styles.label}>Phone</label><input className={styles.input} value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} /></div>
        </div>
      </Modal>
    </>
  );
}
