'use client';

import { useEffect, useRef } from 'react';

const WAIT_SELECTOR =
  '[data-loading="true"], [aria-busy="true"], .loading, .isLoading, [data-wait-cursor="true"]';
const ACTIVE_CLASS = 'aos-wait-cursor-active';
const HALF_SIZE = 10;

export default function AosWaitCursor() {
  const cursorRef = useRef(null);
  const pointerRef = useRef({ x: -100, y: -100, inside: false, isMouse: false });
  const activeRef = useRef(false);

  useEffect(() => {
    const setActive = (nextActive) => {
      if (activeRef.current === nextActive) return;
      activeRef.current = nextActive;

      const root = document.documentElement;
      const el = cursorRef.current;
      if (nextActive) {
        root.classList.add(ACTIVE_CLASS);
        if (el) {
          el.style.opacity = '1';
        }
      } else {
        root.classList.remove(ACTIVE_CLASS);
        if (el) {
          el.style.opacity = '0';
        }
      }
    };

    const syncAtCurrentPointer = () => {
      const { x, y, inside, isMouse } = pointerRef.current;
      if (!inside || !isMouse) {
        setActive(false);
        return;
      }

      if (document.documentElement.dataset.waitCursor === 'true') {
        setActive(true);
        return;
      }

      const hit = document.elementFromPoint(x, y);
      const isWaitTarget = Boolean(hit && hit.closest(WAIT_SELECTOR));
      setActive(isWaitTarget);
    };

    const handlePointerMove = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') {
        pointerRef.current.isMouse = false;
        setActive(false);
        return;
      }

      pointerRef.current = {
        x: e.clientX,
        y: e.clientY,
        inside: true,
        isMouse: true,
      };

      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${e.clientX - HALF_SIZE}px, ${e.clientY - HALF_SIZE}px, 0)`;
      }

      syncAtCurrentPointer();
    };

    const handlePointerLeave = () => {
      pointerRef.current.inside = false;
      setActive(false);
    };

    const observer = new MutationObserver(() => {
      syncAtCurrentPointer();
    });

    observer.observe(document.body, {
      attributes: true,
      subtree: true,
      attributeFilter: ['data-loading', 'aria-busy', 'class', 'data-wait-cursor'],
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-wait-cursor'],
    });

    window.addEventListener('pointermove', handlePointerMove, { passive: true, capture: true });
    document.addEventListener('mouseleave', handlePointerLeave);
    window.addEventListener('blur', handlePointerLeave);

    return () => {
      observer.disconnect();
      window.removeEventListener('pointermove', handlePointerMove, { capture: true });
      document.removeEventListener('mouseleave', handlePointerLeave);
      window.removeEventListener('blur', handlePointerLeave);
      document.documentElement.classList.remove(ACTIVE_CLASS);
    };
  }, []);

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className="aos-wait-cursor-overlay"
      style={{ opacity: 0 }}
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 20 20"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="aos-wait-cursor-svg"
      >
        <defs>
          <clipPath id="aosBeachballClip">
            <circle cx="10" cy="10" r="9.4" />
          </clipPath>
          <linearGradient id="aos_bb_yellow" x1="5.41193" y1="1.04443" x2="5.41193" y2="9.99998" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFE124" />
            <stop offset="1" stopColor="#F5C400" />
          </linearGradient>
          <linearGradient id="aos_bb_green" x1="5" y1="6.99902" x2="5" y2="18.3336" gradientUnits="userSpaceOnUse">
            <stop stopColor="#58D636" />
            <stop offset="1" stopColor="#35B318" />
          </linearGradient>
          <linearGradient id="aos_bb_blue" x1="9.22723" y1="10" x2="9.22723" y2="20" gradientUnits="userSpaceOnUse">
            <stop stopColor="#26B9FF" />
            <stop offset="1" stopColor="#0D84F0" />
          </linearGradient>
          <linearGradient id="aos_bb_purple" x1="14.588" y1="10" x2="14.588" y2="18.9555" gradientUnits="userSpaceOnUse">
            <stop stopColor="#D37AE9" />
            <stop offset="1" stopColor="#A845C2" />
          </linearGradient>
          <linearGradient id="aos_bb_red" x1="15" y1="1.66638" x2="15" y2="13.001" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FF6B63" />
            <stop offset="1" stopColor="#F43728" />
          </linearGradient>
          <linearGradient id="aos_bb_orange" x1="10.7728" y1="0" x2="10.7728" y2="10" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFBA1F" />
            <stop offset="1" stopColor="#FA8800" />
          </linearGradient>
        </defs>

        <g clipPath="url(#aosBeachballClip)">
          {/* 6-blade pinwheel spinning clockwise at 60fps */}
          <g className="aos-wait-cursor-wheel">
            <path d="M5.5455 1.04443C6.31896 1.14041 7.08638 1.38962 7.80381 1.80383C10.6736 3.46068 11.6568 7.13022 9.99996 9.99998C8.34311 7.13022 4.67357 6.14697 1.80381 7.80383C1.08742 8.21744 0.488587 8.75648 0.019043 9.37719C0.243733 5.72054 2.43352 2.59532 5.5455 1.04443Z" fill="url(#aos_bb_yellow)" />
            <path d="M0.0190778 9.37723C0.488622 8.75652 1.08745 8.21748 1.80385 7.80387C4.6736 6.14702 8.34315 7.13027 10 10C6.68629 10 4 12.6863 4 16C4 16.8277 4.1676 17.6163 4.47071 18.3336C1.77601 16.5421 0 13.4785 0 10C0 9.79087 0.0064214 9.58321 0.0190778 9.37723Z" fill="url(#aos_bb_green)" />
            <path d="M4.47071 18.3336C4.1676 17.6163 4 16.8277 4 16C4 12.6863 6.68629 10 10 10C8.34315 12.8698 9.3264 16.5393 12.1962 18.1962C12.9136 18.6104 13.681 18.8596 14.4545 18.9555C13.1131 19.624 11.6005 20 10 20C7.9556 20 6.05448 19.3865 4.47071 18.3336Z" fill="url(#aos_bb_blue)" />
            <path d="M14.4544 18.9555C13.6809 18.8596 12.9135 18.6104 12.1961 18.1962C9.32631 16.5393 8.34306 12.8698 9.99992 10C11.6568 12.8698 15.3263 13.853 18.1961 12.1962C18.9125 11.7825 19.5113 11.2435 19.9808 10.6228C19.7562 14.2794 17.5664 17.4047 14.4544 18.9555Z" fill="url(#aos_bb_purple)" />
            <path d="M19.9809 10.6228C19.5114 11.2435 18.9125 11.7825 18.1962 12.1961C15.3264 13.853 11.6569 12.8697 10 9.99996C13.3137 9.99996 16 7.31367 16 3.99996C16 3.17226 15.8324 2.38371 15.5293 1.66638C18.224 3.45788 20 6.52152 20 9.99996C20 10.2091 19.9936 10.4168 19.9809 10.6228Z" fill="url(#aos_bb_red)" />
            <path d="M15.5293 1.66642C15.8324 2.38375 16 3.1723 16 4C16 7.31371 13.3137 10 10 10C11.6569 7.13024 10.6736 3.4607 7.80385 1.80385C7.08641 1.38964 6.31899 1.14043 5.54553 1.04445C6.88686 0.375988 8.39952 0 10 0C12.0444 0 13.9455 0.613493 15.5293 1.66642Z" fill="url(#aos_bb_orange)" />
          </g>
        </g>

        {/* Subtle outer hairline rim */}
        <circle cx="10" cy="10" r="9.2" stroke="#000000" strokeOpacity="0.08" strokeWidth="0.5" />
      </svg>
    </div>
  );
}
