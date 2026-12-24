'use client';

import React, { useState } from 'react';
import AppleSlidingTabs from './AppleSlidingTabs';
import styles from './charts.module.css';

const GATES_DATA = [
  { id: 'g1', name: 'North Lobby â€¢ Main Portal', count: 18420, max: 20000, type: 'general' },
  { id: 'g2', name: 'Executive Wing â€¢ Suite 400', count: 9140, max: 10000, type: 'security' },
  { id: 'g3', name: 'Data Center â€¢ Access Bay B', count: 4210, max: 5000, type: 'security' },
  { id: 'g4', name: 'Logistics â€¢ Loading Dock 4', count: 6840, max: 12000, type: 'general' },
  { id: 'g5', name: 'R&D Wing â€¢ Restricted Lab', count: 1980, max: 8000, type: 'security' }
];

const FILTER_TABS = [
  { id: 'all', label: 'All Portals' },
  { id: 'security', label: 'High Security' },
  { id: 'general', label: 'General' }
];

export default function InteractiveHorizontalBarChart() {
  const [filter, setFilter] = useState('all'); // 'all' | 'security' | 'general'
  const [hoveredId, setHoveredId] = useState(null);

  const filteredGates = GATES_DATA.filter(g => filter === 'all' || g.type === filter);

  return (
    <div className={styles.chartCard}>
      {/* Header */}
      <div className={styles.chartCardHeader}>
        <div className={styles.chartTitleCol}>
          <div className={styles.chartBadgeRow}>
            <span className={styles.chartBadge}>Ranking & Capacity</span>
            <span className={styles.chartSubtitle}>Gate Saturation</span>
          </div>
          <h3 className={styles.chartTitle}>Terminal Load & Clearance Density</h3>
          <p className={styles.chartSubtitle}>
            Horizontal capacity gauges with proportional fill & real-time load thresholds
          </p>
        </div>

        <div className={styles.chartActionsRow}>
          {/* Animated Gliding Tab Selector */}
          <AppleSlidingTabs
            tabs={FILTER_TABS}
            activeId={filter}
            onChange={(newFilter) => setFilter(newFilter)}
            ariaLabel="Filter Gates"
          />
        </div>
      </div>

      {/* Horizontal Bar List with Outlined Well */}
      <div className={styles.chartCanvasWell}>
        <div className={styles.horizontalBarList}>
          {filteredGates.map((gate, index) => {
            const pct = Math.round((gate.count / gate.max) * 100);
            const isHovered = hoveredId === gate.id;

            // Apple HIG semantic status colors (theme-aware)
            let fillColor = 'var(--system-blue)';
            if (pct > 90) fillColor = 'var(--system-red)'; // Critical load
            else if (pct > 75) fillColor = '#FF9500'; // Elevated load (Apple systemOrange)
            else if (pct > 40) fillColor = 'var(--system-blue)'; // Nominal load (Deep Navy)
            else fillColor = 'var(--system-green)'; // Optimal capacity

            return (
              <div
                key={gate.id}
                className={styles.hBarRow}
                onMouseEnter={() => setHoveredId(gate.id)}
                onMouseLeave={() => setHoveredId(null)}
              >
                <div className={styles.hBarLabelRow}>
                  <span className={styles.hBarName}>
                    <span className={styles.hBarRank}>#{index + 1}</span>
                    {gate.name}
                  </span>
                  <span className={styles.hBarStat}>
                    <span className={styles.hBarStatCount}>{gate.count.toLocaleString()}</span>
                    <span className={styles.hBarStatMax}> / {gate.max.toLocaleString()}</span>
                  </span>
                </div>

                {/* AOS / iOS Progress Track & Circular Knob */}
                <div className={styles.hBarTrackContainer}>
                  <div className={styles.hBarTrack}>
                    <div
                      className={styles.hBarFill}
                      style={{
                        width: `${pct}%`,
                        background: fillColor
                      }}
                    />
                  </div>
                  <div
                    className={`${styles.hBarCircle} ${isHovered ? styles.hBarCircleHovered : ''}`}
                    style={{
                      left: `clamp(22px, ${pct}%, calc(100% - 22px))`,
                      color: fillColor
                    }}
                  >
                    {pct}%
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
