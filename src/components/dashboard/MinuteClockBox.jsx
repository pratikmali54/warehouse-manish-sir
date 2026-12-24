'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './dashboard.module.css';

const BOX_W = 200;
const BOX_H = 34;
const STROKE = 1.5;

// Perfectly symmetric figure-8 (infinity) path:
// Left loop (x: 2..100) and Right loop (x: 100..198) are exact mirror halves (98px each),
// crossing at x = 100 so 1 full traversal takes exactly 60.0s (30s per loop).
const INFINITY_PATH = [
  'M 100 17',
  'C 104 10, 109 2, 121 2',
  'H 185',
  'C 193 2, 198 8, 198 17',
  'C 198 26, 193 32, 185 32',
  'H 121',
  'C 109 32, 104 24, 100 17',
  'C 96 10, 91 2, 79 2',
  'H 15',
  'C 7 2, 2 8, 2 17',
  'C 2 26, 7 32, 15 32',
  'H 79',
  'C 91 32, 96 24, 100 17',
  'Z',
].join(' ');

export default function MinuteClockBox() {
  const [clock, setClock] = useState({ dateLabel: '', timeDigits: '' });
  const trailRef = useRef(null);

  useEffect(() => {
    let lastSec = -1;
    let rafId = null;
    let totalLen = 0;
    let trailLen = 0;

    const el = trailRef.current;
    if (el && typeof el.getTotalLength === 'function') {
      totalLen = el.getTotalLength();
      // Sleek continuous trail spanning ~38% of the figure-8 loop
      trailLen = totalLen * 0.38;
      el.style.strokeDasharray = `${trailLen.toFixed(2)} ${(totalLen - trailLen).toFixed(2)}`;
    }

    const update = () => {
      const now = new Date();
      const secInt = now.getSeconds();
      const secFloat = secInt + now.getMilliseconds() / 1000;

      if (secInt !== lastSec) {
        lastSec = secInt;
        const weekday = now.toLocaleDateString('en-GB', { weekday: 'short' });
        const day = now.toLocaleDateString('en-GB', { day: '2-digit' });
        const month = now.toLocaleDateString('en-GB', { month: 'short' });
        setClock({
          dateLabel: `${weekday} ${day}, ${month}`,
          timeDigits: now.toLocaleTimeString('en-GB', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
          }),
        });
      }

      if (trailRef.current && totalLen > 0) {
        // Exactly 1 full rotation per 60.000s (30s right loop + 30s left loop), seamless forever
        const progress = (secFloat % 60) / 60;
        const offset = -progress * totalLen;
        trailRef.current.style.strokeDashoffset = `${offset.toFixed(2)}`;
      }

      rafId = requestAnimationFrame(update);
    };

    rafId = requestAnimationFrame(update);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      className={styles.minuteClockBox}
      aria-label="Current date and time"
      suppressHydrationWarning
    >
      <svg
        className={styles.minuteClockSvg}
        viewBox={`0 0 ${BOX_W} ${BOX_H}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="minute-clock-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--system-blue)" stopOpacity="0.4" />
            <stop offset="50%" stopColor="var(--system-blue)" stopOpacity="0.88" />
            <stop offset="100%" stopColor="var(--system-blue)" stopOpacity="1" />
          </linearGradient>
        </defs>
        <path
          d={INFINITY_PATH}
          fill="none"
          stroke="var(--separator-subtle)"
          strokeWidth={STROKE}
        />
        <path
          ref={trailRef}
          d={INFINITY_PATH}
          fill="none"
          stroke="url(#minute-clock-grad)"
          strokeWidth={STROKE}
          strokeLinecap="round"
        />
      </svg>

      {clock.dateLabel ? (
        <div className={styles.minuteClockContent}>
          <span className={styles.minuteClockDateCell}>
            <span className={styles.topDateText}>{clock.dateLabel}</span>
          </span>
          <span className={styles.minuteClockTimeCell}>
            <span className={styles.topTimeWrap}>
              {clock.timeDigits.slice(0, 5).split('').map((ch, idx) =>
                ch === ':' ? (
                  <span key={`hm-${idx}`} className={styles.topTimeSep}>:</span>
                ) : (
                  <span key={`hm-${idx}`} className={styles.topTimeDigit}>{ch}</span>
                )
              )}
              <span className={styles.topTimeSeconds}>
                <span className={styles.topTimeSecSep}>:</span>
                {clock.timeDigits.slice(6, 8).split('').map((ch, idx) => (
                  <span key={`s-${idx}`} className={styles.topTimeSecDigit}>{ch}</span>
                ))}
              </span>
            </span>
          </span>
        </div>
      ) : (
        <span className={styles.topDateText}>—</span>
      )}
    </div>
  );
}
