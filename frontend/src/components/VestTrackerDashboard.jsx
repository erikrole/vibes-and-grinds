import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { vestGames as seedGames } from '../utils/vestTrackerData';
import { fetchVestGames, syncVestGames, quickVestWrite, fetchVisits, fetchVestSchedule, fetchVestScores } from '../utils/api';
import { addableScheduleGames, backfillSeasonChoices } from '../utils/vestSchedulePicker';
import {
  buildNetLookup,
  buildOutfitStats,
  countTrailingStreak,
  findNetRankForOpponent,
  formatDate,
  formatLocationLabel,
  getQuadrant,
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
  dominantSeasonLabel,
  seasonChoices,
  seasonEndYear,
  seasonLabel,
  seasonTitle,
  vestSeasonFromSearch,
} from '../utils/vestSeason';
import NetRankingsPage from './NetRankingsPage';
import VestScoreboard from './VestScoreboard';
import VestNextGame from './VestNextGame';
import VestTimeline from './VestTimeline';
import VestLeaderboard from './VestLeaderboard';
import VestInsights, { CoffeeTieIn } from './VestInsights';
import VestExtras from './VestExtras';
import VestGameForm from './VestGameForm';
import VestLockInPick from './VestLockInPick';
import VestPostGame from './VestPostGame';
import VestDetailModal from './VestDetailModal';

const GameStatsPanel = lazy(() => import('./GameStatsPanel'));

const VEST_GAMES_KEY = 'vibes-and-grinds:vest-games';
const NET_RANKINGS_URL = import.meta.env.VITE_NET_RANKINGS_URL || '';
const NET_FETCH_PATHS = ['/api/vest/net-rankings', '/api/vest/net'];

