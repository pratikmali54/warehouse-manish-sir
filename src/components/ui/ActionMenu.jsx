'use client';

import { useEffect, useRef, useState } from 'react';
import { MoreVertical } from 'lucide-react';
import styles from './ui.module.css';

const TONE_CLASS = {
  default: styles.actionToneDefault,
  brand: styles.actionToneBrand,
  success: styles.actionToneSuccess,
  warning: styles.actionToneWarning,
  danger: styles.actionToneDanger,
};

/**
 * Reusable Apple HIG 3-vertical-dot row action dropdown with color-coded icons.
 */
export function ActionMenu({ items = [], label = 'Actions' }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handlePointerDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  if (items.length === 0) return null;

  return (
    <div ref={wrapRef} className={styles.actionMenuWrap}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((prev) => !prev)}
        className={`${styles.actionMenuTrigger} ${open ? styles.actionMenuTriggerOpen : ''}`}
      >
        <MoreVertical size={16} strokeWidth={2} aria-hidden="true" />
      </button>

      <div
        className={`${styles.actionMenuPop} ${open ? styles.actionMenuPopOpen : ''}`}
        role="menu"
        aria-label={label}
        aria-hidden={!open}
      >
        {items.map((item, idx) => {
          if (item.divider) {
            return <div key={`div-${idx}`} className={styles.actionMenuDivider} />;
          }
          const toneClass = TONE_CLASS[item.tone] || styles.actionToneDefault;
          return (
            <button
              key={item.id || item.label}
              type="button"
              role="menuitem"
              tabIndex={open ? 0 : -1}
              disabled={item.disabled}
              onClick={() => {
                setOpen(false);
                item.onClick?.();
              }}
              className={`${styles.actionMenuItem} ${toneClass}`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
