'use client';

import { Button } from './Button';
import styles from './ui.module.css';

export function SaveBar({
  title,
  subtitle,
  revertLabel = 'Revert',
  saveLabel = 'Save Changes',
  onRevert,
  onSave,
}) {
  return (
    <div className={styles.saveBar} role="status" aria-live="polite">
      <div className={styles.saveBarInfo}>
        <span className={styles.saveBarDot} aria-hidden="true" />
        <div>
          <div className={styles.saveBarTitle}>{title}</div>
          {subtitle && <div className={styles.saveBarSub}>{subtitle}</div>}
        </div>
      </div>
      <div className={styles.saveBarActions}>
        <Button variant="secondary" onClick={onRevert}>
          {revertLabel}
        </Button>
        <Button variant="primary" onClick={onSave}>
          {saveLabel}
        </Button>
      </div>
    </div>
  );
}
