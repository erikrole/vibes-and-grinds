import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { vestGames as seedGames } from '../utils/vestTrackerData';
import { fetchVestGames, syncVestGames, quickVestWrite, fetchVisits, fetchVestSchedule, fetchVestScores } from '../utils/api';
import { addableScheduleGames, backfillSeasonChoices, buildSeasonRows, formFromScheduleGame } from '../utils/vestSchedulePicker';
import VestSeasonLog from './VestSeasonLog';
import VestHero from './VestHero';
import VestCloset from './VestCloset';
import VestPicker from './VestPicker';
import {
  countTrailingStreak,
  normalizeNetResponse,
  normalizeTeamName,
} from '../utils/vestTrackerMath';
import { getTodayDateString } from '../utils/dates';
import {
  buildCoffeeBrief,
  buildHalftimeSplit,
  buildOutfitBriefs,
  luckyOutfit,
} from '../utils/vestInsights';
import {
  currentSeasonEndYear,
  seasonChoices,
  seasonEndYear,
  seasonTitle,
  vestSeasonFromSearch,
} from '../utils/vestSeason';
import NetRankingsPage from './NetRankingsPage';
import VestLeaderboard from './VestLeaderboard';
import VestInsights, { CoffeeTieIn, SeasonRibbon } from './VestInsights';
import VestCompare from './VestExtras';
import VestPlaques from './VestPlaques';
import VestChip from './VestChip';
import { buildPlaques } from '../utils/vestHighlights';
import VestGameForm from './VestGameForm';
import VestLockInPick from './VestLockInPick';
import VestPostGame from './VestPostGame';
import VestDetailModal from './VestDetailModal';

const GameStatsPanel = lazy(() => import('./GameStatsPanel'));

const VEST_GAMES_KEY = 'vibes-and-grinds:vest-games';
const NET_RANKINGS_URL = import.meta.env.VITE_NET_RANKINGS_URL || '';
const NET_FETCH_PATHS = ['/api/vest/net-rankings', '/api/vest/net'];

const TABS = [
  { value: 'games', label: 'Games' },
  { value: 'closet', label: 'Closet' },
  { value: 'stats', label: 'Stats' },
  { value: 'box', label: 'Box scores' },
  { value: 'net', label: 'NET' },
];
const TAB_VALUES = new Set(TABS.map((tab) => tab.value));

const loadGames = () => {
  try {
    const raw = localStorage.getItem(VEST_GAMES_KEY);
    if (raw) return { games: JSON.parse(raw), corrupted: false };
  } catch {
    return { games: seedGames, corrupted: true };
  }
  return { games: seedGames, corrupted: false };
};

