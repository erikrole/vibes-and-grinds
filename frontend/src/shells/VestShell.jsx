import { lazy, Suspense } from 'react';
import { APP_MODES } from '../constants/appModes';
import Loader from '../components/Loader';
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
  onSwitchMode,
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
      onSwitchMode={onSwitchMode}
      showFooter={showFooter}
    >
      <Suspense fallback={<Loader label="Loading the vests…" />}>
        <VestTrackerDashboard showToast={showToast} canEdit={owner} canAdd={owner || contributor} onSignIn={onOwner} />
      </Suspense>
    </AppChrome>
  );
}
