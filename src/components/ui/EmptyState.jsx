'use client';

import styles from './ui.module.css';

export function EmptyState({ title, description, action }) {
  return (
    <div className={styles.emptyState}>
      {title && <div className={styles.emptyTitle}>{title}</div>}
      {description && <div className={styles.emptyDesc}>{description}</div>}
      {action}
    </div>
  );
}
