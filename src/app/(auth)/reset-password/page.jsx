'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import styles from '@/components/layout/wms.module.css';

function ResetForm() {
  const searchParams = useSearchParams();
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const json = await res.json();
      if (!res.ok) setError(json.error || 'Could not reset password.');
      else setDone(true);
    } catch {
      setError('Network error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.authPage}>
      <div className={styles.authCard}>
        <div className={styles.authHeader}>
          <div className={styles.authLogo}>
            <img src="/wms-logo.svg" alt="WMS" />
          </div>
          <h1 className={styles.authTitle}>Set New Password</h1>
          <p className={styles.authSub}>Choose a strong password (minimum 8 characters)</p>
        </div>

        {done ? (
          <div className={styles.authForm}>
            <p className={styles.helper} style={{ color: 'var(--system-green)', textAlign: 'center', fontSize: 13 }}>
              Your password has been updated.
            </p>
            <Link href="/login" className={styles.authSubmit} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              Sign In
            </Link>
          </div>
        ) : (
          <form className={styles.authForm} onSubmit={handleSubmit}>
            {!searchParams.get('token') && (
              <div className={styles.field}>
                <label className={styles.label}>Reset Token</label>
                <input
                  className={styles.input}
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  required
                />
              </div>
            )}
            <div className={styles.field}>
              <label className={styles.label}>New Password</label>
              <input
                type="password"
                className={styles.input}
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {error && <p className={styles.errorText}>{error}</p>}
            <button type="submit" className={styles.authSubmit} disabled={loading}>
              {loading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className={styles.authPage} />}>
      <ResetForm />
    </Suspense>
  );
}
