'use client';

import styles from './ui.module.css';

export function InsetGroup({ title, hint, className = '', children }) {
  return (
    <div className={`${styles.groupBlock} ${className}`.trim()}>
      {(title || hint) && (
        <div className={styles.groupHeaderRow}>
          {title && <span className={styles.groupHeader}>{title}</span>}
          {hint && <span className={styles.groupHint}>{hint}</span>}
        </div>
      )}
      <div className={styles.insetCard}>{children}</div>
    </div>
  );
}

export function InsetRow({
  icon,
  iconAccent = false,
  label,
  required = false,
  badge,
  description,
  control,
  muted = false,
  divider = false,
}) {
  return (
    <>
      {divider && <div className={styles.rowDivider} aria-hidden="true" />}
      <div className={`${styles.row} ${muted ? styles.rowMuted : ''}`}>
        <div className={styles.rowLeft}>
          {icon && (
            <div
              className={`${styles.rowIconWell} ${iconAccent ? styles.rowIconWellAccent : ''}`}
              aria-hidden="true"
            >
              {icon}
            </div>
          )}
          <div className={styles.rowText}>
            <div className={styles.rowTitleLine}>
              <span className={styles.rowLabel}>
                {label}
                {required && (
                  <span className={styles.requiredMark} aria-hidden="true">
                    *
                  </span>
                )}
              </span>
              {badge}
            </div>
            {description && <span className={styles.rowDesc}>{description}</span>}
          </div>
        </div>
        {control && <div className={styles.rowRight}>{control}</div>}
      </div>
    </>
  );
}
