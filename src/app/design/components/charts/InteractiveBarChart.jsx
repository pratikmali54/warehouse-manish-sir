'use client';

import React, { useState } from 'react';
import AppleSlidingTabs from './AppleSlidingTabs';
import styles from './charts.module.css';

const BAR_DATA = [
  { label: '08:00', visitor: 85, employee: 240, contractor: 45 },
  { label: '10:00', visitor: 240, employee: 580, contractor: 120 },
  { label: '12:00', visitor: 380, employee: 490, contractor: 160 },
  { label: '14:00', visitor: 290, employee: 420, contractor: 140 },
  { label: '16:00', visitor: 190, employee: 620, contractor: 90 },
  { label: '18:00', visitor: 110, employee: 310, contractor: 50 },
  { label: '20:00', visitor: 40, employee: 90, contractor: 20 }
];

const SERIES_CONFIG = [
  { key: 'employee', label: 'Employees', color: 'var(--system-blue)' },
  { key: 'visitor', label: 'Visitors', color: '#34C759' },
  { key: 'contractor', label: 'Contractors', color: '#FF9F0A' }
];

const LAYOUT_TABS = [
  { id: 'grouped', label: 'Grouped' },
  { id: 'stacked', label: 'Stacked' }
];

export default function InteractiveBarChart() {
  const [layoutMode, setLayoutMode] = useState('grouped'); // 'grouped' | 'stacked'
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [mutedSeries, setMutedSeries] = useState({});

  const width = 760;
  const height = 260;
  const padding = { top: 20, right: 24, bottom: 32, left: 48 };

  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;

  const activeSeries = SERIES_CONFIG.filter(s => !mutedSeries[s.key]);

  // Compute Max
  const maxVal = layoutMode === 'stacked'
    ? Math.max(...BAR_DATA.map(d => 
        activeSeries.reduce((acc, s) => acc + (d[s.key] || 0), 0)
      )) * 1.15
    : Math.max(...BAR_DATA.map(d => 
        Math.max(...activeSeries.map(s => d[s.key] || 0))
      )) * 1.15;

  const numGroups = BAR_DATA.length;
  const groupWidth = chartW / numGroups;
  const barPadding = groupWidth * 0.22;
  const usableWidth = groupWidth - barPadding;

  const getBarH = (val) => (val / (maxVal || 1)) * chartH;

  const toggleSeries = (key) => {
    setMutedSeries(prev => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className={styles.chartCard}>
      {/* Header */}
      <div className={styles.chartCardHeader}>
        <div className={styles.chartTitleCol}>
          <div className={styles.chartBadgeRow}>
            <span className={styles.chartBadge}>Categorical Matrix</span>
            <span className={styles.chartSubtitle}>Cohort Breakdown</span>
          </div>
          <h3 className={styles.chartTitle}>Perimeter Clearance by Cohort</h3>
          <p className={styles.chartSubtitle}>
            Interactive grouped and stacked bar metrics with tactile hover inspection
          </p>
        </div>

        <div className={styles.chartActionsRow}>
          {/* Animated Gliding Tab Selector */}
          <AppleSlidingTabs
            tabs={LAYOUT_TABS}
            activeId={layoutMode}
            onChange={(mode) => setLayoutMode(mode)}
            ariaLabel="Bar Chart Layout"
          />
        </div>
      </div>

      {/* Interactive Legend */}
      <div className={styles.legendRow}>
        {SERIES_CONFIG.map(s => (
          <button
            key={s.key}
            type="button"
            onClick={() => toggleSeries(s.key)}
            className={`${styles.legendItem} ${mutedSeries[s.key] ? styles.legendItemMuted : ''}`}
            aria-pressed={!mutedSeries[s.key]}
          >
            <span className={styles.legendSwatch} style={{ background: s.color }} />
            <span>{s.label}</span>
          </button>
        ))}
      </div>

      {/* SVG Container with Outlined Well */}
      <div className={`${styles.chartSvgWrap} ${styles.chartCanvasWell}`}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className={styles.chartSvg}
          preserveAspectRatio="none"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          {/* Gridlines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = padding.top + chartH * ratio;
            const val = Math.round(maxVal * (1 - ratio));
            return (
              <g key={ratio}>
                <line
                  x1={padding.left}
                  y1={y}
                  x2={padding.left + chartW}
                  y2={y}
                  stroke="var(--separator-subtle)"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <text
                  x={padding.left - 10}
                  y={y + 3.5}
                  textAnchor="end"
                  fill="var(--label-secondary)"
                  fontSize="10"
                  fontFamily="var(--font-secondary)"
                >
                  {val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}
                </text>
              </g>
            );
          })}

          {/* Render Bars with Smooth CSS Shape Transitions */}
          {BAR_DATA.map((d, gIdx) => {
            const groupX = padding.left + gIdx * groupWidth + barPadding / 2;
            const isHovered = hoveredIdx === gIdx;
            const isAnyHovered = hoveredIdx !== null;
            const groupOpacity = !isAnyHovered || isHovered ? 1 : 0.42;

            const singleBarW = usableWidth / (activeSeries.length || 1);
            let runningStackH = 0;

            return (
              <g
                key={gIdx}
                opacity={groupOpacity}
                style={{ transition: 'opacity 180ms ease' }}
                onMouseEnter={() => setHoveredIdx(gIdx)}
              >
                {/* Column background hover highlight */}
                {isHovered && (
                  <rect
                    x={padding.left + gIdx * groupWidth}
                    y={padding.top}
                    width={groupWidth}
                    height={chartH}
                    fill="var(--system-secondary-bg)"
                    opacity="0.6"
                    rx="8"
                    style={{ transition: 'opacity 180ms ease' }}
                  />
                )}

                {activeSeries.map((s, sIdx) => {
                  const val = d[s.key] || 0;
                  const barH = Math.max(2, getBarH(val));

                  let x, y, barW;
                  if (layoutMode === 'grouped') {
                    x = groupX + sIdx * singleBarW + 1.5;
                    y = padding.top + chartH - barH;
                    barW = Math.max(2, singleBarW - 3);
                  } else {
                    // Stacked with refined horizontal column width and 3px vertical segment gap
                    const stackedBarW = Math.round(usableWidth * 0.54);
                    x = groupX + (usableWidth - stackedBarW) / 2;
                    const segmentGap = sIdx > 0 && val > 0 ? 3 : 0;
                    runningStackH += barH + segmentGap;
                    y = padding.top + chartH - runningStackH;
                    barW = stackedBarW;
                  }

                  return (
                    <rect
                      key={s.key}
                      x={x}
                      y={y}
                      width={barW}
                      height={barH}
                      fill={s.color}
                      rx="4"
                      ry="4"
                      style={{
                        transition:
                          'x 380ms cubic-bezier(0.16, 1, 0.3, 1), y 380ms cubic-bezier(0.16, 1, 0.3, 1), width 380ms cubic-bezier(0.16, 1, 0.3, 1), height 380ms cubic-bezier(0.16, 1, 0.3, 1)'
                      }}
                    />
                  );
                })}
              </g>
            );
          })}

          {/* X Axis Labels */}
          {BAR_DATA.map((d, gIdx) => {
            const x = padding.left + gIdx * groupWidth + groupWidth / 2;
            return (
              <text
                key={gIdx}
                x={x}
                y={height - 10}
                textAnchor="middle"
                fill={hoveredIdx === gIdx ? 'var(--label)' : 'var(--label-secondary)'}
                fontWeight={hoveredIdx === gIdx ? '700' : '500'}
                fontSize="10.5"
                fontFamily="var(--font-secondary)"
              >
                {d.label}
              </text>
            );
          })}
        </svg>

        {/* Hover Tooltip Popover */}
        {hoveredIdx !== null && (
          <div
            className={styles.chartTooltipPopover}
            style={{
              left: `${((padding.left + hoveredIdx * groupWidth + groupWidth / 2) / width) * 100}%`,
              top: '40%'
            }}
          >
            <div className={styles.tooltipHeader}>{BAR_DATA[hoveredIdx].label} Cohorts</div>
            {activeSeries.map(s => (
              <div key={s.key} className={styles.tooltipRow}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span className={styles.tooltipDot} style={{ background: s.color }} />
                  {s.label}:
                </span>
                <span className={styles.tooltipValue}>
                  {BAR_DATA[hoveredIdx][s.key]?.toLocaleString()}
                </span>
              </div>
            ))}
            <div
              style={{
                borderTop: '1px solid var(--separator-subtle)',
                marginTop: 6,
                paddingTop: 4,
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 11,
                fontWeight: 700
              }}
            >
              <span>Total:</span>
              <span className={styles.tooltipValue}>
                {activeSeries
                  .reduce((acc, s) => acc + (BAR_DATA[hoveredIdx][s.key] || 0), 0)
                  .toLocaleString()}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
