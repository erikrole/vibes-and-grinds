/** One loading mark for both modes: a cup with steam, tinted by the mode's accent. */
export default function Loader({ label = 'Loading…' }) {
  return (
    <div className="vg-loader" role="status">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path className="vg-loader__steam" d="M9 2.5c-1 1.2 1 2 0 3.3" />
        <path className="vg-loader__steam" d="M13 2.5c-1 1.2 1 2 0 3.3" />
        <path d="M5 9h12v5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5V9Z" />
        <path d="M17 10.5h1.2a2.3 2.3 0 0 1 0 4.6H17" />
        <path d="M4 21.5h14" />
      </svg>
      <span>{label}</span>
    </div>
  );
}
