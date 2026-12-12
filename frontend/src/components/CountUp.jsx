import { useEffect, useRef, useState } from 'react';

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Counts a numeral up to its value once on arrival, then follows changes.
 * Non-numeric values (such as an em dash while loading) render as given.
 */
export default function CountUp({ value, duration = 700, delay = 0 }) {
  const text = String(value);
  const target = Number(text);
  const numeric = text.trim() !== '' && Number.isFinite(target);
  const decimals = numeric ? (text.split('.')[1] || '').length : 0;
  const [shown, setShown] = useState(numeric && !reduced() ? 0 : target);
  const from = useRef(0);

  useEffect(() => {
    if (!numeric) return undefined;
    if (reduced() || document.visibilityState === 'hidden') { from.current = target; setShown(target); return undefined; }
    const start = from.current;
    let frame;
    let begun;
    const tick = (now) => {
      if (begun === undefined) begun = now + delay;
      const t = Math.min(1, Math.max(0, (now - begun) / duration));
      const eased = 1 - (1 - t) ** 4;
      const next = start + (target - start) * eased;
      from.current = next;
      setShown(next);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [numeric, target, duration, delay]);

  if (!numeric) return text;
  return shown.toFixed(decimals);
}
