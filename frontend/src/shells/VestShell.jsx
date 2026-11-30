import { lazy, Suspense } from 'react';
import { APP_MODES } from '../constants/appModes';
import AppChrome from './AppChrome';

const VestTrackerDashboard = lazy(() => import('../components/VestTrackerDashboard'));

/** Vest Tracker screen. Owner and contributor sessions add and log games; full edits stay owner-only. */
export default function VestShell({
  isVestDomain,
  darkMode,
  toggleDarkMode,
  owner,
  contributor,
  onOwner,
  onBrand,
  showFooter,
  showToast,
}) {
  return (
    <AppChrome
      appMode={APP_MODES.VEST}
      isVestDomain={isVestDomain}
      darkMode={darkMode}
      toggleDarkMode={toggleDarkMode}
      owner={owner}
      contributor={contributor}
      onOwner={onOwner}
      onBrand={onBrand}
      showFooter={showFooter}
    >
      <Suspense fallback={<div className="flex items-center justify-center py-20 text-ink-faint animate-pulse">Loading...</div>}>
        <VestTrackerDashboard showToast={showToast} canEdit={owner} canAdd={owner || contributor} onSignIn={onOwner} />
      </Suspense>
    </AppChrome>
  );
}