export default function VestTrackerDashboard({ showToast, canEdit = false, canAdd = canEdit, onSignIn }) {
  const corruptedRef = useRef(false);
  const revisionRef = useRef(null);
  const [games, setGames] = useState(() => {
    const { games: loaded, corrupted } = loadGames();
    if (corrupted) corruptedRef.current = true;
    return loaded;
  });
  const [netRankings, setNetRankings] = useState([]);
  const [netStatus, setNetStatus] = useState('idle');
  const [selectedOutfit, setSelectedOutfit] = useState(null);
  const [editingGame, setEditingGame] = useState(null);
  const [viewingGame, setViewingGame] = useState(null);
  const [viewingOutfit, setViewingOutfit] = useState(null);
  const [vestTab, setVestTabState] = useState(() => {
    const tab = new URLSearchParams(window.location.search).get('vestTab');
    return TAB_VALUES.has(tab) ? tab : 'games';
  });
  const setVestTab = (tab) => {
    setVestTabState(tab);
    const params = new URLSearchParams(window.location.search);
    if (tab === 'games') params.delete('vestTab'); else params.set('vestTab', tab);
    window.history.replaceState(null, '', `${window.location.pathname}?${params}${window.location.hash}`);
  };
  const [picking, setPicking] = useState(null);
  const [syncReady, setSyncReady] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [vestSeason, setVestSeason] = useState(() => vestSeasonFromSearch(window.location.search));
  const [scheduleEvents, setScheduleEvents] = useState([]);
  const [scheduleLoading, setScheduleLoading] = useState(true);
  const [manualRequest, setManualRequest] = useState(0);
  const [scoreGames, setScoreGames] = useState([]);
  const [coffeeVisits, setCoffeeVisits] = useState([]);
  const [coffeeStatus, setCoffeeStatus] = useState('loading');

  // Warn once if localStorage was corrupted on load.
  useEffect(() => {
    if (corruptedRef.current && showToast) {
      showToast('Local data was corrupted. Loaded default data.', 'error');
    }
  }, [showToast]);

  // Persist game changes.
  useEffect(() => {
    try { localStorage.setItem(VEST_GAMES_KEY, JSON.stringify(games)); } catch { /* ignore */ }
  }, [games]);

  // Browsing only reads. Save handlers explicitly persist validated owner changes.
  useEffect(() => {
    let cancelled = false;
    const load = () => fetchVestGames().then((payload) => {
      if (!cancelled) {
        setGames(Array.isArray(payload.games) ? payload.games : []);
        revisionRef.current = payload.revision;
        setSyncReady(true);
      }
    }).catch(() => { if (!cancelled) { setSyncReady(false); setSaveError('Could not load the saved games. Showing cached records; editing is unavailable.'); } });
    load();
    window.addEventListener('vg:vest-restored', load);
    return () => { cancelled = true; window.removeEventListener('vg:vest-restored', load); };
  }, []);

  // Fetch NET rankings from any of the supported worker shapes.
  useEffect(() => {
    let cancelled = false;
    const sources = [...NET_FETCH_PATHS, ...(NET_RANKINGS_URL ? [NET_RANKINGS_URL] : [])];

    const toRows = (payload) =>
      normalizeNetResponse(payload)
        .map((entry) => {
          const teamName = entry.team || entry.teamName || entry.school || entry.name || entry.program;
          const rank = Number(entry.netRank ?? entry.rank ?? entry.net_ranking ?? entry.NET ?? entry.position);
          if (!teamName || !Number.isFinite(rank)) return null;
          return { team: teamName, rank, key: normalizeTeamName(teamName), record: entry.record || null };
        })
        .filter(Boolean);

    const load = async () => {
      setNetStatus('loading');
      for (const url of sources) {
        try {
          const response = await fetch(url);
          if (!response.ok) continue;
          const payload = await response.json();
          if (payload?.status === 'unreleased') {
            if (!cancelled) {
              setNetRankings([]);
              setNetStatus('unreleased');
            }
            return;
          }
          const rows = toRows(payload);
          if (!rows.length) continue;
          if (!cancelled) {
            setNetRankings(rows);
            setNetStatus('loaded');
          }
          return;
        } catch { /* try next source */ }
      }
      if (!cancelled) {
        setNetRankings([]);
        setNetStatus('error');
      }
    };

    load();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('vestSeason') === String(vestSeason)) return;
    params.set('vestSeason', String(vestSeason));
    const next = `${window.location.pathname}?${params}${window.location.hash}`;
    window.history.replaceState(null, '', next);
  }, [vestSeason]);

  useEffect(() => {
    let cancelled = false;
    setScheduleEvents([]);
    setScheduleLoading(true);
    fetchVestSchedule(vestSeason)
      .then((payload) => { if (!cancelled) setScheduleEvents(Array.isArray(payload.events) ? payload.events : []); })
      .catch(() => { if (!cancelled) setScheduleEvents([]); })
      .finally(() => { if (!cancelled) setScheduleLoading(false); });
    return () => { cancelled = true; };
  }, [vestSeason]);


  const sortedGames = useMemo(
    () => [...games].sort((a, b) => (a.date || '').localeCompare(b.date || '')),
    [games]
  );

  const seasonOptions = useMemo(() => seasonChoices(games, vestSeason), [games, vestSeason]);
  const seasonSortedGames = useMemo(
    () => sortedGames.filter((game) => seasonEndYear(game.date) === vestSeason),
    [sortedGames, vestSeason]
  );

  const completedGames = useMemo(
    () => seasonSortedGames.filter((g) => g.result === 'W' || g.result === 'L'),
    [seasonSortedGames]
  );

  const teamWins = useMemo(() => completedGames.filter((g) => g.result === 'W').length, [completedGames]);
  const teamLosses = completedGames.length - teamWins;

  const outfits = useMemo(
    () => [...new Set(completedGames.filter((g) => g.outfit).map((g) => g.outfit))],
    [completedGames]
  );

  const existingOutfits = useMemo(
    () => [...new Set(games.filter((g) => g.outfit).map((g) => g.outfit))].sort(),
    [games]
  );

  // Reset filter if the selected outfit is no longer present.
  useEffect(() => {
    if (selectedOutfit && !outfits.includes(selectedOutfit)) setSelectedOutfit(null);
  }, [outfits, selectedOutfit]);

  const outfitBriefs = useMemo(
    () => buildOutfitBriefs(completedGames, scoreGames),
    [completedGames, scoreGames]
  );
  const lucky = useMemo(() => luckyOutfit(outfitBriefs), [outfitBriefs]);
  const halftime = useMemo(() => buildHalftimeSplit(scoreGames), [scoreGames]);
  const coffeeBrief = useMemo(
    () => (coffeeStatus === 'ready' ? buildCoffeeBrief(coffeeVisits, completedGames, scoreGames) : null),
    [coffeeStatus, coffeeVisits, completedGames, scoreGames]
  );






  const plaques = useMemo(() => buildPlaques(completedGames, scoreGames, outfitBriefs), [completedGames, scoreGames, outfitBriefs]);
  const [comparePick, setComparePick] = useState(null);
  const compareRef = useRef(null);
  const openCompare = (vest) => {
    setVestTab('stats');
    setComparePick({ vest, at: Date.now() });
    requestAnimationFrame(() => compareRef.current?.scrollIntoView({ behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }));
  };
  const careerBriefs = useMemo(() => buildOutfitBriefs(games, []), [games]);
  const viewVest = (name) => {
    const brief = outfitBriefs.find((entry) => entry.outfit === name) || careerBriefs.find((entry) => entry.outfit === name);
    if (brief) setViewingOutfit(brief);
  };

  const seasonEndYearNow = currentSeasonEndYear();


  // Next game scouting report.
  const upcomingGame = useMemo(
    () => seasonSortedGames.find((g) => !g.result || (g.result !== 'W' && g.result !== 'L')) || null,
    [seasonSortedGames]
  );


  const pickerSchedule = useMemo(
    () => addableScheduleGames(scheduleEvents, games),
    [scheduleEvents, games]
  );
  const seasonRows = useMemo(() => buildSeasonRows(scheduleEvents, seasonSortedGames), [scheduleEvents, seasonSortedGames]);
  // AJ works every game, so the header record counts every final, logged or not.
  const heroStats = useMemo(() => {
    const filtered = selectedOutfit ? seasonRows.filter((row) => row.saved?.outfit === selectedOutfit) : seasonRows;
    const tally = (rows) => { const wins = rows.filter((row) => row.result === 'W').length; return { wins, losses: rows.length - wins }; };
    const record = tally(filtered);
    const splits = [['Home', 'vs'], ['Road', '@'], ['Neutral', 'N']]
      .map(([label, location]) => ({ label, ...tally(filtered.filter((row) => (row.location || 'vs') === location)) }))
      .filter((split) => split.wins + split.losses > 0);
    const oldestFirst = [...filtered].reverse().map((row) => row.result);
    return { record, splits, streak: countTrailingStreak(oldestFirst) };
  }, [seasonRows, selectedOutfit]);
  const nextTip = useMemo(() => {
    const today = getTodayDateString();
    return scheduleEvents.find((event) => !event.result && event.date >= today) || null;
  }, [scheduleEvents]);
  const pickQueue = useMemo(() => seasonRows.filter((row) => row.event && !row.saved).reverse(), [seasonRows]);
  const pickerSeasons = useMemo(
    () => backfillSeasonChoices(seasonOptions, currentSeasonEndYear()),
    [seasonOptions]
  );

  // Once the game day arrives (date <= today) and an outfit is locked,
  // switch from the lock-in card to the post-game result card.
  // Recompute each render (cheap) rather than memoizing forever, so the
  // post-game switch reflects the correct day if the tab is left open past midnight.
  const todayStr = getTodayDateString();
  // ESPN-linked games get their result from the final, so only unlinked games ask "How'd it go?".
  const showPostGame = Boolean(
    upcomingGame?.outfit && upcomingGame?.date && upcomingGame.date <= todayStr && !upcomingGame.espn_event_id
  );



  useEffect(() => {
    let cancelled = false;
    fetchVisits()
      .then((data) => {
        if (cancelled) return;
        setCoffeeVisits(Array.isArray(data) ? data : data?.visits || []);
        setCoffeeStatus('ready');
      })
      .catch(() => {
        if (!cancelled) {
          setCoffeeVisits([]);
          setCoffeeStatus('error');
        }
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!completedGames.length) {
      setScoreGames([]);
      return undefined;
    }
    fetchVestScores(vestSeason)
      .then((data) => { if (!cancelled) setScoreGames(Array.isArray(data.games) ? data.games : []); })
      .catch(() => { if (!cancelled) setScoreGames([]); });
    return () => { cancelled = true; };
  }, [vestSeason, completedGames.length]);

  // ── Form save/delete handlers ──
  const persistGames = async (next) => {
    if (!canEdit || !syncReady) throw new Error('Owner sign-in and saved games are required.');
    try {
      const saved = await syncVestGames(next, revisionRef.current);
      revisionRef.current = saved.revision;
      setGames(next); setSaveError('');
      showToast?.('Game records saved.');
    } catch (error) { setSaveError(error.message); throw error; }
  };
  // Adds and logs on unplayed games go through the narrow POST, which contributor sessions may use too.
  const quickWrite = async (body, message) => {
    if (!canAdd || !syncReady) throw new Error('Sign in to add games.');
    try {
      const saved = await quickVestWrite(body);
      revisionRef.current = saved.revision;
      setGames(Array.isArray(saved.games) ? saved.games : games);
      setSaveError('');
      showToast?.(message);
      return saved;
    } catch (error) { setSaveError(error.message); throw error; }
  };
  const handleSave = async (payload) => {
    if (editingGame) {
      await persistGames(games.map((game) => game.id === editingGame.id ? { ...game, ...payload } : game));
      setEditingGame(null);
      return;
    }
    await quickWrite({ add: payload }, `${payload.opponent} saved.`);
    const year = seasonEndYear(payload.date);
    if (year && year !== vestSeason) setVestSeason(year);
  };
  const handleDelete = async (id) => { await persistGames(games.filter((game) => game.id !== id)); setEditingGame(null); };
  const handleLogResult = (id, result, overtime) => quickWrite({ log: { id, result, overtime: Boolean(overtime) } }, 'Result saved.').catch(() => {});

  // Results come from ESPN. A signed-in visit fills finals for saved games still waiting on one.
  const syncedRef = useRef(false);
  useEffect(() => {
    if (!canAdd || !syncReady || syncedRef.current) return;
    const today = getTodayDateString();
    if (!games.some((game) => game.espn_event_id && game.result !== 'W' && game.result !== 'L' && game.date && game.date <= today)) return;
    syncedRef.current = true;
    quickVestWrite({ sync: true })
      .then((saved) => {
        if (saved.revision !== revisionRef.current) {
          revisionRef.current = saved.revision;
          setGames(Array.isArray(saved.games) ? saved.games : games);
          showToast?.('Final scores loaded from ESPN.');
        }
      })
      .catch(() => {});
  }, [canAdd, syncReady, games, showToast]);

  const canLog = canAdd && syncReady;
  const logRow = (row) => setPicking(row);

  return (
    <main id="vest-dashboard" className="vest-tracker vp-wrap py-6 sm:py-8">
      <VestHero
        season={vestSeason}
        seasonOptions={seasonOptions}
        onSeason={setVestSeason}
        record={heroStats.record}
        splits={heroStats.splits}
        streak={heroStats.streak}
        filter={selectedOutfit}
        onClearFilter={() => setSelectedOutfit(null)}
        lastGame={selectedOutfit ? null : seasonRows[0] || null}
        nextGame={vestSeason === seasonEndYearNow ? nextTip : null}
        canLog={canLog}
        onLog={logRow}
        onView={setViewingGame}
        onSignIn={onSignIn}
      />
      <TabBar value={vestTab} onChange={setVestTab} />

      {saveError && <p role="alert" className="vp-tip">{saveError}</p>}
      {syncReady && <VestGameForm
        enabled={canAdd}
        canDelete={canEdit}
        editingGame={editingGame}
        existingOutfits={existingOutfits}
        schedule={pickerSchedule}
        season={vestSeason}
        seasonOptions={pickerSeasons}
        onSeason={setVestSeason}
        today={getTodayDateString()}
        onSave={handleSave}
        onDelete={handleDelete}
        onCancel={() => setEditingGame(null)}
        onSignIn={onSignIn}
        hideTrigger
        manualRequest={manualRequest}
      />}

      {vestTab === 'games' && (
        <>
          <ClosetRail briefs={outfitBriefs} total={{ wins: seasonRows.filter((row) => row.result === 'W').length, losses: seasonRows.filter((row) => row.result === 'L').length }} selected={selectedOutfit} onSelect={setSelectedOutfit} />
          {canAdd && syncReady && upcomingGame && (
            showPostGame ? (
              <VestPostGame game={upcomingGame} onLogResult={handleLogResult} />
            ) : (
              <VestLockInPick
                upcomingGame={upcomingGame}
                existingOutfits={existingOutfits}
                onUpdate={(id, patch) => quickWrite({ log: { id, outfit: patch.outfit, result: '' } }, 'Outfit saved.')}
              />
            )
          )}
          <SeasonRibbon games={completedGames} highlight={selectedOutfit} onViewGame={setViewingGame} />
          <VestSeasonLog
            rows={seasonRows}
            canLog={canLog}
            onPick={logRow}
            onView={setViewingGame}
            onSignIn={onSignIn}
            onManual={() => setManualRequest((count) => count + 1)}
            seasonTitle={seasonTitle(vestSeason)}
            loading={scheduleLoading}
            filter={selectedOutfit}
            onClearFilter={() => setSelectedOutfit(null)}
            coffeeByDate={coffeeBrief?.byDate}
          />
        </>
      )}

      {vestTab === 'closet' && (
        <VestCloset allGames={games} seasonBriefs={outfitBriefs} seasonLabel={seasonTitle(vestSeason)} onView={viewVest} />
      )}

      {vestTab === 'stats' && (
        completedGames.length === 0 ? (
          <p className="vp-note">Stats build once a {seasonTitle(vestSeason)} game has a vest logged.</p>
        ) : (
          <>
            <VestPlaques plaques={plaques} onViewGame={setViewingGame} onViewVest={viewVest} />
            <VestInsights
              games={completedGames}
              briefs={outfitBriefs}
              highlight={selectedOutfit}
              onViewGame={setViewingGame}
              lucky={lucky}
              halftime={halftime}
              coffeeTieIn={<CoffeeTieIn coffee={coffeeBrief} status={coffeeStatus} hasGames outfitFiltered={false} />}
            />
            <VestCompare ref={compareRef} briefs={outfitBriefs} games={completedGames} scores={scoreGames} pick={comparePick} />
            <VestLeaderboard briefs={outfitBriefs} selectedOutfit={selectedOutfit} onViewOutfit={setViewingOutfit} />
            <NetDegradedBanner netStatus={netStatus} seasonTitle={seasonTitle(seasonEndYearNow)} />
            {netStatus === 'loaded' && <NetStatusFooter netStatus={netStatus} count={netRankings.length} />}
          </>
        )
      )}

      {vestTab === 'box' && (
        <Suspense fallback={<LoadingPanel />}>
          <GameStatsPanel games={seasonSortedGames} season={vestSeason} />
        </Suspense>
      )}

      {vestTab === 'net' && (
        <NetRankingsPage netRankings={netRankings} netStatus={netStatus} seasonTitle={seasonTitle(vestSeason)} />
      )}

      {picking && (
        <VestPicker
          row={picking}
          games={games}
          nextRow={pickQueue.find((row) => row.key !== picking.key) || null}
          onNext={setPicking}
          onPick={(vest) => quickWrite({ add: { ...formFromScheduleGame(picking.event), outfit: vest } }, `${vest} logged.`)}
          onClose={() => setPicking(null)}
        />
      )}

      {(viewingGame || viewingOutfit) && (
        <VestDetailModal
          game={viewingGame}
          outfit={viewingOutfit}
          seasonGames={seasonSortedGames}
          allGames={games}
          scores={scoreGames}
          coffeeByDate={coffeeBrief?.byDate}
          seasonLabel={outfitBriefs.includes(viewingOutfit) ? seasonTitle(vestSeason) : 'All-time'}
          onClose={() => { setViewingGame(null); setViewingOutfit(null); }}
          onEditGame={canEdit && syncReady ? setEditingGame : undefined}
          onFilterOutfit={(name) => { setSelectedOutfit(name); setVestTab('games'); }}
          onCompare={outfitBriefs.length >= 2 ? openCompare : undefined}
        />
      )}
    </main>
  );
}

