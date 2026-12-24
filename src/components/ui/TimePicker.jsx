'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronsUpDown, Clock } from 'lucide-react';
import styles from './ui.module.css';

const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);

function parseTime(value) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(value || '22:00').trim());
  const h24 = match ? Math.max(0, Math.min(23, Number.parseInt(match[1], 10))) : 22;
  const rawMin = match ? Math.max(0, Math.min(59, Number.parseInt(match[2], 10))) : 0;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const hour12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const minute = Math.round(rawMin / 5) * 5 >= 60 ? 55 : Math.round(rawMin / 5) * 5;
  return { hour12, minute, period };
}

function formatTime24(hour12, minute, period) {
  let h24 = hour12 % 12;
  if (period === 'PM') h24 += 12;
  return `${String(h24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function formatDisplay(hour12, minute, period) {
  return `${String(hour12).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${period}`;
}

/**
 * Custom Apple HIG Time Picker (smooth animated popover, tabular-nums readout,
 * scrollable Hour/Minute columns, and crisp iOS AM/PM segmented switch).
 * Accepts & emits standard 24-hour "HH:mm" strings.
 */
export function TimePicker({
  value = '22:00',
  onChange,
  disabled = false,
  label = 'Select time',
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const hourListRef = useRef(null);
  const minListRef = useRef(null);

  const { hour12, minute, period } = parseTime(value);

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

  useEffect(() => {
    if (!open) return;
    const scrollToActive = (listEl) => {
      if (!listEl) return;
      const active = listEl.querySelector('[aria-selected="true"]');
      if (active) {
        active.scrollIntoView({ block: 'center', behavior: 'instant' });
      }
    };
    scrollToActive(hourListRef.current);
    scrollToActive(minListRef.current);
  }, [open]);

  const emit = (nextHour, nextMin, nextPeriod) => {
    onChange?.(formatTime24(nextHour, nextMin, nextPeriod));
  };

  return (
    <div ref={wrapRef} className={`${styles.selectWrap} ${className}`.trim()}>
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((prev) => !prev)}
        className={`${styles.selectTrigger} ${styles.timeTrigger} ${
          open ? styles.selectTriggerOpen : ''
        }`}
      >
        <span className={styles.timeTriggerValue}>
          <Clock size={13} strokeWidth={2} className={styles.timeTriggerIcon} aria-hidden="true" />
          <span>{formatDisplay(hour12, minute, period)}</span>
        </span>
        <ChevronsUpDown
          size={13}
          strokeWidth={2}
          className={styles.selectChevron}
          aria-hidden="true"
        />
      </button>

      <div
        className={`${styles.timePopover} ${open && !disabled ? styles.timePopoverOpen : ''}`}
        role="dialog"
        aria-label={label}
        aria-hidden={!open || disabled}
      >
        <div className={styles.timeHeader}>
          <span className={styles.timeReadout}>
            {String(hour12).padStart(2, '0')}
            <span className={styles.timeColon}>:</span>
            {String(minute).padStart(2, '0')}
          </span>
          <div className={styles.timePeriodSeg} role="group" aria-label="AM or PM">
            {['AM', 'PM'].map((p) => {
              const active = period === p;
              return (
                <button
                  key={p}
                  type="button"
                  tabIndex={open ? 0 : -1}
                  aria-pressed={active}
                  onClick={() => emit(hour12, minute, p)}
                  className={`${styles.timePeriodBtn} ${
                    active ? styles.timePeriodBtnActive : ''
                  }`}
                >
                  {p}
                </button>
              );
            })}
          </div>
        </div>

        <div className={styles.timeColumns}>
          <div className={styles.timeColWrap}>
            <span className={styles.timeColLabel}>Hour</span>
            <div ref={hourListRef} className={styles.timeColList} role="listbox" aria-label="Hour">
              {HOURS.map((h) => {
                const selected = h === hour12;
                return (
                  <button
                    key={h}
                    type="button"
                    role="option"
                    tabIndex={open ? 0 : -1}
                    aria-selected={selected}
                    onClick={() => emit(h, minute, period)}
                    className={`${styles.timeOption} ${selected ? styles.timeOptionActive : ''}`}
                  >
                    {String(h).padStart(2, '0')}
                  </button>
                );
              })}
            </div>
          </div>

          <div className={styles.timeColDivider} aria-hidden="true" />

          <div className={styles.timeColWrap}>
            <span className={styles.timeColLabel}>Minute</span>
            <div ref={minListRef} className={styles.timeColList} role="listbox" aria-label="Minute">
              {MINUTES.map((m) => {
                const selected = m === minute;
                return (
                  <button
                    key={m}
                    type="button"
                    role="option"
                    tabIndex={open ? 0 : -1}
                    aria-selected={selected}
                    onClick={() => emit(hour12, m, period)}
                    className={`${styles.timeOption} ${selected ? styles.timeOptionActive : ''}`}
                  >
                    {String(m).padStart(2, '0')}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className={styles.timeFooter}>
          <button
            type="button"
            tabIndex={open ? 0 : -1}
            className={styles.timeDoneBtn}
            onClick={() => setOpen(false)}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
