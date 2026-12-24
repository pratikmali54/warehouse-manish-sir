'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, ChevronsUpDown } from 'lucide-react';
import styles from './ui.module.css';

/**
 * Apple HIG multi-select pop-up menu matching `Select` dimensions, spacing, and checkmarks.
 */
export function MultiSelect({
  values = [],
  onToggle,
  options = [],
  placeholder = 'None selected',
  disabled = false,
  label,
  className = '',
}) {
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

  const selectedOptions = options.filter((opt) => values.includes(opt.value));
  const summaryText =
    selectedOptions.length === 0
      ? placeholder
      : selectedOptions.length === 1
      ? selectedOptions[0].label
      : `${selectedOptions[0].label} +${selectedOptions.length - 1}`;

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
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {summaryText}
        </span>
        <ChevronsUpDown size={13} strokeWidth={2} className={styles.selectChevron} aria-hidden="true" />
      </button>

      <div
        className={`${styles.selectMenu} ${open && !disabled ? styles.selectMenuOpen : ''}`}
        role="listbox"
        aria-multiselectable="true"
        aria-label={label}
        aria-hidden={!open || disabled}
      >
        {options.map((opt) => {
          const isSelected = values.includes(opt.value);
          return (
            <button
              key={String(opt.value)}
              type="button"
              role="option"
              tabIndex={open && !disabled ? 0 : -1}
              aria-selected={isSelected}
              onClick={() => onToggle?.(opt.value)}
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