/** One-tap vest filter: every vest worn this season with its record. */
function ClosetRail({ briefs, total, selected, onSelect }) {
  if (!briefs?.length) return null;
  const sorted = [...briefs].sort((a, b) => b.games - a.games || a.outfit.localeCompare(b.outfit));
  return (
    <div className="vp-rail" role="group" aria-label="Filter by vest">
      <button type="button" aria-pressed={!selected} className={!selected ? 'is-active' : ''} onClick={() => onSelect(null)}>
        All <span>{total.wins}–{total.losses}</span>
      </button>
      {sorted.map((brief) => (
        <button key={brief.outfit} type="button" aria-pressed={selected === brief.outfit} className={selected === brief.outfit ? 'is-active' : ''}
          onClick={() => onSelect(selected === brief.outfit ? null : brief.outfit)}>
          <VestChip name={brief.outfit} size="sm" />{brief.outfit} <span>{brief.wins}–{brief.losses}</span>
        </button>
      ))}
    </div>
  );
}

function NetDegradedBanner({ netStatus, seasonTitle: title }) {
  if (netStatus === 'loaded') return null;
  const detail = netStatus === 'loading'
    ? 'Loading NET rankings. Quadrants will show up once they are in.'
    : netStatus === 'unreleased'
      ? `The ${title} NET is not out yet. Rankings usually arrive early in the new year.`
      : 'NET rankings are offline. Saved results and vest records are still here.';
  return <p className="vp-note">{detail}</p>;
}

