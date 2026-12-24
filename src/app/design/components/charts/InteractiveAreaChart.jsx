'use client';

import React, { useState, useRef, useId, useEffect } from 'react';
import AppleSlidingTabs from './AppleSlidingTabs';
import styles from './charts.module.css';

const TIME_RANGES = {
  '24H': [
    { time: '00:00', primary: 140, secondary: 95 },
    { time: '03:00', primary: 80, secondary: 50 },
    { time: '06:00', primary: 210, secondary: 130 },
    { time: '09:00', primary: 580, secondary: 390 },
    { time: '12:00', primary: 740, secondary: 520 },
    { time: '15:00', primary: 890, secondary: 610 },
    { time: '18:00', primary: 640, secondary: 440 },
    { time: '21:00', primary: 320, secondary: 210 },
    { time: '23:59', primary: 180, secondary: 110 }
  ],
  '7D': [
    { time: 'Mon', primary: 3420, secondary: 2310 },
    { time: 'Tue AM', primary: 3890, secondary: 2650 },
    { time: 'Tue PM', primary: 4180, secondary: 2890 },
    { time: 'Wed', primary: 4890, secondary: 3420 },
    { time: 'Thu', primary: 4650, secondary: 3180 },
    { time: 'Fri', primary: 5620, secondary: 3940 },
    { time: 'Sat AM', primary: 3500, secondary: 2400 },
    { time: 'Sat PM', primary: 2840, secondary: 1820 },
    { time: 'Sun', primary: 2190, secondary: 1410 }
  ],
  '30D': [
    { time: 'Day 1', primary: 22000, secondary: 15200 },
    { time: 'Day 4', primary: 24500, secondary: 16800 },
    { time: 'Day 8', primary: 27200, secondary: 18300 },
    { time: 'Day 12', primary: 28900, secondary: 19400 },
    { time: 'Day 16', primary: 30100, secondary: 21000 },
    { time: 'Day 20', primary: 31200, secondary: 22100 },
    { time: 'Day 24', primary: 33400, secondary: 23600 },
    { time: 'Day 28', primary: 34600, secondary: 24800 },
    { time: 'Day 30', primary: 36800, secondary: 25900 }
  ],
  '90D': [
    { time: 'Wk 1', primary: 88000, secondary: 60000 },
    { time: 'Wk 2', primary: 94000, secondary: 64000 },
    { time: 'Wk 4', primary: 102000, secondary: 71000 },
    { time: 'Wk 6', primary: 110000, secondary: 76000 },
    { time: 'Wk 7', primary: 114000, secondary: 79000 },
    { time: 'Wk 9', primary: 121000, secondary: 84000 },
    { time: 'Wk 10', primary: 126000, secondary: 88000 },
    { time: 'Wk 11', primary: 130000, secondary: 90000 },
    { time: 'Wk 12', primary: 136000, secondary: 94000 }
  ]
};

const TIMEFRAME_TABS = ['24H', '7D', '30D', '90D'];

