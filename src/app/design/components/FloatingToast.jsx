'use client';

import React from 'react';
import {
  AlertCircle,
  ShieldCheck,
  CheckCircle2,
  X,
} from 'lucide-react';
import styles from '../design.module.css';

export default function FloatingToast({
  activeToast,
  toastClosing,
  onDismiss,
}) {
  if (!activeToast) return null;

  return (
    <aside
      className={`${styles.floatingSnackbar} ${styles.floatingToast} ${
        toastClosing ? styles.snackbarExiting : styles.snackbarEntering
      } ${
        activeToast.type === 'alert'
          ? styles.snackbarAlert
          : activeToast.type === 'info'
          ? styles.snackbarInfo
          : styles.snackbarSuccess
      }`}
      role="status"
      aria-live="polite"
    >
      <div className={styles.snackbarHeaderRow}>
        <div className={styles.snackbarLeading}>
          <div className={styles.snackbarIconBadge}>
            {activeToast.type === 'alert' ? (
              <AlertCircle size={18} strokeWidth={2.4} />
            ) : activeToast.type === 'info' ? (
              <ShieldCheck size={18} strokeWidth={2.4} />
            ) : (
              <CheckCircle2 size={18} strokeWidth={2.4} />
            )}
          </div>

          <div className={styles.snackbarTitleCol}>
            <div className={styles.snackbarTitleBadges}>
              <span className={styles.snackbarTitle}>{activeToast.title}</span>
            </div>
            <span className={styles.snackbarMessage}>{activeToast.message}</span>
          </div>
        </div>

        <div className={styles.snackbarControls}>
          <button
            type="button"
            onClick={onDismiss}
            className={styles.snackbarDismissBtn}
            aria-label="Dismiss status toast"
          >
            <X size={13} strokeWidth={2.5} />
          </button>
        </div>
      </div>
    </aside>
  );
}
