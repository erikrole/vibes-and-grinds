import { memo } from 'react';
import { isDarkSwatch, vestShape, vestSwatch } from '../utils/vestPicker';

// Simple garment outlines, drawn here. No team marks: logos stay as supplied elsewhere.
const SHAPES = {
  vest: <path d="M8 3l4 6 4-6 3 2-1 16H6L5 5z" />,
  zip: <><path d="M8 3l4 5 4-5 3 2-1 16H6L5 5z" /><path className="vchip-line" d="M12 8v13" /></>,
  puffer: <><path d="M8 3h8l4 4-2 3v11H6V10L4 7z" /><path className="vchip-line" d="M6 13h12M6 17h12" /></>,
  pullover: <><path d="M9 3h6l6 4-2 4-2-1v11H7V10l-2 1-2-4z" /><path className="vchip-line" d="M9 3q3 3 6 0" /></>,
  polo: <><path d="M9 3l3 3 3-3 6 4-2 4-2-1v11H7V10l-2 1-2-4z" /><path className="vchip-line" d="M12 6v4" /></>,
  suit: <><path d="M9 3h6l6 4-2 4-2-1v11H7V10l-2 1-2-4z" /><path className="vchip-line" d="M9 3l3 9 3-9M12 12v9" /></>,
};

/** Swatch-colored garment icon for a vest, optionally with its name. */
function VestChip({ name, size = 'md', showName = false, className = '' }) {
  const color = vestSwatch(name);
  const shape = vestShape(name);
  return (
    <span className={`vchip vchip-${size} ${isDarkSwatch(color) ? 'is-dark' : ''} ${className}`.trim()}>
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" style={{ '--swatch': color }}>
        {SHAPES[shape]}
      </svg>
      {showName ? <span className="vchip-name">{name}</span> : null}
    </span>
  );
}

export default memo(VestChip);
