import { memo, useId } from 'react';
import { isDarkSwatch, vestMark, vestShape, vestSwatch } from '../utils/vestPicker';

// Simple garment outlines, drawn here. No team marks: logos stay as supplied elsewhere.
const SHAPES = {
  vest: {
    body: 'M5 4l4-2 3 8 3-8 4 2q-2 5 1 8v8l-5 2-3-2-3 2-5-2v-8q3-3 1-8Z',
    seams: 'M12 10v10', fine: 'M7 16l2-1m6 0 2 1', buttons: [13, 17],
  },
  zip: {
    body: 'M8 2h8v2l3 1q-1 5 1 7l-.5 9h-15L4 12q2-2 1-7l3-1Z',
    seams: 'M12 3v18', fine: 'M8 5h8M6 17l2-3m8 0 2 3',
  },
  puffer: {
    body: 'M8 2q4-2 8 0l1 2 2 1q-1 4 1 6 2 2 .5 4 1.5 2 0 4l-.5 2q-8 3-16 0l-.5-2q-1.5-2 0-4Q2 13 4 11q2-2 1-6l2-1Z',
    seams: 'M4 11q8 3 16 0M4 16q8 3 16 0', fine: 'M8 4q4 2 8 0M12 5v16',
  },
  pullover: {
    body: 'M8 3q4 3 8 0l4 3 3 12-4 1-2-7 .5 9q-5.5 2-11 0l.5-9-2 7-4-1L4 6Z',
    seams: 'M8 3q4 7 8 0', fine: 'M7 19q5 1.5 10 0M2 16l3 1m14 0 3-1',
  },
  polo: {
    body: 'M9 2h6l5 3 3 5-4 3-2-3 .5 11h-11L7 10l-2 3-4-3 3-5Z',
    seams: 'M9 2l3 3-3 3-2-4m8-2-3 3 3 3 2-4M12 5v6', fine: 'M7 19h10',
  },
  suit: {
    body: 'M9 2l3 8 3-8 5 2 2 16-4 1-1-9 1 10-5-1-1-3-2 3-4 1 1-10-1 9-4-1L4 4Z',
    seams: 'M8 3 7 7l3 1-1 2 4 4 4-7-2-1 1-3', fine: 'M13 14l-2 5M7 16h2m6 0h2', buttons: [15, 18],
  },
};

/** Swatch-colored garment icon for a vest, optionally with its name. */
function VestChip({ name, size = 'md', showName = false, className = '' }) {
  const color = vestSwatch(name);
  const shape = SHAPES[vestShape(name)];
  const fabric = useId();
  return (
    <span className={`vchip vchip-${size} ${isDarkSwatch(color) ? 'is-dark' : ''} ${className}`.trim()}>
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" style={{ '--swatch': color }}>
        <defs>
          <linearGradient id={fabric} x2="1" y2=".24" gradientUnits="objectBoundingBox">
            <stop stopColor="var(--swatch)" />
            <stop offset=".36" stopColor="var(--fabric-highlight)" />
            <stop offset=".72" stopColor="var(--swatch)" />
          </linearGradient>
        </defs>
        <path d={shape.body} fill={`url(#${fabric})`} />
        <path className="vchip-line" d={shape.seams} />
        {size !== 'sm' && <>
          <path className="vchip-line vchip-fine" d={shape.fine} />
          {shape.buttons?.map(y => <circle key={y} className="vchip-button" cx="12.7" cy={y} r=".72" />)}
        </>}
        {vestMark(name) && <circle className="vchip-mark" cx="15.6" cy="9.4" r="1.45" />}
      </svg>
      {showName ? <span className="vchip-name">{name}</span> : null}
    </span>
  );
}

export default memo(VestChip);
