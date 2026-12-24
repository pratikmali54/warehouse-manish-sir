'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from './Button';
import { useIsHydrated } from './Skeleton';
import styles from './ui.module.css';

/**
 * Reusable Apple HIG confirmation modal with a buttery-smooth 60fps 2-second hold-to-confirm fill.
 * Driven directly via GPU `transform: scaleX(...)` on a ref so it works reliably on every open
 * (no CSS width transition lag, no stale chunk timing, no hard refresh ever required).
 */
export function ConfirmDialog({
  open,
  icon,
  title,
  description,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  duration = 2000,
  onConfirm,
  onCancel,
}) {
  const hydrated = useIsHydrated();
  const [pressing, setPressing] = useState(false);
  const [hovered, setHovered] = useState(false);
  const fillRef = useRef(null);
  const rafRef = useRef(null);
  const startRef = useRef(0);
  const activeRef = useRef(false);
  const onConfirmRef = useRef(onConfirm);

  useEffect(() => {
    onConfirmRef.current = onConfirm;
  }, [onConfirm]);

  const secondsText = `${(duration / 1000).toFixed(1).replace(/\.0$/, '')}s`;

  const resetFill = useCallback((animateBack = true) => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const el = fillRef.current;
    if (el) {
      el.style.transition = animateBack ? 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none';
      el.style.transform = 'scaleX(0)';
    }
  }, []);

  const cancelHold = useCallback(() => {
    if (!activeRef.current) return;
    activeRef.current = false;
    setPressing(false);
    resetFill(true);
  }, [resetFill]);

  const startHold = useCallback(
    (e) => {
      if (e.button && e.button !== 0) return;
      e.preventDefault();
      if (activeRef.current) return;

      activeRef.current = true;
      setPressing(true);
      startRef.current = performance.now();

      const el = fillRef.current;
      if (el) {
        el.style.transition = 'none';
        el.style.transform = 'scaleX(0)';
      }

      const tick = (now) => {
        if (!activeRef.current) return;
        const pct = Math.min(1, (now - startRef.current) / duration);
        if (fillRef.current) {
          fillRef.current.style.transform = `scaleX(${pct.toFixed(4)})`;
        }
        if (pct >= 1) {
          activeRef.current = false;
          rafRef.current = null;
          setPressing(false);
          setHovered(false);
          resetFill(false);
          onConfirmRef.current?.();
        } else {
          rafRef.current = requestAnimationFrame(tick);
        }
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [duration, resetFill]
  );

  useEffect(() => {
    if (!open) {
      activeRef.current = false;
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return undefined;
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        cancelHold();
        onCancel?.();
      }
    };
    const handlePointerUp = () => cancelHold();

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    window.addEventListener('blur', handlePointerUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      window.removeEventListener('blur', handlePointerUp);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [open, onCancel, cancelHold]);

  if (!hydrated) return null;

  const showHoldLabel = hovered || pressing;

  return createPortal(
    <div
      className={`${styles.dialogBackdrop} ${open ? styles.dialogBackdropOpen : ''}`}
      role="dialog"
      aria-modal={open ? 'true' : undefined}
      aria-hidden={!open}
      aria-labelledby="confirm-dialog-title"
      onMouseDown={(e) => {
        if (open && e.target === e.currentTarget) {
          cancelHold();
          onCancel?.();
        }
      }}
    >
      <div className={`${styles.dialogCard} ${open ? styles.dialogCardOpen : ''}`}>
        {icon && <div className={styles.dialogIconWell}>{icon}</div>}
        <h3 id="confirm-dialog-title" className={styles.dialogTitle}>
          {title}
        </h3>
        {description && <p className={styles.dialogDesc}>{description}</p>}

        <div className={styles.dialogActions}>
          <Button
            variant="secondary"
            className={styles.dialogCancelBtn}
            onClick={() => {
              cancelHold();
              onCancel?.();
            }}
          >
            {cancelLabel}
          </Button>

          <button
            type="button"
            onPointerDown={startHold}
            onPointerUp={cancelHold}
            onPointerLeave={() => {
              setHovered(false);
              cancelHold();
            }}
            onPointerEnter={() => setHovered(true)}
            onContextMenu={(e) => e.preventDefault()}
            className={`${styles.dialogHoldBtn} ${pressing ? styles.dialogHoldBtnActive : ''}`}
            aria-label={`Hold ${secondsText} to ${confirmLabel}`}
          >
            <span ref={fillRef} className={styles.dialogHoldFill} aria-hidden="true" />
            <span className={styles.dialogHoldContent}>
              {icon}
              <span>{showHoldLabel ? `Hold ${secondsText}` : confirmLabel}</span>
            </span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
