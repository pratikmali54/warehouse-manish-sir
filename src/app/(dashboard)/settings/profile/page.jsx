'use client';

import { useState } from 'react';
import PageHeader from '@/components/common/PageHeader';
import { useToast } from '@/components/common/WmsToastContext';
import styles from '@/components/layout/wms.module.css';

export default function ProfileSettingsPage() {
  const { showToast } = useToast();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handleChange = async (e) => {
    e.preventDefault();
    setSaving(true);
    const res = await fetch('/api/auth/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const j = await res.json();
    setSaving(false);
    if (res.ok) {
      showToast('success', 'Password Updated', 'Your session security key has been rotated.');
      setCurrentPassword('');
      setNewPassword('');
    } else showToast('error', 'Update Failed', j.error);
  };

  return (
    <>
      <PageHeader title="Account & Security" subtitle="Change your password and manage session security." />
      <div className={styles.card} style={{ maxWidth: 520 }}>
        <div className={styles.cardHeader}>
          <div>
            <div className={styles.cardTitle}>Change Password</div>
            <div className={styles.cardDesc}>Changing your password invalidates older sessions.</div>
          </div>
        </div>
        <form onSubmit={handleChange} className={styles.authForm}>
          <div className={styles.field}>
            <label className={styles.label}>Current Password</label>
            <input type="password" className={styles.input} value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
          </div>
          <div className={styles.field}>
            <label className={styles.label}>New Password (min 8 chars)</label>
            <input type="password" className={styles.input} minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
          </div>
          <button type="submit" className={`${styles.btn} ${styles.btnPrimary}`} disabled={saving}>
            {saving ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </>
  );
}
