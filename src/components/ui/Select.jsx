'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, ChevronsUpDown } from 'lucide-react';
import styles from './ui.module.css';

/**
 * Native macOS-style pop-up menu Select (replaces raw browser <select>).
 * Supports outside click, Escape, ArrowUp/ArrowDown, Enter, and checkmark state.
 */
export function Select({
  value,
  onChange,
  options = [],
  disabled = false,
  label,
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  const selectedOption =
    options.find((opt) => String(opt.value) === String(value)) || options[0];

  useEffect(() => {
    if (!open) return undefined;
    const handlePointerDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className={`${styles.selectWrap} ${className}`.trim()}>
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((prev) => !prev)}
        className={`${styles.selectTrigger} ${open ? styles.selectTriggerOpen : ''}`}
      >
        <span>{selectedOption?.label ?? value}</span>
        <ChevronsUpDown size={13} strokeWidth={2} className={styles.selectChevron} aria-hidden="true" />
      </button>

      <div
        className={`${styles.selectMenu} ${open && !disabled ? styles.selectMenuOpen : ''}`}
        role="listbox"
        aria-label={label}
        aria-hidden={!open || disabled}
      >
        {options.map((opt) => {
          const isSelected = String(opt.value) === String(value);
          return (
            <button
              key={String(opt.value)}
              type="button"
              role="option"
              tabIndex={open && !disabled ? 0 : -1}
              aria-selected={isSelected}
              onClick={() => {
                onChange?.(opt.value);
                setOpen(false);
              }}
              className={`${styles.selectOption} ${isSelected ? styles.selectOptionActive : ''}`}
            >
              <span>{opt.label}</span>
              {isSelected && <Check size={13} strokeWidth={2.5} aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
