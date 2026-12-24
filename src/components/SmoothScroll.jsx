'use client';

import { useEffect } from 'react';

function hasScrollableAncestor(target, deltaY) {
  let el = target instanceof Element ? target : null;
  while (el && el !== document.body && el !== document.documentElement) {
    const style = window.getComputedStyle(el);
    const overflowY = style.overflowY;
    const isScrollable = overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay';
    if (isScrollable && el.scrollHeight > el.clientHeight + 1) {
      const atTop = el.scrollTop <= 0 && deltaY < 0;
      const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1 && deltaY > 0;
      if (!atTop && !atBottom) return true;
    }
    el = el.parentElement;
  }
  return false;
}

export default function SmoothScroll() {
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    let currentY = window.scrollY;
    let targetY = window.scrollY;
    let rafId = null;

    const getMaxScroll = () =>
      Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    const clamp = (val) => Math.max(0, Math.min(getMaxScroll(), val));

    const stopAnimation = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      currentY = window.scrollY;
      targetY = window.scrollY;
    };

    const tick = () => {
      const diff = targetY - currentY;
      if (Math.abs(diff) < 0.4) {
        window.scrollTo({ top: targetY, behavior: 'instant' });
        currentY = targetY;
        rafId = null;
        return;
      }

      currentY += diff * 0.14;
      window.scrollTo({ top: currentY, behavior: 'instant' });
      rafId = requestAnimationFrame(tick);
    };

    const handleWheel = (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return;
      if (hasScrollableAncestor(e.target, e.deltaY)) return;

      // Normalize deltaMode (lines/pages) to pixels
      let delta = e.deltaY;
      if (e.deltaMode === 1) delta *= 32;
      else if (e.deltaMode === 2) delta *= window.innerHeight * 0.85;

      // Leave fine trackpad micro-deltas native; smooth discrete wheel ticks
      if (e.deltaMode === 0 && Math.abs(delta) < 18) {
        stopAnimation();
        return;
      }

      e.preventDefault();
      if (rafId === null) {
        currentY = window.scrollY;
        targetY = window.scrollY;
      }
      targetY = clamp(targetY + delta);
      if (rafId === null) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const handleScroll = () => {
      if (rafId === null) {
        currentY = window.scrollY;
        targetY = window.scrollY;
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('keydown', stopAnimation, { passive: true });
    window.addEventListener('pointerdown', stopAnimation, { passive: true });
    window.addEventListener('resize', stopAnimation, { passive: true });

    return () => {
      stopAnimation();
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('keydown', stopAnimation);
      window.removeEventListener('pointerdown', stopAnimation);
      window.removeEventListener('resize', stopAnimation);
    };
  }, []);

  return null;
}
