'use client';

import React, { useState, useRef } from 'react';
import AppleSlidingTabs from './AppleSlidingTabs';
import styles from './charts.module.css';

const RADAR_AXES = [
  { key: 'encryption', label: 'Cryptography', current: 96, target: 90 },
  { key: 'latency', label: 'API Latency', current: 88, target: 80 },
  { key: 'access', label: 'Access Control', current: 92, target: 85 },
  { key: 'throughput', label: 'Flow Capacity', current: 82, target: 90 },
  { key: 'compliance', label: 'SOC2 / ISO', current: 98, target: 95 },
  { key: 'resilience', label: 'Tamper Audit', current: 94, target: 85 }
];

const RADAR_TABS = [
  { id: 'current', label: 'Live Posture' },
  { id: 'sla', label: 'Target SLA' }
];

export default function InteractiveRadarChart() {
  const [activeTab, setActiveTab] = useState('sla');
  const [hoveredAxis, setHoveredAxis] = useState(null);
  const containerRef = useRef(null);

  const showTarget = activeTab === 'sla';

  const viewW = 340;
  const viewH = 248;
  const centerX = viewW / 2;
  const centerY = viewH / 2;
  const radius = 72;
  const numAxes = RADAR_AXES.length;

  const getCoordinates = (index, value) => {
    const angle = (index / numAxes) * 2 * Math.PI - Math.PI / 2;
    const r = (value / 100) * radius;
    return {
      x: centerX + r * Math.cos(angle),
      y: centerY + r * Math.sin(angle),
      angle
    };
  };

  const currentPoints = RADAR_AXES.map((axis, i) => getCoordinates(i, axis.current));
  const targetPoints = RADAR_AXES.map((axis, i) => getCoordinates(i, axis.target));

  const currentPath =
    currentPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') + ' Z';
  const targetPath =
    targetPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') + ' Z';

  const handlePointerMove = (e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const clientX = e.clientX ?? e.touches?.[0]?.clientX;
    const clientY = e.clientY ?? e.touches?.[0]?.clientY;
    if (clientX === undefined || clientY === undefined) return;

    const mouseX = (clientX - rect.left) * (viewW / rect.width);
    const mouseY = (clientY - rect.top) * (viewH / rect.height);

    let closestIdx = 0;
    let closestDistSq = Infinity;

    currentPoints.forEach((pt, idx) => {
      const dx = mouseX - pt.x;
      const dy = mouseY - pt.y;
      const distSq = dx * dx + dy * dy;
      if (distSq < closestDistSq) {
        closestDistSq = distSq;
        closestIdx = idx;
      }
    });

    setHoveredAxis(closestIdx);
  };

  const getTooltipStyle = (idx) => {
    if (idx === null || !currentPoints[idx]) return null;
    const pt = currentPoints[idx];
    const leftPct = Math.max(18, Math.min(82, (pt.x / viewW) * 100));
    const topPct = Math.max(18, Math.min(82, (pt.y / viewH) * 100));
    const isTop = pt.y < centerY;
    return {
      left: `${leftPct}%`,
      top: `${topPct}%`,
      transform: isTop ? 'translate(-50%, 14px)' : 'translate(-50%, -115%)',
    };
  };

  const tooltipStyle = getTooltipStyle(hoveredAxis);

  return (
    <div className={styles.chartCard}>
      <div className={styles.chartCardHeader}>
        <div className={styles.chartTitleCol}>
          <div className={styles.chartBadgeRow}>
            <span className={styles.chartBadge}>Compliance</span>
          </div>
          <h3 className={styles.chartTitle}>Security Posture</h3>
          <p className={styles.chartSubtitle}>
            Six-axis facility compliance & latency SLA coverage
          </p>
        </div>

        <div className={styles.chartActionsRow}>
          <AppleSlidingTabs
            tabs={RADAR_TABS}
            activeId={activeTab}
            onChange={(tab) => setActiveTab(tab)}
            ariaLabel="Radar Mode"
          />
        </div>
      </div>

      <div className={styles.legendRow}>
        <div className={styles.legendItem}>
          <span className={styles.legendSwatch} style={{ background: 'var(--system-blue)' }} />
          <span>Active Node</span>
        </div>
        {showTarget && (
          <div className={styles.legendItem}>
            <span className={styles.legendSwatch} style={{ background: '#34C759' }} />
            <span>Target Baseline</span>
          </div>
        )}
      </div>

      <div
        className={`${styles.chartSvgWrap} ${styles.chartCanvasWell}`}
        style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', position: 'relative' }}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setHoveredAxis(null)}
      >
        <div
          ref={containerRef}
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: viewW,
            aspectRatio: `${viewW} / ${viewH}`,
          }}
        >
          <svg
            viewBox={`0 0 ${viewW} ${viewH}`}
            style={{ width: '100%', height: '100%', display: 'block', overflow: 'visible' }}
          >
            {[0.2, 0.4, 0.6, 0.8, 1.0].map((level) => {
              const ringPoints = Array.from({ length: numAxes }).map((_, i) =>
                getCoordinates(i, level * 100)
              );
              const ringPath =
                ringPoints
                  .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
                  .join(' ') + ' Z';
              return (
                <path
                  key={level}
                  d={ringPath}
                  fill="none"
                  stroke="var(--separator-subtle)"
                  strokeWidth="1"
                  strokeDasharray={level === 1 ? 'none' : '3 3'}
                />
              );
            })}

            {RADAR_AXES.map((axis, i) => {
              const outer = getCoordinates(i, 100);
              return (
                <line
                  key={axis.key}
                  x1={centerX}
                  y1={centerY}
                  x2={outer.x}
                  y2={outer.y}
                  stroke="var(--separator-subtle)"
                  strokeWidth="1"
                />
              );
            })}

            {showTarget && (
              <path
                d={targetPath}
                fill="rgba(52, 199, 89, 0.12)"
                stroke="#34C759"
                strokeWidth="1.8"
                strokeDasharray="4 3"
                style={{ transition: 'all 320ms cubic-bezier(0.16, 1, 0.3, 1)' }}
              />
            )}

            <path
              d={currentPath}
              fill="rgba(41, 54, 125, 0.22)"
              stroke="var(--system-blue)"
              strokeWidth="2.2"
              style={{ transition: 'all 320ms cubic-bezier(0.16, 1, 0.3, 1)' }}
            />

            {hoveredAxis !== null && (
              <line
                x1={centerX}
                y1={centerY}
                x2={currentPoints[hoveredAxis].x}
                y2={currentPoints[hoveredAxis].y}
                stroke="var(--system-blue)"
                strokeWidth="2"
                opacity="0.8"
              />
            )}

            {RADAR_AXES.map((axis, i) => {
              const cur = currentPoints[i];
              const isHovered = hoveredAxis === i;
              return (
                <circle
                  key={axis.key}
                  cx={cur.x}
                  cy={cur.y}
                  r={isHovered ? 6 : 3.8}
                  fill="var(--system-blue)"
                  stroke="var(--card-bg)"
                  strokeWidth="2"
                  style={{ transition: 'r 180ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                />
              );
            })}

            {RADAR_AXES.map((axis, i) => {
              const angle = (i / numAxes) * 2 * Math.PI - Math.PI / 2;
              const cos = Math.cos(angle);
              const sin = Math.sin(angle);
              const labelDist = radius * 1.28;
              const lx = centerX + labelDist * cos;
              const ly = centerY + labelDist * sin;

              let textAnchor = 'middle';
              let dy = 4;
              if (cos > 0.25) textAnchor = 'start';
              else if (cos < -0.25) textAnchor = 'end';

              if (sin < -0.6) dy = -6;
              else if (sin > 0.6) dy = 13;

              const isHovered = hoveredAxis === i;

              return (
                <text
                  key={axis.key}
                  x={lx}
                  y={ly + dy}
                  textAnchor={textAnchor}
                  fontSize="10.5"
                  fontFamily="var(--font-secondary)"
                  fontWeight={isHovered ? '700' : '600'}
                  fill={isHovered ? 'var(--label)' : 'var(--label-secondary)'}
                  style={{ transition: 'fill 160ms ease', userSelect: 'none' }}
                >
                  {axis.label}
                </text>
              );
            })}
          </svg>

          {hoveredAxis !== null && tooltipStyle && (
            <div
              className={styles.chartTooltipPopover}
              style={{
                left: tooltipStyle.left,
                top: tooltipStyle.top,
                transform: tooltipStyle.transform,
                pointerEvents: 'none',
                transition: 'left 120ms ease, top 120ms ease, transform 120ms ease',
              }}
            >
              <div className={styles.tooltipHeader}>{RADAR_AXES[hoveredAxis].label}</div>
              <div className={styles.tooltipRow}>
                <span>Score:</span>
                <span className={styles.tooltipValue}>{RADAR_AXES[hoveredAxis].current} / 100</span>
              </div>
              {showTarget && (
                <div className={styles.tooltipRow} style={{ color: '#34C759' }}>
                  <span>Target SLA:</span>
                  <span className={styles.tooltipValue}>{RADAR_AXES[hoveredAxis].target} / 100</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
