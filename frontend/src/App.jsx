import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import ErrorBoundary from './components/ErrorBoundary';
import FormModal from './components/FormModal';
import Loader from './components/Loader';
import { APP_MODES, isVestHostname, resolveAppMode } from './constants/appModes';
import useDarkMode from './hooks/useDarkMode';
import useJournalRoute from './hooks/useJournalRoute';
import usePublishedVisits from './hooks/usePublishedVisits';
import useToast from './hooks/useToast';
import CoffeeJournalShell from './shells/CoffeeJournalShell';
import { ownerRequest } from './utils/api';

// Dialogs and the Vest screen stay out of the entry chunk until they are opened.
const KeyboardShortcutsModal = lazy(() => import('./components/KeyboardShortcutsModal'));
const OwnerPanel = lazy(() => import('./components/OwnerPanel'));
const loadVestShell = () => import('./shells/VestShell');
const VestShell = lazy(loadVestShell);

const isVestDomain = isVestHostname();

/**
 * Root shell. Mode comes from the vests.* hostname or ?app=vest.
 * Toasts use the toastBag returned by useToast. Owner sign-in stays here so
 * both products share one session, and anonymous writes stay on the API gate.
 */
export default function App() {
  const { route, navigate, closeLayer } = useJournalRoute();
  const appMode = resolveAppMode(route.app);
  const journal = usePublishedVisits();
  const [owner, setOwner] = useState(false);
  const [contributor, setContributor] = useState(false);
  const [showOwner, setShowOwner] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [blockingUi, setBlockingUi] = useState(false);
  const [darkMode, toggleDarkMode] = useDarkMode();
  const toastBag = useToast();

  useEffect(() => {
    ownerRequest().then((session) => { setOwner(session.owner); setContributor(Boolean(session.contributor)); }).catch(() => { setOwner(false); setContributor(false); });
    const signIn = () => { setOwner(false); setContributor(false); setShowOwner(true); };
    window.addEventListener('vg:sign-in-required', signIn);
    return () => window.removeEventListener('vg:sign-in-required', signIn);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target.isContentEditable) return;
      // An open dialog owns the keyboard. Coffee-only keys live in the journal shell.
      if (showOwner || showShortcuts || blockingUi) return;
      if (e.key === '?') setShowShortcuts((prev) => !prev);
      else if (e.key.toLowerCase() === 'd') toggleDarkMode();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showOwner, showShortcuts, blockingUi, toggleDarkMode]);

  // The mode sits on <html> so toasts, dialogs and the page ground all take its accent.
  useLayoutEffect(() => {
    const vest = appMode === APP_MODES.VEST;
    document.documentElement.dataset.mode = vest ? 'vest' : 'coffee';
    document.title = vest ? 'Vest Tracker · Vibes & Grinds' : 'Vibes & Grinds · Coffee journal';
  }, [appMode]);

  useEffect(() => {
    const canvas = getComputedStyle(document.documentElement).getPropertyValue('--canvas').trim();
    if (canvas) document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.setAttribute('content', canvas));
  }, [darkMode, appMode]);

  const switchMode = (target) => {
    const go = () => {
      navigate({ app: target === APP_MODES.VEST ? 'vest' : 'vibes', view: 'visits', visit: null, shop: null, season: null });
      window.scrollTo(0, 0);
    };
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const run = () => {
      if (document.startViewTransition && !reduced) document.startViewTransition(() => flushSync(go));
      else go();
    };
    // Fetch the Vest screen first so the transition lands on it, not on a loader.
    if (target === APP_MODES.VEST) loadVestShell().then(run, run);
    else run();
  };

  const chrome = {
    isVestDomain,
    darkMode,
    toggleDarkMode,
    owner,
    contributor,
    onOwner: () => setShowOwner(true),
    onSwitchMode: isVestDomain ? undefined : switchMode,
    onBrand: () => navigate({ view: 'visits', visit: null, shop: null, season: null }),
    showFooter: !journal.loading && !journal.error,
    showToast: toastBag.show,
  };

  return (
    <ErrorBoundary>
      {appMode === APP_MODES.VEST ? (
        <Suspense fallback={<Loader />}>
          <VestShell {...chrome} />
        </Suspense>
      ) : (
        <CoffeeJournalShell
          {...chrome}
          route={route}
          navigate={navigate}
          closeLayer={closeLayer}
          visits={journal.visits}
          setVisits={journal.setVisits}
          loading={journal.loading}
          error={journal.error}
          loadVisits={journal.loadVisits}
          showOwner={showOwner}
          suspendKeys={showOwner || showShortcuts}
          onBlockingUiChange={setBlockingUi}
        />
      )}

      {toastBag.toast && (
        <div
          role={toastBag.toast.type === 'error' ? 'alert' : 'status'}
          className={`app-toast fixed right-4 z-[1004] ${toastBag.exiting ? 'animate-toast-out' : 'animate-toast-in'}`}
          onClick={() => {
            if (toastBag.toast.onUndo) {
              toastBag.toast.onUndo();
              toastBag.dismiss();
            } else {
              toastBag.dismiss();
            }
          }}
        >
          <div
            className={`toast ${toastBag.toast.type === 'error' ? 'toast-error' : 'toast-success'}`}
          >
            <span>{toastBag.toast.onUndo ? 'Moved to deleted visits.' : toastBag.toast.message}</span>
            {toastBag.toast.onUndo && (
              <span className="font-semibold underline underline-offset-2">Undo</span>
            )}
          </div>
        </div>
      )}

      {showShortcuts && (
        <Suspense fallback={null}>
          <KeyboardShortcutsModal onClose={() => setShowShortcuts(false)} />
        </Suspense>
      )}

      {showOwner && <FormModal topmost title={owner ? 'Manage journal' : contributor ? 'Signed in' : 'Sign in'} onClose={() => setShowOwner(false)}>
        <Suspense fallback={null}><OwnerPanel owner={owner} contributor={contributor} onSignedIn={(session) => { setOwner(Boolean(session?.owner)); setContributor(Boolean(session?.contributor)); setShowOwner(false); toastBag.show('Signed in.'); }} onSignedOut={() => { setOwner(false); setContributor(false); setShowOwner(false); }} onRestored={(visit) => { journal.setVisits((items) => [visit, ...items]); toastBag.show('Visit restored.'); }} /></Suspense>
      </FormModal>}
    </ErrorBoundary>
  );
}