const TABS = [
  { value: 'dashboard', label: 'Dashboard' },
  { value: 'game-stats', label: 'Game Stats' },
  { value: 'rankings', label: 'NET Rankings' },
];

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
  const [vestTab, setVestTab] = useState('dashboard');
  const [syncReady, setSyncReady] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [vestSeason, setVestSeason] = useState(() => vestSeasonFromSearch(window.location.search));
  const [scheduleEvents, setScheduleEvents] = useState([]);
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
    fetchVestSchedule(vestSeason)
      .then((payload) => { if (!cancelled) setScheduleEvents(Array.isArray(payload.events) ? payload.events : []); })
      .catch(() => { if (!cancelled) setScheduleEvents([]); });
    return () => { cancelled = true; };
  }, [vestSeason]);

  const netLookup = useMemo(() => buildNetLookup(netRankings), [netRankings]);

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
  const maxMargin = useMemo(() => {
    const values = outfitBriefs.map((brief) => Math.abs(brief.margin?.avg || 0));
    return values.length ? Math.max(...values) : 0;
  }, [outfitBriefs]);

  // Annotate timeline games with quadrant (needs NET) and sort newest-first.
  const visibleTimelineGames = useMemo(() => {
    const filtered = selectedOutfit
      ? seasonSortedGames.filter((g) => g.outfit === selectedOutfit)
      : seasonSortedGames;
    return filtered.map((game) => ({
      ...game,
      quadrant:
        netStatus === 'loaded' && (game.result === 'W' || game.result === 'L')
          ? getQuadrant(game.location, findNetRankForOpponent(netLookup, game.opponent))
          : null,
      coffeeShops: [...new Set((coffeeBrief?.byDate?.[game.date] || []).map((stop) => stop.shop))],
    }));
  }, [seasonSortedGames, selectedOutfit, netLookup, netStatus, coffeeBrief]);

  // Filtered scoreboard summary.
  const summary = useMemo(() => {
    const source = selectedOutfit
      ? completedGames.filter((g) => g.outfit === selectedOutfit)
      : completedGames;
    const wins = source.filter((g) => g.result === 'W').length;
    return { wins, losses: source.length - wins };
  }, [completedGames, selectedOutfit]);

  const streak = useMemo(
    () => countTrailingStreak(
      (selectedOutfit
        ? completedGames.filter((g) => g.outfit === selectedOutfit)
        : completedGames
      ).map((g) => g.result)
    ),
    [completedGames, selectedOutfit]
  );

  // Secondary scoreboard pills — only when not filtered.
  const scoreboardSecondary = useMemo(() => {
    if (selectedOutfit) return [];
    const road = completedGames.filter((g) => g.location === '@');
    const roadW = road.filter((g) => g.result === 'W').length;
    const neutral = completedGames.filter((g) => g.location === 'N');
    const neutralW = neutral.filter((g) => g.result === 'W').length;
    const ot = completedGames.filter((g) => g.overtime);
    const otW = ot.filter((g) => g.result === 'W').length;

    const pills = [];
    if (road.length) pills.push({ label: 'Road', wins: roadW, losses: road.length - roadW });
    if (neutral.length) pills.push({ label: 'Neutral', wins: neutralW, losses: neutral.length - neutralW });
    if (ot.length) pills.push({ label: 'OT', wins: otW, losses: ot.length - otW });

    if (netStatus === 'loaded') {
      const q1q2 = completedGames.filter((g) => {
        const q = getQuadrant(g.location, findNetRankForOpponent(netLookup, g.opponent));
        return q === 1 || q === 2;
      });
      const q1q2W = q1q2.filter((g) => g.result === 'W').length;
      if (q1q2.length) pills.push({ label: 'Q1+Q2', wins: q1q2W, losses: q1q2.length - q1q2W });
    }
    return pills;
  }, [completedGames, selectedOutfit, netLookup, netStatus]);

  // Per-outfit stats with smoothing + WoE.
  const outfitStats = useMemo(
    () => buildOutfitStats({
      completedGames,
      netLookup,
      teamWins,
      teamGames: completedGames.length,
    }),
    [completedGames, netLookup, teamWins]
  );

  const mostWorn = useMemo(() => [...outfitStats].sort((a, b) => b.games - a.games)[0], [outfitStats]);

  const seasonEndYearNow = currentSeasonEndYear();
  const preseason = vestSeason === seasonEndYearNow && completedGames.length === 0;
  const recordSeason = dominantSeasonLabel(completedGames) || seasonLabel(vestSeason);
  const priorSeason = useMemo(() => {
    const years = sortedGames.map((game) => seasonEndYear(game.date)).filter((year) => year && year !== vestSeason);
    return years.length ? Math.max(...years) : null;
  }, [sortedGames, vestSeason]);

  // Badges per outfit, narrative-style.
  const outfitBadges = useMemo(() => {
    const badges = {};
    for (const stat of outfitStats) {
      const list = [];
      const s = countTrailingStreak(stat.results);
      if (s && s.count >= 3 && s.result === 'W') list.push(`${s.count} consecutive wins`);
      else if (s && s.count >= 3 && s.result === 'L') list.push(`${s.count} consecutive losses`);
      if (stat.roadWins >= 3) list.push(`Road record (${stat.roadWins}-${stat.roadLosses})`);
      if (stat.quadrants[1].wins >= 2) list.push(`Q1 record (${stat.quadrants[1].wins}-${stat.quadrants[1].losses})`);
      if (stat.games >= 3 && stat.losses === 0) list.push('Undefeated');
      if (stat.otWins >= 2) list.push(`Overtime record (${stat.otWins}-${stat.otLosses})`);
      if (list.length) badges[stat.outfit] = list;
    }
    return badges;
  }, [outfitStats]);

  // Next game scouting report.
  const upcomingGame = useMemo(
    () => seasonSortedGames.find((g) => !g.result || (g.result !== 'W' && g.result !== 'L')) || null,
    [seasonSortedGames]
  );
  const upcomingSchedule = useMemo(() => {
    const saved = new Set(seasonSortedGames.map((game) => `${game.date}|${normalizeTeamName(game.opponent)}`));
    return scheduleEvents.filter((game) => !game.result && !saved.has(`${game.date}|${normalizeTeamName(game.opponent)}`));
  }, [scheduleEvents, seasonSortedGames]);

  const pickerSchedule = useMemo(
    () => addableScheduleGames(scheduleEvents, games),
    [scheduleEvents, games]
  );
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

  const scoutingReport = useMemo(() => {
    const upcoming = upcomingGame || upcomingSchedule[0] || null;
    if (!upcoming) return null;
    const useNet = upcoming.source !== 'espn' || completedGames.length > 0;
    const rank = useNet ? findNetRankForOpponent(netLookup, upcoming.opponent) : null;
    const quadrant = useNet ? getQuadrant(upcoming.location || 'vs', rank) : null;
    const vsOpponent = completedGames.filter(
      (g) => g.opponent.toLowerCase() === upcoming.opponent.toLowerCase()
    );
    const vsWins = vsOpponent.filter((g) => g.result === 'W').length;
    return {
      opponent: upcoming.opponent,
      location: upcoming.location || 'vs',
      date: upcoming.date,
      netRank: Number.isFinite(rank) ? rank : null,
      quadrant,
      allTimeRecord: vsOpponent.length ? { wins: vsWins, losses: vsOpponent.length - vsWins } : null,
    };
  }, [upcomingGame, upcomingSchedule, netLookup, completedGames]);

  // Season storylines (single pass over completed games).
  const milestones = useMemo(() => {
    if (!completedGames.length) return [];
    let maxStreak = 0;
    let curStreak = 0;
    const outfitStreaks = {};
    let firstQ1Road = null;
    let worstLoss = null;
    let worstRank = 0;
    let bestWin = null;
    let bestRank = 999;
    let otWins = 0;
    let otTotal = 0;

    for (const g of completedGames) {
      if (g.result === 'W') {
        curStreak += 1;
        if (curStreak > maxStreak) maxStreak = curStreak;
      } else {
        curStreak = 0;
      }

      if (g.outfit) {
        if (!outfitStreaks[g.outfit]) outfitStreaks[g.outfit] = { max: 0, cur: 0 };
        if (g.result === 'W') {
          outfitStreaks[g.outfit].cur += 1;
          outfitStreaks[g.outfit].max = Math.max(outfitStreaks[g.outfit].max, outfitStreaks[g.outfit].cur);
        } else {
          outfitStreaks[g.outfit].cur = 0;
        }
      }

      const rank = findNetRankForOpponent(netLookup, g.opponent);
      if (!firstQ1Road && g.result === 'W' && g.location === '@' && getQuadrant('@', rank) === 1) {
        firstQ1Road = g;
      }
      if (rank) {
        if (g.result === 'W' && rank < bestRank) { bestRank = rank; bestWin = g; }
        if (g.result === 'L' && rank > worstRank) { worstRank = rank; worstLoss = g; }
      }
      if (g.overtime) {
        otTotal += 1;
        if (g.result === 'W') otWins += 1;
      }
    }

    const ms = [];
    if (maxStreak >= 3) ms.push({ text: `Longest win streak: ${maxStreak} games` });

    let bestOutfitStreak = { outfit: null, count: 0 };
    for (const [outfit, data] of Object.entries(outfitStreaks)) {
      if (data.max > bestOutfitStreak.count) bestOutfitStreak = { outfit, count: data.max };
    }
    if (bestOutfitStreak.count >= 3) ms.push({ text: `Best outfit streak: ${bestOutfitStreak.count}W in ${bestOutfitStreak.outfit}` });
    if (firstQ1Road) ms.push({ text: `First Q1 road win: ${formatLocationLabel('@', 'full')} ${firstQ1Road.opponent}` });
    if (worstLoss && worstRank > 150) ms.push({ text: `Worst loss: ${formatLocationLabel(worstLoss.location, 'full')} ${worstLoss.opponent} (NET #${worstRank})` });
    if (bestWin && bestRank <= 25) ms.push({ text: `Best win: ${formatLocationLabel(bestWin.location, 'full')} ${bestWin.opponent} (NET #${bestRank})` });
    if (otTotal >= 2) ms.push({ text: `Overtime record: ${otWins}–${otTotal - otWins}` });

    return ms;
  }, [completedGames, netLookup]);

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

  // ── Tab routing for the sub-pages ──
  if (vestTab === 'rankings') {
    return (
      <main id="vest-dashboard" className="vest-tracker vp-wrap py-6 sm:py-8">
        <VestPageHero preseason={preseason} endYear={seasonEndYearNow} priorLabel={priorSeason ? seasonTitle(priorSeason) : ''} recordSeason={recordSeason} vestSeason={vestSeason} seasonOptions={seasonOptions} onSeason={setVestSeason} />
        <TabBar value={vestTab} onChange={setVestTab} />
        <NetRankingsPage
          netRankings={netRankings}
          netStatus={netStatus}
          seasonTitle={seasonTitle(vestSeason)}
        />
      </main>
    );
  }

  if (vestTab === 'game-stats') {
    return (
      <main id="vest-dashboard" className="vest-tracker vp-wrap py-6 sm:py-8">
        <VestPageHero preseason={preseason} endYear={seasonEndYearNow} priorLabel={priorSeason ? seasonTitle(priorSeason) : ''} recordSeason={recordSeason} vestSeason={vestSeason} seasonOptions={seasonOptions} onSeason={setVestSeason} />
        <TabBar value={vestTab} onChange={setVestTab} />
        <Suspense fallback={<LoadingPanel />}>
          <GameStatsPanel games={seasonSortedGames} />
        </Suspense>
      </main>
    );
  }

  return (
    <main id="vest-dashboard" className="vest-tracker vp-wrap py-6 sm:py-8">
      <VestPageHero preseason={preseason} endYear={seasonEndYearNow} priorLabel={priorSeason ? seasonTitle(priorSeason) : ''} recordSeason={recordSeason} vestSeason={vestSeason} seasonOptions={seasonOptions} onSeason={setVestSeason}>
        {completedGames.length > 0 && <VestScoreboard
          wins={summary.wins}
          losses={summary.losses}
          streak={streak}
          secondary={scoreboardSecondary}
          filterLabel={selectedOutfit}
          onClearFilter={() => setSelectedOutfit(null)}
          identity={{ team: 'Wisconsin Badgers', season: recordSeason, who: "AJ's pick" }}
          status={
            scoutingReport
              ? {
                  kind: 'next',
                  label: `${formatLocationLabel(scoutingReport.location, 'full')} ${scoutingReport.opponent}`,
                  date: scoutingReport.date ? formatDate(scoutingReport.date) : null,
                }
              : preseason
                ? { kind: 'archive' }
                : { kind: 'final' }
          }
        />}
      </VestPageHero>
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
      />}

      {scoutingReport && <VestNextGame scoutingReport={scoutingReport} mostWorn={completedGames.length ? mostWorn : null} />}

      <VestInsights
        games={selectedOutfit ? completedGames.filter((game) => game.outfit === selectedOutfit) : completedGames}
        briefs={selectedOutfit ? outfitBriefs.filter((brief) => brief.outfit === selectedOutfit) : outfitBriefs}
        lucky={selectedOutfit ? null : lucky}
        halftime={selectedOutfit ? null : halftime}
        maxMargin={maxMargin}
        coffeeTieIn={completedGames.length > 0 ? (
          <CoffeeTieIn
            coffee={coffeeBrief}
            status={coffeeStatus}
            hasGames
            outfitFiltered={Boolean(selectedOutfit)}
          />
        ) : null}
      />

      {completedGames.length === 0 && (
        <CoffeeTieIn
          coffee={coffeeBrief}
          status={coffeeStatus}
          hasGames={false}
          outfitFiltered={Boolean(selectedOutfit)}
        />
      )}

      <NetDegradedBanner netStatus={netStatus} seasonTitle={seasonTitle(seasonEndYearNow)} />

      {canAdd && syncReady && upcomingGame && (
        showPostGame ? (
          <VestPostGame
            game={upcomingGame}
            onLogResult={handleLogResult}
          />
        ) : (
          <VestLockInPick
            upcomingGame={upcomingGame}
            existingOutfits={existingOutfits}
            onUpdate={(id, patch) => quickWrite({ log: { id, outfit: patch.outfit, result: '' } }, 'Outfit saved.')}
          />
        )
      )}

      <VestTimeline
        games={upcomingSchedule}
        mode="upcoming"
      />

      <VestTimeline
        games={visibleTimelineGames}
        onEditGame={setViewingGame}
        onLogResult={canAdd && syncReady ? handleLogResult : undefined}
      />

      {outfitBriefs.length > 0 && <VestLeaderboard
        briefs={selectedOutfit ? outfitBriefs.filter((brief) => brief.outfit === selectedOutfit) : outfitBriefs}
        selectedOutfit={selectedOutfit}
        onViewOutfit={setViewingOutfit}
      />}

      {netStatus === 'loaded' && (
        <NetStatusFooter netStatus={netStatus} count={netRankings.length} />
      )}

      <VestExtras
        milestones={milestones}
        outfitStats={outfitStats}
        outfitBadges={outfitBadges}
        netStatus={netStatus}
      />

      {(viewingGame || viewingOutfit) && (
        <VestDetailModal
          game={viewingGame}
          outfit={viewingOutfit}
          games={games}
          onClose={() => { setViewingGame(null); setViewingOutfit(null); }}
          onEditGame={canEdit && syncReady ? setEditingGame : undefined}
          onFilterOutfit={setSelectedOutfit}
        />
      )}

    </main>
  );
}

