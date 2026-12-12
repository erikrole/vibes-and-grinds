import { useLayoutEffect, useRef } from 'react';

/**
 * Positions one sliding underline under the active tab. The container needs
 * `.tab-track` and a `.tab-ink` child; the active tab is whichever button has
 * aria-pressed or aria-selected set to true.
 */
export default function useTabIndicator(activeKey) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const track = ref.current;
    if (!track) return undefined;
    const place = () => {
      const active = track.querySelector('[aria-pressed="true"], [aria-selected="true"]');
      if (!active) return;
      track.style.setProperty('--ink-x', `${active.offsetLeft}px`);
      track.style.setProperty('--ink-w', `${active.offsetWidth}px`);
      track.dataset.inked = 'true';
    };
    place();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(place) : null;
    observer?.observe(track);
    document.fonts?.ready?.then(place).catch(() => {});
    return () => observer?.disconnect();
  }, [activeKey]);
  return ref;
}
