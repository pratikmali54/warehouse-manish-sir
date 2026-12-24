'use client';

import Link from 'next/link';
import styles from './ui.module.css';

const VARIANT_MAP = {
  primary: styles.btnPrimary,
  secondary: styles.btnSecondary,
  tinted: styles.btnTinted,
  ghost: styles.btnGhost,
  danger: styles.btnDanger,
};

const SIZE_MAP = {
  sm: styles.btnSm,
  md: styles.btnMd,
  lg: styles.btnLg,
};

export function Button({
  variant = 'secondary',
  size = 'md',
  href,
  className = '',
  type = 'button',
  children,
  ...props
}) {
  const classes = `${styles.button} ${VARIANT_MAP[variant] || styles.btnSecondary} ${SIZE_MAP[size] || styles.btnMd} ${className}`.trim();

  if (href) {
    return (
      <Link href={href} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <button type={type} className={classes} {...props}>
      {children}
    </button>
  );
}