function StorylineStrip({ milestones }) {
  if (!milestones?.length) return null;
  return (
    <p className="vp-note">
      {milestones.slice(0, 3).map((item) => item.text).join(' · ')}
    </p>
  );
}

function NetDegradedBanner({ netStatus, seasonTitle: title }) {
  if (netStatus === 'loaded') return null;
  const detail = netStatus === 'loading'
    ? 'Loading NET rankings. Quadrants will show up once they are in.'
    : netStatus === 'unreleased'
      ? `The ${title} NET is not out yet. Rankings usually arrive early in the new year.`
      : 'NET rankings are offline. Saved results and outfit records are still here.';
  return <p className="vp-note">{detail}</p>;
}

function VestPageHero({ preseason, endYear, priorLabel, vestSeason, seasonOptions, onSeason, children }) {
  return (
    <section className="vp-cover">
      <div className="vp-cover-top">
        <div>
          <p className="vp-kicker vp-kicker-ink">Vest tracker</p>
          <h2 id={preseason ? 'vest-preseason-heading' : 'vest-page-heading'} className="vp-display vp-cover-title">
            {seasonTitle(preseason ? endYear : vestSeason)}
          </h2>
          {preseason && (
            <p className="vp-lede">
              No games logged yet.{priorLabel ? ` ${priorLabel} is in the season menu.` : ''}
            </p>
          )}
        </div>
        <label className="vp-season">
          <span className="vp-kicker vp-kicker-ink">Season</span>
          <select aria-label="Season" value={vestSeason} onChange={(event) => onSeason(Number(event.target.value))}>
            {seasonOptions.map((year) => <option key={year} value={year}>{seasonTitle(year)}</option>)}
          </select>
        </label>
      </div>
      {children}
    </section>
  );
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
