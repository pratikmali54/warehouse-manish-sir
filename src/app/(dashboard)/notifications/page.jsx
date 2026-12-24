'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { CheckCheck } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import styles from '@/components/layout/wms.module.css';

export default function NotificationsPage() {
  const [items, setItems] = useState([]);

  const load = useCallback(async () => {
    const res = await fetch('/api/notifications');
    if (res.ok) setItems((await res.json()).data?.items || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const markAll = async () => {
    await fetch('/api/notifications', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ markAll: true }) });
    load();
  };

  return (
    <>
      <PageHeader title="Notifications & Alerts" subtitle="Approvals, low stock warnings, transfers, and dispatch updates." actions={<button className={`${styles.btn} ${styles.btnSecondary}`} onClick={markAll}><CheckCheck size={15} /> Mark All Read</button>} />
      <div className={styles.card} style={{ padding: 8 }}>
        {items.length === 0 ? (
          <div className={styles.emptyState}><div className={styles.emptyTitle}>No notifications yet</div></div>
        ) : (
          items.map((n) => (
            <Link key={n._id} href={n.link || '/dashboard'} className={styles.notifItem} style={{ borderBottom: '1px solid var(--separator-subtle)', padding: '14px 16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <span className={styles.notifTitle} style={{ fontSize: 13.5 }}>{n.title}</span>
                <StatusBadge status={n.category} tone={n.severity === 'danger' ? 'danger' : n.severity === 'warning' ? 'warning' : n.severity === 'success' ? 'success' : 'brand'} />
              </div>
              <span className={styles.notifMsg} style={{ fontSize: 12.5 }}>{n.message}</span>
              <span className={styles.notifMeta}>{new Date(n.createdAt).toLocaleString('en-IN')} {n.referenceDoc ? `• ${n.referenceDoc}` : ''}</span>
            </Link>
          ))
        )}
      </div>
    </>
  );
}
