import { APP_MODES, productSwitchHref } from '../constants/appModes';

/** Which mode the visitor just came from, so the thumb can slide in from that side. */
let cameFrom = null;
try {
  const referrer = document.referrer ? new URL(document.referrer) : null;
  const here = window.location.hostname;
  if (referrer && referrer.hostname !== here) {
    const base = (host) => host.replace(/^(coffee|vests)\./, '');
    if (base(referrer.hostname) === base(here)) cameFrom = referrer.hostname.startsWith('vests.') ? APP_MODES.VEST : APP_MODES.VIBES;
  }
} catch { /* no referrer */ }

const CupIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="mode-switch__icon">
    <path className="mode-switch__steam" d="M9 2.5c-1 1.2 1 2 0 3.3M13 2.5c-1 1.2 1 2 0 3.3" />
    <path d="M5 9h12v5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5V9Z" />
    <path d="M17 10.5h1.2a2.3 2.3 0 0 1 0 4.6H17" />
    <path d="M4 21.5h14" />
  </svg>
);

const VestIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="mode-switch__icon">
    <path d="M8.5 3 12 8.5 15.5 3l3 1.6c-.5 2.6.1 4.6 1.5 6.4v9.5h-7l-1-2-1 2H4V11c1.4-1.8 2-3.8 1.5-6.4L8.5 3Z" />
    <path className="mode-switch__zip" d="M12 8.5v10" />
  </svg>
);

const OPTIONS = [
  { mode: APP_MODES.VIBES, label: 'Coffee', Icon: CupIcon },
  { mode: APP_MODES.VEST, label: 'Vests', Icon: VestIcon },
];

/**
 * Coffee / Vests switch in the shared masthead. Production hops between the
 * coffee.* and vests.* hosts; previews and localhost flip in place through onSwitch.
 */
export default function ModeSwitch({ mode, onSwitch }) {
  const arriving = cameFrom && cameFrom !== mode;
  return (
    <nav className={`mode-switch${arriving ? ' is-arriving' : ''}`} aria-label="Coffee journal or vest tracker" data-active={mode}>
      <span className="mode-switch__thumb" aria-hidden="true" />
      {OPTIONS.map(({ mode: target, label, Icon }) => {
        const href = productSwitchHref(target);
        const current = target === mode;
        return (
          <a
            key={target}
            href={href}
            aria-current={current ? 'page' : undefined}
            onClick={(event) => {
              if (current) { event.preventDefault(); return; }
              if (!href.startsWith('/') || !onSwitch || event.metaKey || event.ctrlKey || event.shiftKey) return;
              event.preventDefault();
              // With view transitions the browser slides the thumb itself.
              cameFrom = document.startViewTransition ? null : mode;
              onSwitch(target);
            }}
          >
            <Icon />
            <span>{label}</span>
          </a>
        );
      })}
    </nav>
  );
}
