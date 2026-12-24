'use client';

import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import styles from '@/components/layout/wms.module.css';

const ToastContext = createContext({ showToast: () => {} });

export function WmsToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  const dismiss = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast(null);
  }, []);

  const showToast = useCallback((type, title, message = '') => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast({ type, title, message });
    timerRef.current = setTimeout(() => setToast(null), 4000);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast && (
        <div className={styles.toastWrap} role="status" aria-live="polite">
          <div className={styles.toastBanner}>
            <span
              className={`${styles.toastIcon} ${
                toast.type === 'success'
                  ? styles.toastSuccess
                  : toast.type === 'error'
                  ? styles.toastError
                  : styles.toastInfo
              }`}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 size={18} />
              ) : toast.type === 'error' ? (
                <AlertCircle size={18} />
              ) : (
                <Info size={18} />
              )}
            </span>
            <div className={styles.toastContent}>
              <div className={styles.toastTitle}>{toast.title}</div>
              {toast.message && <div className={styles.toastMessage}>{toast.message}</div>}
            </div>
            <button type="button" onClick={dismiss} aria-label="Dismiss notification">
              <X size={16} />
            </button>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
