'use client';

function iconProps(size = 18, className = '') {
  return {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    className,
    'aria-hidden': true,
  };
}

/** Animated menu icon that smoothly morphs into a close (×) icon when sidebar opens */
export function AppleSidebarToggleIcon({ open, size = 18, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <line
        x1="4"
        y1={open ? 12 : 6.5}
        x2="20"
        y2={open ? 12 : 6.5}
        style={{
          transformOrigin: '12px 12px',
          transform: open ? 'rotate(45deg)' : 'none',
          transition: 'all 260ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />
      <line
        x1="4"
        y1="12"
        x2={open ? 12 : 15.5}
        y2="12"
        style={{
          opacity: open ? 0 : 1,
          transition: 'all 200ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />
      <line
        x1="4"
        y1={open ? 12 : 17.5}
        x2="20"
        y2={open ? 12 : 17.5}
        style={{
          transformOrigin: '12px 12px',
          transform: open ? 'rotate(-45deg)' : 'none',
          transition: 'all 260ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />
    </svg>
  );
}

/** SF Symbols-inspired magnifyingglass */
export function AppleSearchIcon({ size = 18, className = '' }) {
  return (
    <svg {...iconProps(size, className)}>
      <circle cx="11" cy="11" r="6.2" />
      <line x1="15.8" y1="15.8" x2="20" y2="20" />
    </svg>
  );
}

/** SF Symbols-inspired square.grid.2x2 */
export function AppleOverviewIcon({ size = 18, className = '', active = false }) {
  return (
    <svg {...iconProps(size, className)}>
      <rect x="3.5" y="3.5" width="7" height="7" rx="2.1" fill={active ? 'currentColor' : 'none'} fillOpacity={active ? 0.2 : 0} />
      <rect x="13.5" y="3.5" width="7" height="7" rx="2.1" fill={active ? 'currentColor' : 'none'} fillOpacity={active ? 0.2 : 0} />
      <rect x="3.5" y="13.5" width="7" height="7" rx="2.1" fill={active ? 'currentColor' : 'none'} fillOpacity={active ? 0.2 : 0} />
      <rect x="13.5" y="13.5" width="7" height="7" rx="2.1" fill={active ? 'currentColor' : 'none'} fillOpacity={active ? 0.2 : 0} />
    </svg>
  );
}

/** SF Symbols-inspired person.2 */
export function AppleVisitorsIcon({ size = 18, className = '', active = false }) {
  return (
    <svg {...iconProps(size, className)}>
      <circle cx="9.2" cy="8.2" r="3.2" fill={active ? 'currentColor' : 'none'} fillOpacity={active ? 0.2 : 0} />
      <path d="M3.6 19.2c0-3.1 2.5-5.3 5.6-5.3s5.6 2.2 5.6 5.3" />
      <path d="M15.8 6.4a2.8 2.8 0 0 1 0 5.3" />
      <path d="M17.2 14.3c2 .6 3.3 2.3 3.3 4.6" />
    </svg>
  );
}

/** SF Symbols-inspired waveform.path.ecg */
export function AppleObserverIcon({ size = 18, className = '' }) {
  return (
    <svg {...iconProps(size, className)}>
      <path d="M2.5 12h3.6l2.3-6.2 3.4 12.4 2.7-7.8 1.5 1.6h5.5" />
    </svg>
  );
}

/** Audit logs icon: angle brackets above 3 stacked log lines */
export function AppleAuditIcon({ size = 18, className = '' }) {
  return (
    <svg {...iconProps(size, className)}>
      <path d="m8.2 4.8-3 2.7 3 2.7" />
      <path d="m15.8 4.8 3 2.7-3 2.7" />
      <line x1="5" y1="13.2" x2="19" y2="13.2" />
      <line x1="5" y1="16.4" x2="19" y2="16.4" />
      <line x1="5" y1="19.6" x2="14" y2="19.6" />
    </svg>
  );
}

/** SF Symbols-inspired slider.horizontal.3 */
export function AppleCustomizeIcon({ size = 18, className = '' }) {
  return (
    <svg {...iconProps(size, className)}>
      <line x1="4" y1="7" x2="20" y2="7" />
      <circle cx="9" cy="7" r="2.1" fill="var(--card-bg)" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <circle cx="15" cy="12" r="2.1" fill="var(--card-bg)" />
      <line x1="4" y1="17" x2="20" y2="17" />
      <circle cx="10.5" cy="17" r="2.1" fill="var(--card-bg)" />
    </svg>
  );
}

/** SF Symbols-inspired square.3.layers.3d */
export function AppleUiKitIcon({ size = 18, className = '' }) {
  return (
    <svg {...iconProps(size, className)}>
      <path d="M12 3.5 4.2 7.8 12 12.1l7.8-4.3L12 3.5Z" fill="currentColor" fillOpacity="0.14" />
      <path d="M4.2 12.2 12 16.5l7.8-4.3" />
      <path d="M4.2 16.4 12 20.7l7.8-4.3" />
    </svg>
  );
}

/** SF Symbols-inspired sun.max */
export function AppleSunIcon({ size = 18, className = '' }) {
  return (
    <svg {...iconProps(size, className)}>
      <circle cx="12" cy="12" r="4" fill="currentColor" fillOpacity="0.16" />
      <path d="M12 3.2v2M12 18.8v2M3.2 12h2M18.8 12h2M5.8 5.8l1.4 1.4M16.8 16.8l1.4 1.4M18.2 5.8l-1.4 1.4M7.2 16.8l-1.4 1.4" />
    </svg>
  );
}

/** SF Symbols-inspired moon.stars */
export function AppleMoonIcon({ size = 18, className = '' }) {
  return (
    <svg {...iconProps(size, className)}>
      <path
        d="M19.2 14.3A7.8 7.8 0 0 1 9.7 4.8a7.8 7.8 0 1 0 9.5 9.5Z"
        fill="currentColor"
        fillOpacity="0.15"
      />
    </svg>
  );
}

/** SF Symbols-inspired rectangle.portrait.and.arrow.right (full optical box x:3..21, y:3.5..20.5) */
export function AppleSignOutIcon({ size = 18, className = '' }) {
  return (
    <svg {...iconProps(size, className)}>
      <path d="M10.5 3.5H6a3 3 0 0 0-3 3v11a3 3 0 0 0 3 3h4.5" />
      <path d="M9.5 12H21" />
      <path d="m16.5 7.5 4.5 4.5-4.5 4.5" />
    </svg>
  );
}

/** Matched optical mirror for Check In (full optical box x:3..21, y:3.5..20.5) */
export function AppleSignInIcon({ size = 18, className = '' }) {
  return (
    <svg {...iconProps(size, className)}>
      <path d="M13.5 3.5H18a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3h-4.5" />
      <path d="M3 12h11.5" />
      <path d="m10 7.5 4.5 4.5-4.5 4.5" />
    </svg>
  );
}

/** SF Symbols-inspired bubble.left.and.bubble.right */
export function AppleCommunicationIcon({ size = 18, className = '', active = false }) {
  return (
    <svg {...iconProps(size, className)}>
      <path
        d="M3.5 6.8a3 3 0 0 1 3-3h6.4a3 3 0 0 1 3 3v4.4a3 3 0 0 1-3 3H8.7l-3.2 2.6.6-2.6H6.5a3 3 0 0 1-3-3V6.8Z"
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.18 : 0}
      />
      <path
        d="M15.8 9.2h2a2.7 2.7 0 0 1 2.7 2.7v3.4a2.7 2.7 0 0 1-2.7 2.7h-.9l.9 2.5-3.1-2.5h-2.1a2.6 2.6 0 0 1-2.2-1.2"
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.1 : 0}
      />
    </svg>
  );
}

/** SF Symbols-inspired calendar */
export function AppleBookingsIcon({ size = 18, className = '', active = false }) {
  return (
    <svg {...iconProps(size, className)}>
      <rect
        x="3.5"
        y="5"
        width="17"
        height="15.5"
        rx="3"
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.16 : 0}
      />
      <line x1="3.5" y1="9.5" x2="20.5" y2="9.5" />
      <line x1="8.2" y1="3.2" x2="8.2" y2="6.4" />
      <line x1="15.8" y1="3.2" x2="15.8" y2="6.4" />
      <rect x="7.5" y="13" width="3" height="2.8" rx="0.7" fill="currentColor" stroke="none" />
      <rect x="13.5" y="13" width="3" height="2.8" rx="0.7" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** SF Symbols-inspired gearshape */
export function AppleSettingsIcon({ size = 18, className = '', active = false }) {
  return (
    <svg {...iconProps(size, className)}>
      <circle
        cx="12"
        cy="12"
        r="3.2"
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.22 : 0}
      />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  );
}

/** SF Symbols-inspired switch.2 (Control Center dual toggles) for System Settings */
export function AppleSystemSettingsIcon({ size = 18, className = '', active = false }) {
  return (
    <svg {...iconProps(size, className)}>
      {/* Top toggle pill (left thumb) */}
      <rect
        x="3.5"
        y="4.5"
        width="17"
        height="6"
        rx="3"
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.12 : 0}
      />
      <circle cx="6.7" cy="7.5" r="1.45" fill="currentColor" stroke="none" />

      {/* Bottom toggle pill (right thumb, active) */}
      <rect
        x="3.5"
        y="13.5"
        width="17"
        height="6"
        rx="3"
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.24 : 0}
      />
      <circle cx="17.3" cy="16.5" r="1.45" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** SF Symbols-inspired clock.arrow.circlepath for Visitor History */
export function AppleHistoryIcon({ size = 18, className = '', active = false }) {
  return (
    <svg {...iconProps(size, className)}>
      {active && (
        <circle cx="12" cy="12" r="7.8" fill="currentColor" fillOpacity={0.14} stroke="none" />
      )}
      <path d="M5.5 7.4A7.8 7.8 0 1 1 4.2 12" />
      <path d="M4.9 4.3 5.4 7.6l3.3-.5" />
      <path d="M12 7.8V12l3 1.8" />
    </svg>
  );
}

/** SF Symbols-inspired chevron.up.chevron.down for native property switcher */
export function AppleSwitchPropertyIcon({ size = 13, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="m7.5 9.2 4.5-4.5 4.5 4.5" />
      <path d="m7.5 14.8 4.5 4.5 4.5-4.5" />
    </svg>
  );
}
