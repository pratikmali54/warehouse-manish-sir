'use client';

import styles from './ui.module.css';

export function TextField({ prefix, className = '', wrapClassName = '', ...props }) {
  return (
    <div className={`${styles.textFieldWrap} ${wrapClassName}`.trim()}>
      {prefix && <span className={styles.textFieldPrefix}>{prefix}</span>}
      <input
        className={`${styles.textField} ${prefix ? styles.textFieldWithPrefix : ''} ${className}`.trim()}
        {...props}
      />
    </div>
  );
}
