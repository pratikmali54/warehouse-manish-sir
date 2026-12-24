'use client';

import styles from './ui.module.css';

export function Switch({ checked, onChange, disabled = false, label, className = '' }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange?.(!checked)}
      className={`${styles.switch} ${checked ? styles.switchOn : ''} ${className}`.trim()}
    >
      <span className={styles.switchThumb} />
    </button>
  );
}
