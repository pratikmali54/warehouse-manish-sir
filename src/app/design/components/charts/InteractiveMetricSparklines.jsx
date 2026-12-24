'use client';

import React, { useState } from 'react';
import { Users, Zap, ShieldCheck, Key, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import styles from './charts.module.css';

const SPARKLINES = [
  {
    id: 'checkins',
    title: 'Checked-In Visitors',
    value: '48,210',
    trend: '+14.2%',
    lowerIsBetter: false,
    icon: Users,
    color: 'var(--system-blue)',
    points: [31200, 33400, 35800, 38100, 39600, 41200, 42900, 44100, 45600, 46800, 47500, 48210],
    format: (val) => Math.round(val).toLocaleString(),
  },
  {
    id: 'latency',
    title: 'Pass Verification Latency',
    value: '1.2ms',
    trend: '-28.4%',
    lowerIsBetter: true, // Lower latency is better, so negative delta renders green
    icon: Zap,
    color: '#34C759',
    points: [4.2, 3.8, 3.2, 2.9, 2.4, 2.1, 1.8, 1.6, 1.4, 1.3, 1.2, 1.2],
    format: (val) => `${val.toFixed(1)}ms`,
  },
  {
    id: 'compliance',
    title: 'Pass Signature Integrity',
    value: '99.94%',
    trend: '+0.12%',
    lowerIsBetter: false,
    icon: ShieldCheck,
    color: '#AF52DE',
    points: [98.8, 99.1, 99.0, 99.2, 99.4, 99.5, 99.6, 99.8, 99.8, 99.9, 99.94, 99.94],
    format: (val) => `${val.toFixed(2)}%`,
  },
  {
    id: 'tokens',
    title: 'Active Session Passes',
    value: '3,480',
    trend: '+8.6%',
    lowerIsBetter: false,
    icon: Key,
    color: '#5AC8FA',
    points: [2400, 2550, 2700, 2680, 2900, 3050, 3180, 3240, 3350, 3420, 3450, 3480],
    format: (val) => Math.round(val).toLocaleString(),
  },
];

/** Derives arrow direction and semantic sentiment from the numeric delta and metric polarity. */
function getTrendMeta(trend, lowerIsBetter = false) {
  const numericDelta = Number.parseFloat(String(trend).replace(/[^\d.+-]/g, ''));
  const isNegative = Number.isFinite(numericDelta) && numericDelta < 0;
  const isGood = lowerIsBetter ? isNegative : !isNegative;

  return { isNegative, isGood };
}

/** Converts coordinate points into a smooth Catmull-Rom cubic Bezier SVG path. */
function buildSmoothPath(coords) {
  if (coords.length === 0) return '';
  if (coords.length === 1) return `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;

  let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[Math.max(i - 1, 0)];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[Math.min(i + 2, coords.length - 1)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export default function InteractiveMetricSparklines() {
  const [hoveredData, setHoveredData] = useState({});

  const width = 200;
  const height = 52;
  const padX = 5;
  const topPad = 7;
  const bottomPad = 8;

  const renderSparkline = (spark) => {
    const min = Math.min(...spark.points);
    const max = Math.max(...spark.points);
    const range = max - min || 1;

    const coords = spark.points.map((val, i) => {
      const x = (i / (spark.points.length - 1)) * (width - padX * 2) + padX;
      const y = height - bottomPad - ((val - min) / range) * (height - topPad - bottomPad);
      return { x, y, val };
    });

    const linePath = buildSmoothPath(coords);
    const lastPt = coords[coords.length - 1];
    const firstPt = coords[0];
    const areaPath = `${linePath} L ${lastPt.x.toFixed(1)} ${height - 2} L ${firstPt.x.toFixed(1)} ${height - 2} Z`;

    const activeHoverIndex = hoveredData[spark.id];
    const activePoint = activeHoverIndex !== undefined ? coords[activeHoverIndex] : lastPt;
    const isScrubbing = activeHoverIndex !== undefined;
    const gradId = `spark-grad-${spark.id}`;

    const handlePointerMove = (e) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const clientX = e.clientX ?? e.touches?.[0]?.clientX;
      if (clientX === undefined) return;
      const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const idx = Math.round(pct * (spark.points.length - 1));
      setHoveredData((prev) => ({ ...prev, [spark.id]: idx }));
    };

    return (
      <div
        className={styles.sparkChartWrap}
        onPointerMove={handlePointerMove}
        onPointerLeave={() =>
          setHoveredData((prev) => {
            const next = { ...prev };
            delete next[spark.id];
            return next;
          })
        }
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: '100%', height: '100%', overflow: 'visible' }}
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={spark.color} stopOpacity="0.22" />
              <stop offset="100%" stopColor={spark.color} stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Subtle reference baseline */}
          <line
            x1={padX}
            y1={height - 2}
            x2={width - padX}
            y2={height - 2}
            stroke="rgba(120, 120, 128, 0.16)"
            strokeWidth="1"
            strokeDasharray="2.5 3"
          />

          {/* Soft gradient area fill */}
          <path d={areaPath} fill={`url(#${gradId})`} />

          {/* Vertical magnetic scrubber hairline */}
          {isScrubbing && (
            <line
              x1={activePoint.x}
              y1={topPad - 2}
              x2={activePoint.x}
              y2={height - 2}
              stroke={spark.color}
              strokeOpacity="0.4"
              strokeWidth="1.2"
              strokeDasharray="2 2"
            />
          )}

          {/* Smooth cubic Bezier curve */}
          <path
            d={linePath}
            fill="none"
            stroke={spark.color}
            strokeWidth="2.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Endpoint or active scrubbed point dot */}
          <circle
            cx={activePoint.x}
            cy={activePoint.y}
            r={isScrubbing ? 4.2 : 3.2}
            fill={spark.color}
            stroke="var(--card-bg)"
            strokeWidth="2"
          />
        </svg>
      </div>
    );
  };

  return (
    <div className={styles.sparklinesGrid}>
      {SPARKLINES.map((spark) => {
        const Icon = spark.icon;
        const activeHoverIndex = hoveredData[spark.id];
        const { isNegative, isGood } = getTrendMeta(spark.trend, spark.lowerIsBetter);
        const displayVal =
          activeHoverIndex !== undefined
            ? spark.format(spark.points[activeHoverIndex])
            : spark.value;

        return (
          <div key={spark.id} className={styles.sparkCard}>
            <div className={styles.sparkHeader}>
              <div className={styles.sparkIconBadge} style={{ color: spark.color }}>
                <Icon size={13} strokeWidth={2.2} />
              </div>
              <span className={styles.sparkTitle}>{spark.title}</span>
            </div>

            <div className={styles.sparkValueRow}>
              <span className={styles.sparkNumber}>{displayVal}</span>
              <span
                className={`${styles.sparkTrend} ${
                  isGood ? styles.sparkTrendUp : styles.sparkTrendDown
                }`}
              >
                {isNegative ? <ArrowDownRight size={13} /> : <ArrowUpRight size={13} />}
                {spark.trend}
              </span>
            </div>

            {renderSparkline(spark)}
          </div>
        );
      })}
    </div>
  );
}