export default function InteractiveAreaChart() {
  const [selectedRange, setSelectedRange] = useState('24H');
  const [showPrimary, setShowPrimary] = useState(true);
  const [showSecondary, setShowSecondary] = useState(true);
  const [activeIndex, setActiveIndex] = useState(null);
  const containerRef = useRef(null);
  const animFrameRef = useRef(null);
  const gradientId1 = useId();
  const gradientId2 = useId();

  // Animated Points State for Shape Morphing
  const [displayPoints, setDisplayPoints] = useState(TIME_RANGES['24H']);
  const [displayMax, setDisplayMax] = useState(
    Math.max(...TIME_RANGES['24H'].map(d => Math.max(d.primary, d.secondary))) * 1.15
  );

  const prevPointsRef = useRef(TIME_RANGES['24H']);
  const prevMaxRef = useRef(displayMax);

  // Smooth Shape Morphing Animation on Tab Switch
  useEffect(() => {
    const targetData = TIME_RANGES[selectedRange];
    const targetMax = Math.max(...targetData.map(d => Math.max(d.primary, d.secondary))) * 1.15;
    const startData = prevPointsRef.current;
    const startMax = prevMaxRef.current;

    const startTime = performance.now();
    const duration = 380; // 380ms Apple spring duration

    const animateShape = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Apple cubic-bezier ease-out
      const ease = 1 - Math.pow(1 - progress, 3);

      const interpolated = targetData.map((targetItem, idx) => {
        const startItem = startData[idx] || targetItem;
        return {
          time: targetItem.time,
          primary: startItem.primary + (targetItem.primary - startItem.primary) * ease,
          secondary: startItem.secondary + (targetItem.secondary - startItem.secondary) * ease
        };
      });

      const currentMaxVal = startMax + (targetMax - startMax) * ease;

      setDisplayPoints(interpolated);
      setDisplayMax(currentMaxVal);

      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(animateShape);
      } else {
        prevPointsRef.current = targetData;
        prevMaxRef.current = targetMax;
      }
    };

    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    animFrameRef.current = requestAnimationFrame(animateShape);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [selectedRange]);

  const width = 760;
  const height = 260;
  const padding = { top: 20, right: 24, bottom: 32, left: 48 };

  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;

  const getX = (idx) => padding.left + (idx / (displayPoints.length - 1)) * chartW;
  const getY = (val) => padding.top + chartH - (val / (displayMax || 1)) * chartH;

  // Build smooth bezier curves
  const buildSmoothPath = (points) => {
    if (points.length === 0) return '';
    let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i === 0 ? 0 : i - 1];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[i + 2] || p2;

      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;

      d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
    }
    return d;
  };

  const primaryPoints = displayPoints.map((d, i) => ({ x: getX(i), y: getY(d.primary) }));
  const secondaryPoints = displayPoints.map((d, i) => ({ x: getX(i), y: getY(d.secondary) }));

  const primaryLine = buildSmoothPath(primaryPoints);
  const secondaryLine = buildSmoothPath(secondaryPoints);

  const primaryArea = `${primaryLine} L ${getX(displayPoints.length - 1)} ${padding.top + chartH} L ${getX(0)} ${padding.top + chartH} Z`;
  const secondaryArea = `${secondaryLine} L ${getX(displayPoints.length - 1)} ${padding.top + chartH} L ${getX(0)} ${padding.top + chartH} Z`;

  const handlePointerMove = (e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const clientX = e.clientX ?? e.touches?.[0]?.clientX;
    if (clientX === undefined) return;

    const relativeX = clientX - rect.left;
    const pct = Math.max(0, Math.min(1, (relativeX - (padding.left * (rect.width / width))) / (chartW * (rect.width / width))));
    const index = Math.round(pct * (displayPoints.length - 1));
    setActiveIndex(index);
  };

  const activeData = activeIndex !== null ? displayPoints[activeIndex] : null;

  return (
    <div className={styles.chartCard}>
      {/* Header */}
      <div className={styles.chartCardHeader}>
        <div className={styles.chartTitleCol}>
          <div className={styles.chartBadgeRow}>
            <span className={styles.chartBadge}>Time-Series Telemetry</span>
            <span className={styles.chartSubtitle}>Real-time Flow</span>
          </div>
          <h3 className={styles.chartTitle}>Attestation & Pass Throughput</h3>
          <p className={styles.chartSubtitle}>Interactive multi-series area telemetry with tactile scrubbing</p>
        </div>

        <div className={styles.chartActionsRow}>
          {/* Animated Gliding Tab Selector */}
          <AppleSlidingTabs
            tabs={TIMEFRAME_TABS}
            activeId={selectedRange}
            onChange={(newRange) => {
              setSelectedRange(newRange);
              setActiveIndex(null);
            }}
            ariaLabel="Attestation Timeframe"
          />
        </div>
      </div>

      {/* Series Toggles / Legend */}
      <div className={styles.legendRow}>
        <button
          type="button"
          onClick={() => setShowPrimary(!showPrimary)}
          className={`${styles.legendItem} ${!showPrimary ? styles.legendItemMuted : ''}`}
          aria-pressed={showPrimary}
        >
          <span className={styles.legendSwatch} style={{ background: 'var(--system-blue)' }} />
          <span>Pass Verifications</span>
        </button>
        <button
          type="button"
          onClick={() => setShowSecondary(!showSecondary)}
          className={`${styles.legendItem} ${!showSecondary ? styles.legendItemMuted : ''}`}
          aria-pressed={showSecondary}
        >
          <span className={styles.legendSwatch} style={{ background: '#34C759' }} />
          <span>Gate Scans</span>
        </button>
      </div>

      {/* Single-surface SVG Plot */}
      <div
        ref={containerRef}
        className={`${styles.chartSvgWrap} ${styles.chartCanvasWell}`}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setActiveIndex(null)}
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className={styles.chartSvg}
          preserveAspectRatio="none"
        >
          <defs>
            {/* Primary Navy Gradient */}
            <linearGradient id={gradientId1} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--system-blue)" stopOpacity="0.28" />
              <stop offset="100%" stopColor="var(--system-blue)" stopOpacity="0.0" />
            </linearGradient>
            {/* Secondary Green Gradient */}
            <linearGradient id={gradientId2} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34C759" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#34C759" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Gridlines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = padding.top + chartH * ratio;
            const val = Math.round(displayMax * (1 - ratio));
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

          {/* X Axis Ticks */}
          {displayPoints.map((d, i) => (
            <text
              key={i}
              x={getX(i)}
              y={height - 10}
              textAnchor="middle"
              fill={activeIndex === i ? 'var(--label)' : 'var(--label-secondary)'}
              fontWeight={activeIndex === i ? '700' : '500'}
              fontSize="10.5"
              fontFamily="var(--font-secondary)"
            >
              {d.time}
            </text>
          ))}

          {/* Secondary Series (Green) */}
          {showSecondary && (
            <>
              <path d={secondaryArea} fill={`url(#${gradientId2})`} />
              <path
                d={secondaryLine}
                fill="none"
                stroke="#34C759"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}

          {/* Primary Series (Navy / System Blue) */}
          {showPrimary && (
            <>
              <path d={primaryArea} fill={`url(#${gradientId1})`} />
              <path
                d={primaryLine}
                fill="none"
                stroke="var(--system-blue)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}

          {/* Active Scrubbing Crosshair & Points */}
          {activeIndex !== null && (
            <g>
              <line
                x1={getX(activeIndex)}
                y1={padding.top}
                x2={getX(activeIndex)}
                y2={padding.top + chartH}
                stroke="var(--label-secondary)"
                strokeDasharray="2 2"
                strokeWidth="1.2"
              />

              {showSecondary && (
                <circle
                  cx={getX(activeIndex)}
                  cy={getY(displayPoints[activeIndex].secondary)}
                  r="4.5"
                  fill="#34C759"
                  stroke="var(--card-bg)"
                  strokeWidth="2"
                />
              )}

              {showPrimary && (
                <circle
                  cx={getX(activeIndex)}
                  cy={getY(displayPoints[activeIndex].primary)}
                  r="5"
                  fill="var(--system-blue)"
                  stroke="var(--card-bg)"
                  strokeWidth="2"
                />
              )}
            </g>
          )}
        </svg>

        {/* Floating Apple HUD Tooltip */}
        {activeData && (
          <div
            className={styles.chartTooltipPopover}
            style={{
              left: `${Math.max(14, Math.min(86, (getX(activeIndex) / width) * 100))}%`,
              top: `${Math.max(24, Math.min(82, (getY(activeData.primary) / height) * 100))}%`
            }}
          >
            <div className={styles.tooltipHeader}>{activeData.time} Metrics</div>
            {showPrimary && (
              <div className={styles.tooltipRow}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span className={styles.tooltipDot} style={{ background: 'var(--system-blue)' }} />
                  Passes:
                </span>
                <span className={styles.tooltipValue}>
                  {Math.round(activeData.primary).toLocaleString()}
                </span>
              </div>
            )}
            {showSecondary && (
              <div className={styles.tooltipRow}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span className={styles.tooltipDot} style={{ background: '#34C759' }} />
                  Gate Scans:
                </span>
                <span className={styles.tooltipValue}>
                  {Math.round(activeData.secondary).toLocaleString()}
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
