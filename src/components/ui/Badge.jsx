'use client';

import styles from './ui.module.css';

const TONE_MAP = {
  default: styles.badgeDefault,
  brand: styles.badgeBrand,
  locked: styles.badgeLocked,
  success: styles.badgeSuccess,
};

export function Badge({ tone = 'default', className = '', title, children }) {
  return (
    <span
      title={title}
      className={`${styles.badge} ${TONE_MAP[tone] || styles.badgeDefault} ${className}`.trim()}
    >
      {children}
    </span>
  );
}
