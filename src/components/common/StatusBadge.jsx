'use client';

import { STATUS_TONE_MAP } from '@/lib/constants';
import styles from '@/components/layout/wms.module.css';

const TONE_CLASS = {
  default: styles.badgeDefault,
  brand: styles.badgeBrand,
  success: styles.badgeSuccess,
  warning: styles.badgeWarning,
  danger: styles.badgeDanger,
  locked: styles.badgeLocked,
};

export default function StatusBadge({ status, tone }) {
  const resolvedTone = tone || STATUS_TONE_MAP[status] || 'default';
  return <span className={`${styles.badge} ${TONE_CLASS[resolvedTone] || styles.badgeDefault}`}>{status || '-'}</span>;
}
