'use client';

import { useSyncExternalStore } from 'react';
import styles from './ui.module.css';

const emptySubscribe = () => () => {};

/**
 * Returns `false` during SSR/first hydration frame and `true` once mounted on the client.
 * Uses `useSyncExternalStore` so it never triggers React 19 cascading effect warnings.
 */
export function useIsHydrated() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

/**
 * Base Apple HIG shimmer placeholder block.
 */
export function Skeleton({
  width = '100%',
  height = 14,
  radius = 7,
  circle = false,
  className = '',
  style,
}) {
  return (
    <span
      className={`${styles.skeleton} ${className}`.trim()}
      aria-hidden="true"
      style={{
        width: circle ? height : width,
        height,
        borderRadius: circle ? '50%' : radius,
        ...style,
      }}
    />
  );
}

/**
 * Skeleton rows for InsetGroup lists (avatar/icon + 2 lines + optional trailing pill/control).
 */
export function SkeletonRows({
  rows = 4,
  withAvatar = true,
  circleAvatar = true,
  withTrailing = true,
  className = '',
}) {
  return (
    <div
      className={`${styles.skeletonGroup} ${className}`.trim()}
      role="status"
      aria-busy="true"
      aria-label="Loading list"
    >
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className={`${styles.skeletonRow} ${withAvatar ? styles.skeletonRowInset : ''}`}
        >
          {withAvatar && (
            <Skeleton
              height={34}
              circle={circleAvatar}
              radius={10}
              className={styles.skeletonShrink}
            />
          )}
          <div className={styles.skeletonTextCol}>
            <Skeleton width={i % 2 === 0 ? '42%' : '54%'} height={13} radius={6} />
            <Skeleton width={i % 2 === 0 ? '64%' : '50%'} height={11} radius={5} />
          </div>
          {withTrailing && (
            <div className={styles.skeletonTrailing}>
              <Skeleton width={56} height={24} radius={8} />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/**
 * Pixel-matched skeleton table for Apple-style columnar user/data tables.
 */
export function SkeletonTable({ rows = 4, className = '' }) {
  return (
    <div
      className={`${styles.skeletonGroup} ${className}`.trim()}
      role="status"
      aria-busy="true"
      aria-label="Loading table"
    >
      <div className={styles.skeletonTableHeader}>
        <Skeleton width={48} height={10} radius={4} />
        <Skeleton width={40} height={10} radius={4} />
        <Skeleton width={56} height={10} radius={4} />
        <Skeleton width={42} height={10} radius={4} style={{ justifySelf: 'center' }} />
        <Skeleton width={44} height={10} radius={4} style={{ justifySelf: 'center' }} />
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className={styles.skeletonTableRow}>
          <div className={styles.skeletonTableUser}>
            <Skeleton height={34} circle className={styles.skeletonShrink} />
            <div className={styles.skeletonTextCol}>
              <Skeleton width={i % 2 === 0 ? '58%' : '48%'} height={13} radius={6} />
              <Skeleton width={i % 2 === 0 ? '82%' : '72%'} height={11} radius={5} />
            </div>
          </div>
          <Skeleton width={i % 2 === 0 ? 84 : 96} height={12} radius={5} />
          <Skeleton width={i % 2 === 0 ? 92 : 78} height={12} radius={5} />
          <Skeleton width={42} height={24} radius={999} style={{ justifySelf: 'center' }} />
          <Skeleton width={24} height={24} radius={7} style={{ justifySelf: 'center' }} />
        </div>
      ))}
    </div>
  );
}

/**
 * Skeleton rows for Apple Settings InsetGroup cards (label + description + trailing control).
 */
export function SkeletonSettingsGroup({ rows = 4, className = '' }) {
  return (
    <div
      className={`${styles.skeletonGroup} ${className}`.trim()}
      role="status"
      aria-busy="true"
      aria-label="Loading settings"
    >
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className={styles.skeletonRow}>
          <div className={styles.skeletonTextCol}>
            <Skeleton width={i % 2 === 0 ? '36%' : '46%'} height={13} radius={6} />
            <Skeleton width={i % 2 === 0 ? '68%' : '58%'} height={11} radius={5} />
          </div>
          <Skeleton
            width={i % 3 === 0 ? 44 : 160}
            height={i % 3 === 0 ? 26 : 32}
            radius={i % 3 === 0 ? 999 : 8}
            className={styles.skeletonShrink}
          />
        </div>
      ))}
    </div>
  );
}

/**
 * Generic Apple card skeleton (header + lines + optional footer bar).
 */
export function SkeletonCard({ lines = 3, className = '' }) {
  return (
    <div
      className={`${styles.skeletonCard} ${className}`.trim()}
      role="status"
      aria-busy="true"
      aria-label="Loading card"
    >
      <Skeleton width="38%" height={14} radius={6} />
      <div className={styles.skeletonCardBody}>
        {Array.from({ length: lines }).map((_, i) => (
          <Skeleton
            key={i}
            width={i === lines - 1 ? '62%' : '100%'}
            height={12}
            radius={6}
          />
        ))}
      </div>
    </div>
  );
}
