'use client';

import React, { useState, useMemo } from 'react';
import { X } from 'lucide-react';
import styles from './charts.module.css';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEEKS_COUNT = 16;

export default function InteractiveHeatmap() {
  // Generate realistic facility density data
  const matrixData = useMemo(() => {
    const data = [];
    for (let day = 0; day < 7; day++) {
      for (let week = 0; week < WEEKS_COUNT; week++) {
        // Business hours & weekday patterns
        const isWeekend = day >= 5;
        const base = isWeekend ? 10 : 70;
        const variation = Math.sin((week / 3) + day) * 35;
        const count = Math.max(0, Math.round(base + variation + ((day * 7 + week * 13) % 40)));
        data.push({ day, week, count });
      }
    }
    return data;
  }, []);

  const maxVal = Math.max(...matrixData.map(d => d.count)) || 1;

  // Selection & Hover States
  const defaultCell = useMemo(() => {
    return matrixData.find(d => d.day === 1 && d.week === 1) || matrixData[0] || { day: 1, week: 1, count: 124 };
  }, [matrixData]);

  const [selectedCell, setSelectedCell] = useState(null);
  const [hoveredCell, setHoveredCell] = useState(null);

  // Active cell: Hovered cell has preview priority, otherwise locked selected cell, otherwise default
  const activeCell = hoveredCell || selectedCell || defaultCell;
  const isPreviewing = hoveredCell !== null && (!selectedCell || hoveredCell.day !== selectedCell.day || hoveredCell.week !== selectedCell.week);

  // Compute color based on intensity (Apple HIG Solid Navy ramp)
  const getCellBg = (count) => {
    if (count === 0) return 'var(--system-secondary-bg)';
    const ratio = count / maxVal;
    if (ratio < 0.25) return 'rgba(41, 54, 125, 0.18)';
    if (ratio < 0.5) return 'rgba(41, 54, 125, 0.42)';
    if (ratio < 0.75) return 'rgba(41, 54, 125, 0.72)';
    return 'var(--system-blue)';
  };

  const intensityPct = Math.round((activeCell.count / maxVal) * 100);

  return (
    <div className={`${styles.chartCard} ${styles.heatmapCard}`}>
      {/* Header */}
      <div className={styles.chartCardHeader}>
        <div className={styles.chartTitleCol}>
          <div className={styles.chartBadgeRow}>
            <span className={styles.chartBadge}>Density Matrix</span>
            <span className={styles.chartSubtitle}>Temporal Distribution</span>
          </div>
          <h3 className={styles.chartTitle}>Perimeter Activity Intensity Heatmap</h3>
          <p className={styles.chartSubtitle}>
            16-week matrix distribution of attestation events across active facility operating hours
          </p>
        </div>
      </div>

      {/* Heatmap Grid & Compact Info Box enclosed together in Outlined Well */}
      <div className={`${styles.chartCanvasWell} ${styles.heatmapCanvasWell}`}>
        <div className={styles.heatmapContainer}>
          <div className={styles.heatmapLayoutRow}>
            {/* Left Column: Heatmap Matrix & Scale */}
            <div className={styles.heatmapMatrixCol}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                {/* Day Labels aligned with grid rows */}
                <div style={{ display: 'grid', gridTemplateRows: 'repeat(7, 18px)', gap: 4, paddingTop: 6, paddingBottom: 6 }}>
                  {DAYS.map((day, i) => (
                    <span
                      key={day}
                      style={{
                        fontSize: 10,
                        fontFamily: 'var(--font-secondary)',
                        color: 'var(--label-secondary)',
                        lineHeight: '18px',
                        height: 18,
                        textAlign: 'right',
                        paddingRight: 4,
                        visibility: i % 2 === 0 ? 'visible' : 'hidden'
                      }}
                    >
                      {day}
                    </span>
                  ))}
                </div>

                {/* Matrix Cells */}
                <div
                  className={styles.heatmapGrid}
                  onMouseLeave={() => setHoveredCell(null)}
                >
                  {matrixData.map((cell) => {
                    const bg = getCellBg(cell.count);
                    const isSelected = selectedCell && selectedCell.day === cell.day && selectedCell.week === cell.week;
                    const isHovered = hoveredCell && hoveredCell.day === cell.day && hoveredCell.week === cell.week;

                    let cellStyleClass = styles.heatmapCell;
                    if (isSelected) {
                      cellStyleClass = `${styles.heatmapCell} ${styles.heatmapCellSelected}`;
                    } else if (isHovered) {
                      cellStyleClass = `${styles.heatmapCell} ${styles.heatmapCellHovered}`;
                    }

                    return (
                      <div
                        key={`${cell.day}-${cell.week}`}
                        className={cellStyleClass}
                        style={{ background: bg }}
                        onMouseEnter={() => setHoveredCell(cell)}
                        onClick={() => setSelectedCell(cell)}
                        title={`${DAYS[cell.day]}, Week ${cell.week + 1}: ${cell.count} authentications (Click to select)`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Legend Scale */}
              <div className={styles.heatmapScaleRow} style={{ marginTop: 4 }}>
                <span>Less</span>
                <div className={styles.heatmapScaleCell} style={{ background: 'var(--system-secondary-bg)' }} />
                <div className={styles.heatmapScaleCell} style={{ background: 'rgba(41, 54, 125, 0.18)' }} />
                <div className={styles.heatmapScaleCell} style={{ background: 'rgba(41, 54, 125, 0.42)' }} />
                <div className={styles.heatmapScaleCell} style={{ background: 'rgba(41, 54, 125, 0.72)' }} />
                <div className={styles.heatmapScaleCell} style={{ background: 'var(--system-blue)' }} />
                <span>More</span>
              </div>
            </div>

            {/* Right Column: Compact Persistent In-Canvas Inspector Box with Clear Button */}
            <div className={styles.heatmapInspectorCard}>
              <div className={styles.heatmapInspectorHeader}>
                <span className={styles.heatmapInspectorBadge}>
                  {selectedCell ? (isPreviewing ? 'Preview' : 'Selected') : hoveredCell ? 'Preview' : 'Overview'}
                </span>

                {selectedCell ? (
                  <button
                    type="button"
                    className={styles.heatmapClearBtn}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCell(null);
                      setHoveredCell(null);
                    }}
                    title="Clear selected cell"
                    aria-label="Clear selection"
                  >
                    <X size={11} strokeWidth={2.4} />
                    <span>Clear</span>
                  </button>
                ) : (
                  <span className={styles.heatmapInspectorHint}>
                    {hoveredCell ? 'Click to select' : 'Click cell to select'}
                  </span>
                )}
              </div>

              <div className={styles.heatmapInspectorDay}>
                {DAYS[activeCell.day]}, Week {activeCell.week + 1}
              </div>

              <div className={styles.heatmapInspectorValueRow}>
                <span className={styles.heatmapInspectorNumber}>
                  {activeCell.count.toLocaleString()}
                </span>
                <span className={styles.heatmapInspectorUnit}>authentications</span>
              </div>

              {/* Intensity Meter */}
              <div className={styles.heatmapMeterWrap}>
                <div className={styles.heatmapMeterHeader}>
                  <span>Density Intensity</span>
                  <span style={{ fontWeight: 700, color: 'var(--label)' }}>
                    {intensityPct}%
                  </span>
                </div>
                <div className={styles.heatmapMeterTrack}>
                  <div
                    className={styles.heatmapMeterFill}
                    style={{
                      width: `${intensityPct}%`,
                      background: getCellBg(activeCell.count)
                    }}
                  />
                </div>
              </div>

              {/* Secondary Stats Grid */}
              <div className={styles.heatmapStatsGrid}>
                <div className={styles.heatmapStatPill}>
                  <span className={styles.heatmapStatLabel}>Traffic Level</span>
                  <span className={styles.heatmapStatVal}>
                    {activeCell.count > maxVal * 0.75
                      ? 'Peak Load'
                      : activeCell.count > maxVal * 0.45
                      ? 'Elevated Flow'
                      : 'Nominal Flow'}
                  </span>
                </div>
                <div className={styles.heatmapStatPill}>
                  <span className={styles.heatmapStatLabel}>Protocol Status</span>
                  <span className={styles.heatmapStatVal} style={{ color: '#34C759' }}>
                    ✓ 100% Verified
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