function TabBar({ value, onChange }) {
  return (
    <div className="vp-nav" role="tablist" aria-label="Vest tracker">
      {TABS.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={value === tab.value}
          onClick={() => onChange(tab.value)}
          className={value === tab.value ? 'is-active' : ''}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

function LoadingPanel() {
  return (
    <div className="text-center py-12">
      <span className="inline-block w-5 h-5 border-2 border-[color:var(--vt-red)] border-t-transparent rounded-full animate-spin mr-2 align-middle" />
      <span className="vt-label">Loading</span>
    </div>
  );
}

function NetStatusFooter({ netStatus, count }) {
  if (netStatus === 'loaded') {
    return (
      <p className="vt-label mb-6 -mt-1 px-1 vt-label-red">
        NET posted · {count} teams
      </p>
    );
  }
  if (netStatus === 'loading') {
    return (
      <p className="vt-label mb-6 -mt-1 px-1">
        <span className="inline-block w-3 h-3 border-2 border-[color:var(--vt-ink-mute)] border-t-transparent rounded-full animate-spin mr-1.5 align-middle" />
        Loading NET feed
      </p>
    );
  }
  if (netStatus === 'unreleased') {
    return (
      <p className="vt-label mb-6 -mt-1 px-1">
        NET not released · Quadrant stats wait for the new rankings
      </p>
    );
  }
  if (netStatus === 'error') {
    return (
      <p className="vt-label mb-6 -mt-1 px-1">
        NET feed offline · Quadrant stats unavailable
      </p>
    );
  }
  return null;
}
