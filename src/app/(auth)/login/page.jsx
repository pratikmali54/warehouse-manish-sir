'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import styles from '@/components/layout/wms.module.css';

const DEMO_ACCOUNTS = [
  { label: 'Super Admin', email: 'admin@wms.com', role: 'Full Access' },
  { label: 'Purchase Mgr', email: 'purchase@wms.com', role: 'PR / PO / GRN' },
  { label: 'Warehouse Mgr', email: 'warehouse@wms.com', role: 'Stock / Transfers' },
  { label: 'Sales & Dispatch', email: 'sales@wms.com', role: 'SO / Shipments' },
];

function LoginForm() {
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Sign in failed.');
        setLoading(false);
        return;
      }
      const target = nextPath.startsWith('/') ? nextPath : '/dashboard';
      window.location.assign(target);
    } catch {
      setError('Network error. Please try again.');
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
          <h1 className={styles.authTitle}>Warehouse Management System</h1>
          <p className={styles.authSub}>Sign in to your WMS portal</p>
        </div>

        <form className={styles.authForm} onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label htmlFor="email" className={styles.label}>
              Email Address
            </label>
            <input
              id="email"
              type="email"
              className={styles.input}
              placeholder="name@wms.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <div className={styles.field}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label htmlFor="password" className={styles.label}>
                Password
              </label>
              <Link href="/forgot-password" style={{ fontSize: 12, fontWeight: 500 }}>
                Forgot password?
              </Link>
            </div>
            <div style={{ position: 'relative' }}>
              <input
                id="password"
                type={showPwd ? 'text' : 'password'}
                className={styles.input}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                style={{ paddingRight: 42 }}
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                aria-label={showPwd ? 'Hide password' : 'Show password'}
                style={{
                  position: 'absolute',
                  right: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--label-secondary)',
                }}
              >
                {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && <p className={styles.errorText}>{error}</p>}

          <button type="submit" className={styles.authSubmit} disabled={loading}>
            {loading ? 'Signing In...' : 'Continue'}
          </button>
        </form>

        <div className={styles.demoBox}>
          <span className={styles.demoTitle}>Demo Accounts (Password: Admin@123)</span>
          <div className={styles.demoGrid}>
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                className={styles.demoPill}
                onClick={() => {
                  setEmail(acc.email);
                  setPassword('Admin@123');
                  setError('');
                }}
              >
                <strong>{acc.label}</strong>
                <span>{acc.role}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className={styles.authPage} />}>
      <LoginForm />
    </Suspense>
  );
}
