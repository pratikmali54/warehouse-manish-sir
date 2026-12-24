'use client';

import React, { useState } from 'react';
import styles from './charts.module.css';

const DONUT_DATA = [
  { id: 'bio', name: 'Biometric Pass', shortName: 'Biometric', value: 4420, percent: 44, color: 'var(--system-blue)' },
  { id: 'nfc', name: 'Smart NFC Badge', shortName: 'NFC Badge', value: 2810, percent: 28, color: '#34C759' },
  { id: 'qr', name: 'Mobile QR Pass', shortName: 'Mobile QR', value: 1810, percent: 18, color: '#FF9F0A' },
  { id: 'escort', name: 'Escorted Access', shortName: 'Escorted', value: 1010, percent: 10, color: '#AF52DE' }
];

export default function InteractiveDonutChart() {
  const [activeId, setActiveId] = useState(null);

  const total = DONUT_DATA.reduce((acc, d) => acc + d.value, 0);
  const activeItem = activeId ? DONUT_DATA.find((d) => d.id === activeId) : null;

  const size = 172;
  const center = size / 2;
  const radius = 74;
  const innerRadius = 50;

  const arcs = DONUT_DATA.reduce((acc, d) => {
    const startAngle = acc.length === 0 ? -90 : acc[acc.length - 1].endAngle;
    const angle = (d.value / total) * 360;
    const endAngle = startAngle + angle;

    const startRad = (startAngle * Math.PI) / 180;
    const endRad = (endAngle * Math.PI) / 180;

    const isHovered = activeId === d.id;
    const explodeOffset = isHovered ? 4.5 : 0;
    const midRad = (((startAngle + endAngle) / 2) * Math.PI) / 180;
    const offsetX = Math.cos(midRad) * explodeOffset;
    const offsetY = Math.sin(midRad) * explodeOffset;

    const x1 = center + offsetX + radius * Math.cos(startRad);
    const y1 = center + offsetY + radius * Math.sin(startRad);
    const x2 = center + offsetX + radius * Math.cos(endRad);
    const y2 = center + offsetY + radius * Math.sin(endRad);

    const x3 = center + offsetX + innerRadius * Math.cos(endRad);
    const y3 = center + offsetY + innerRadius * Math.sin(endRad);
    const x4 = center + offsetX + innerRadius * Math.cos(startRad);
    const y4 = center + offsetY + innerRadius * Math.sin(startRad);

    const largeArc = angle > 180 ? 1 : 0;

    const pathData = [
      `M ${x1} ${y1}`,
      `A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}`,
      `L ${x3} ${y3}`,
      `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${x4} ${y4}`,
      'Z'
    ].join(' ');

    acc.push({ ...d, pathData, startAngle, endAngle });
    return acc;
  }, []);

  return (
    <div className={styles.chartCard}>
      <div className={styles.chartCardHeader}>
        <div className={styles.chartTitleCol}>
          <div className={styles.chartBadgeRow}>
            <span className={styles.chartBadge}>Distribution</span>
          </div>
          <h3 className={styles.chartTitle}>Credential Medium Breakdown</h3>
          <p className={styles.chartSubtitle}>
            Active check-in pass share across verification channels
          </p>
        </div>
      </div>

      <div className={styles.chartCanvasWell}>
        <div className={styles.donutLayoutRow}>
          <div className={styles.donutSvgContainer}>
            <svg
              viewBox={`0 0 ${size} ${size}`}
              width={size}
              height={size}
              style={{ overflow: 'visible', width: '100%', height: 'auto', display: 'block' }}
            >
              {arcs.map((arc) => (
                <path
                  key={arc.id}
                  d={arc.pathData}
                  fill={arc.color}
                  opacity={activeId === null || activeId === arc.id ? 1 : 0.45}
                  stroke="var(--card-bg)"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  style={{
                    transition: 'all 240ms cubic-bezier(0.16, 1, 0.3, 1)',
                    cursor: 'var(--apple-cursor-pointer)'
                  }}
                  onMouseEnter={() => setActiveId(arc.id)}
                  onMouseLeave={() => setActiveId(null)}
                />
              ))}
            </svg>

            <div className={styles.donutCenterLabel}>
              <span className={styles.donutCenterValue}>
                {activeItem ? `${activeItem.percent}%` : total.toLocaleString()}
              </span>
              <span className={styles.donutCenterSubtext}>
                {activeItem ? activeItem.shortName : 'Total Passes'}
              </span>
            </div>
          </div>

          <div className={styles.donutLegendList}>
            {DONUT_DATA.map((item) => {
              const isActive = activeId === item.id;
              return (
                <div
                  key={item.id}
                  className={`${styles.donutLegendItem} ${isActive ? styles.donutLegendItemActive : ''}`}
                  onMouseEnter={() => setActiveId(item.id)}
                  onMouseLeave={() => setActiveId(null)}
                >
                  <div className={styles.donutLegendLeft}>
                    <span className={styles.donutLegendDot} style={{ background: item.color }} />
                    <span className={styles.donutLegendName}>{item.name}</span>
                  </div>
                  <div className={styles.donutLegendRight}>
                    <span
                      className={styles.donutPillBadge}
                      style={{ color: item.color, background: 'var(--system-secondary-bg)' }}
                    >
                      {item.percent}%
                    </span>
                    <span className={styles.donutCountText}>
                      {item.value.toLocaleString()}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className={styles.donutStripTrack} style={{ marginTop: 12 }}>
          {DONUT_DATA.map((item) => (
            <div
              key={item.id}
              className={styles.donutStripSegment}
              style={{
                width: `${item.percent}%`,
                background: item.color,
                opacity: activeId === null || activeId === item.id ? 1 : 0.35
              }}
              onMouseEnter={() => setActiveId(item.id)}
              onMouseLeave={() => setActiveId(null)}
              title={`${item.name}: ${item.percent}% (${item.value.toLocaleString()})`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
