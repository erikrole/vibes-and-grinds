import ModeSwitch from '../components/ModeSwitch';
import { APP_MODES, MODE_LABELS, productSwitchHref } from '../constants/appModes';

const SunIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
  </svg>
);
const MoonIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
  </svg>
);

/**
 * Shared page chrome for both modes: the wordmark, the Coffee / Vests switch,
 * dark mode, optional header actions, and one footer with owner sign-in.
 * The mode only changes the accent and the page wrapper class.
 */
export default function AppChrome({
  appMode,
  isVestDomain,
  darkMode,
  toggleDarkMode,
  headerActions = null,
  showFooter = true,
  owner,
  contributor,
  onOwner,
  onBrand,
  onSwitchMode,
  children,
}) {
  const vest = appMode === APP_MODES.VEST;
  const other = vest ? APP_MODES.VIBES : APP_MODES.VEST;
  const brandHref = isVestDomain ? '/' : vest ? '/?app=vest' : '/';

  return (
    <div className={`${vest ? 'vest-program' : 'coffee-journal-page'} min-h-screen`}>
      <a className="skip-link" href={vest ? '#vest-dashboard' : '#journal-main'}>
        {vest ? 'Skip to vest tracker' : 'Skip to journal'}
      </a>
      <header className="masthead safe-top">
        <div className="masthead__row">
          <a className="masthead__brand" href={brandHref} onClick={(event) => { event.preventDefault(); onBrand(); }}>
            <h1>vibes <span>&amp;</span> grinds</h1>
          </a>
          <ModeSwitch mode={appMode} onSwitch={onSwitchMode} />
          <div className="masthead__actions">
            <button
              type="button"
              onClick={toggleDarkMode}
              className="masthead__icon-btn"
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              <span key={darkMode ? 'sun' : 'moon'} className="masthead__icon-swap">{darkMode ? <SunIcon /> : <MoonIcon />}</span>
            </button>
            {headerActions}
          </div>
        </div>
      </header>
      {children}
      {showFooter && (
        <footer className="site-foot">
          <p>{vest ? 'The vests AJ wears working Badgers games, and how they do.' : 'AJ Harrison’s coffee journal.'}</p>
          <div className="site-foot__links">
            <a
              href={productSwitchHref(other)}
              onClick={(event) => {
                if (!productSwitchHref(other).startsWith('/') || !onSwitchMode || event.metaKey || event.ctrlKey || event.shiftKey) return;
                event.preventDefault();
                onSwitchMode(other);
              }}
            >
              {MODE_LABELS[other].outcome}
            </a>
            <button type="button" onClick={onOwner}>{owner ? 'Manage journal' : contributor ? 'Signed in' : 'Sign in'}</button>
          </div>
        </footer>
      )}
    </div>
  );
}
