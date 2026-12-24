'use client';

import { useState } from 'react';
import Link from 'next/link';
import styles from '@/components/layout/wms.module.css';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [devToken, setDevToken] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const json = await res.json();
      if (!res.ok) setError(json.error || 'Request failed');
      else {
        setMessage(json.data?.message || 'Reset link sent.');
        if (json.data?.devResetToken) setDevToken(json.data.devResetToken);
      }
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
          <h1 className={styles.authTitle}>Reset Password</h1>
          <p className={styles.authSub}>Enter your registered email to receive a reset link</p>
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
            />
          </div>
          {error && <p className={styles.errorText}>{error}</p>}
          {message && <p className={styles.helper} style={{ color: 'var(--system-green)' }}>{message}</p>}
          {devToken && (
            <p className={styles.helper}>
              Dev mode reset link:{' '}
              <Link href={`/reset-password?token=${devToken}`}>Click here to reset password</Link>
            </p>
          )}
          <button type="submit" className={styles.authSubmit} disabled={loading}>
            {loading ? 'Sending...' : 'Send Reset Link'}
          </button>
          <Link href="/login" style={{ textAlign: 'center', fontSize: 13 }}>
            Back to Sign In
          </Link>
        </form>
      </div>
    </div>
  );
}
