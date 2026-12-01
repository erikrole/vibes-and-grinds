// Factual highlights for the Vest dashboard. Everything is counted from saved games and ESPN scores.
import { seasonEndYear, seasonTitle } from './vestSeason.js';

const done = (games) => (games || []).filter((game) => game.result === 'W' || game.result === 'L');
const scoreIndex = (scores) => new Map((scores || []).map((row) => [String(row.game_id ?? row.id ?? ''), row]));

/** Games joined to their ESPN final, with the margin (Wisconsin minus opponent). */
export function scoredGames(games, scores) {
  const byId = scoreIndex(scores);
  return done(games).map((game) => {
    const row = byId.get(String(game.id));
    if (row?.wisconsin_score == null || row?.opponent_score == null) return null;
    return { game, row, margin: Number(row.wisconsin_score) - Number(row.opponent_score) };
  }).filter(Boolean);
}

/** Up to five stat plaques. Each points at the game or vest it came from. */
export function buildPlaques(games, scores, briefs) {
  const plaques = [];
  const streaker = [...(briefs || [])].filter((brief) => brief.streak?.longestWin >= 2)
    .sort((a, b) => b.streak.longestWin - a.streak.longestWin || b.games - a.games)[0];
  if (streaker) plaques.push({ key: 'streak', label: 'Longest vest streak', value: `${streaker.streak.longestWin} wins`, detail: streaker.outfit, vest: streaker.outfit });

  const scored = scoredGames(games, scores).filter((entry) => entry.game.outfit);
  const wins = scored.filter((entry) => entry.margin > 0);
  const biggest = [...wins].sort((a, b) => b.margin - a.margin)[0];
  if (biggest) plaques.push({ key: 'biggest', label: 'Biggest win', value: `+${biggest.margin}`, detail: `${biggest.game.outfit} · ${biggest.game.opponent}`, game: biggest.game });
  const closest = [...wins].sort((a, b) => a.margin - b.margin)[0];
  if (closest && closest !== biggest) plaques.push({ key: 'closest', label: 'Closest win', value: `+${closest.margin}${closest.game.overtime ? ' OT' : ''}`, detail: `${closest.game.outfit} · ${closest.game.opponent}`, game: closest.game });

  const logged = done(games).filter((game) => game.outfit);
  if (logged.length) {
    const vests = new Set(logged.map((game) => game.outfit)).size;
    plaques.push({ key: 'closet', label: 'Vests worn', value: String(vests), detail: `in ${logged.length} ${logged.length === 1 ? 'game' : 'games'}` });
  }

  const ranked = [...(briefs || [])].filter((brief) => brief.ranked?.wins > 0)
    .sort((a, b) => b.ranked.wins - a.ranked.wins || a.ranked.losses - b.ranked.losses || a.outfit.localeCompare(b.outfit))[0];
  if (ranked) plaques.push({ key: 'ranked', label: 'Most ranked wins', value: `${ranked.ranked.wins}–${ranked.ranked.losses}`, detail: ranked.outfit, vest: ranked.outfit });
  return plaques;
}

/** Points scored and allowed per game for one vest, from ESPN finals. */
export function pointsFor(games, scores, vest) {
  const rows = scoredGames(games, scores).filter((entry) => entry.game.outfit === vest);
  if (!rows.length) return null;
  const avg = (pick) => Math.round(rows.reduce((sum, entry) => sum + Number(pick(entry.row)), 0) / rows.length * 10) / 10;
  return { games: rows.length, scored: avg((row) => row.wisconsin_score), allowed: avg((row) => row.opponent_score) };
}

/** A vest's record in each season, newest first. */
export function seasonBreakdown(games, vest) {
  const bySeason = new Map();
  for (const game of done(games)) {
    if (game.outfit !== vest) continue;
    const year = seasonEndYear(game.date);
    if (!year) continue;
    const entry = bySeason.get(year) || { year, label: seasonTitle(year), wins: 0, losses: 0 };
    if (game.result === 'W') entry.wins += 1; else entry.losses += 1;
    bySeason.set(year, entry);
  }
  return [...bySeason.values()].sort((a, b) => b.year - a.year);
}

/** Default pair for the comparison: the two most-worn vests. */
export function defaultPair(briefs) {
  const sorted = [...(briefs || [])].sort((a, b) => b.games - a.games || a.outfit.localeCompare(b.outfit));
  return [sorted[0]?.outfit || null, sorted[1]?.outfit || null];
}
