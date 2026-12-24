'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import Modal from '@/components/modals/Modal';
import { useToast } from '@/components/common/WmsToastContext';
import { MODULES, ACTIONS } from '@/lib/constants';
import styles from '@/components/layout/wms.module.css';

export default function RolesPage() {
  const { showToast } = useToast();
  const [roles, setRoles] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ code: '', name: '', description: '', permissions: ['dashboard:read'] });

  const load = useCallback(async () => {
    const res = await fetch('/api/roles');
    if (res.ok) setRoles((await res.json()).data?.items || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const togglePerm = (perm) => {
    setForm((f) => ({
      ...f,
      permissions: f.permissions.includes(perm)
        ? f.permissions.filter((p) => p !== perm)
        : [...f.permissions, perm],
    }));
  };

  const create = async () => {
    const res = await fetch('/api/roles', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
    const j = await res.json();
    if (res.ok) { showToast('success', 'Role Created', j.data?.name); setOpen(false); load(); }
    else showToast('error', 'Failed', j.error);
  };

  return (
    <>
      <PageHeader title="Roles & RBAC Permissions" subtitle="Inspect system roles and create custom roles with granular module permissions." actions={<button className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => setOpen(true)}><Plus size={16} /> New Custom Role</button>} />
      <div className={styles.grid2}>
        {roles.map((r) => (
          <div key={r._id} className={styles.card}>
            <div className={styles.cardHeader}>
              <div>
                <div className={styles.cardTitle}>{r.name}</div>
                <div className={styles.cardDesc}>{r.code} • {(r.permissions || []).length} permissions</div>
              </div>
              <StatusBadge status={r.isSystem ? 'System' : 'Custom'} tone={r.isSystem ? 'brand' : 'success'} />
            </div>
            <p className={styles.helper}>{r.description}</p>
          </div>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create Custom Role" wide footer={<><button className={`${styles.btn} ${styles.btnSecondary}`} onClick={() => setOpen(false)}>Cancel</button><button className={`${styles.btn} ${styles.btnPrimary}`} onClick={create}>Create Role</button></>}>
        <div className={styles.formGrid}>
          <div className={styles.field}><label className={styles.label}>Role Code</label><input className={styles.input} placeholder="REGIONAL_AUDITOR" value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} /></div>
          <div className={styles.field}><label className={styles.label}>Role Name</label><input className={styles.input} placeholder="Regional Auditor" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /></div>
          <div className={`${styles.field} ${styles.formFull}`}><label className={styles.label}>Description</label><input className={styles.input} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} /></div>
        </div>
        <div className={styles.tableScroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Module</th>
                {ACTIONS.map((a) => <th key={a}>{a}</th>)}
              </tr>
            </thead>
            <tbody>
              {MODULES.map((mod) => (
                <tr key={mod}>
                  <td style={{ fontWeight: 600, textTransform: 'capitalize' }}>{mod}</td>
                  {ACTIONS.map((act) => {
                    const perm = `${mod}:${act}`;
                    return (
                      <td key={perm}>
                        <input type="checkbox" checked={form.permissions.includes(perm)} onChange={() => togglePerm(perm)} />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Modal>
    </>
  );
}
