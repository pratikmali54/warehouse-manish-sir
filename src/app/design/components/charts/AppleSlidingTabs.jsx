'use client';

import React, { useState, useRef, useEffect } from 'react';
import styles from './charts.module.css';

/**
 * Authentic Apple Sliding Pill Segmented Control
 * Features a tactile gliding background pill with spring physics (cubic-bezier(0.16, 1, 0.3, 1))
 * that physically glides and morphs its width to hug the active tab.
 */
export default function AppleSlidingTabs({ tabs, activeId, onChange, ariaLabel = 'Segmented Control' }) {
  const containerRef = useRef(null);
  const tabRefs = useRef([]);
  const [gliderPos, setGliderPos] = useState({ left: 3, width: 0, ready: false });

  const activeIndex = tabs.findIndex((t) => (typeof t === 'string' ? t === activeId : t.id === activeId));

  const updateGlider = () => {
    const activeEl = tabRefs.current[activeIndex >= 0 ? activeIndex : 0];
    if (activeEl) {
      setGliderPos({
        left: activeEl.offsetLeft,
        width: activeEl.offsetWidth,
        ready: true
      });
    }
  };

  useEffect(() => {
    updateGlider();
  }, [activeId, activeIndex, tabs]);

  useEffect(() => {
    window.addEventListener('resize', updateGlider);
    return () => window.removeEventListener('resize', updateGlider);
  }, []);

  return (
    <div
      ref={containerRef}
      className={styles.slidingTabsTrack}
      role="tablist"
      aria-label={ariaLabel}
    >
      {/* Sliding Glider Pill */}
      {gliderPos.ready && (
        <div
          className={styles.slidingTabsGlider}
          style={{
            left: `${gliderPos.left}px`,
            width: `${gliderPos.width}px`
          }}
        />
      )}

      {/* Tab Buttons */}
      {tabs.map((tab, idx) => {
        const id = typeof tab === 'string' ? tab : tab.id;
        const label = typeof tab === 'string' ? tab : tab.label;
        const isActive = id === activeId;

        return (
          <button
            key={id}
            ref={(el) => (tabRefs.current[idx] = el)}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={`${styles.slidingTabBtn} ${isActive ? styles.slidingTabBtnActive : ''}`}
            onClick={() => onChange(id)}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
