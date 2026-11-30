import { normalizeTeamName } from './vestTrackerMath.js';

const savedKey = (date, opponent) => `${date || ''}|${normalizeTeamName(opponent || '')}`;

/**
 * Finished schedule games that are not saved yet, newest first. Only ESPN finals are offered:
 * future and unfinished games cannot be added. A game counts as saved when its ESPN ID matches,
 * or when the date and opponent do.
 */
export function addableScheduleGames(scheduleEvents = [], savedGames = []) {
  const savedIds = new Set(savedGames.map((game) => game.espn_event_id).filter(Boolean).map(String));
  const savedDates = new Set(savedGames.map((game) => savedKey(game.date, game.opponent)));
  return scheduleEvents
    .filter((game) => game?.date && game.opponent && (game.result === 'W' || game.result === 'L')
      && !savedIds.has(String(game.espnEventId || ''))
      && !savedDates.has(savedKey(game.date, game.opponent)))
    .sort((a, b) => b.date.localeCompare(a.date));
}

/** Form fields for a tapped schedule game. The outfit is left for the person adding it. */
export function formFromScheduleGame(game) {
  return {
    date: game.date || '',
    location: game.location || 'vs',
    opponent: game.opponent || '',
    ranking: game.ranking ? String(game.ranking) : '',
    outfit: '',
    result: game.result === 'W' || game.result === 'L' ? game.result : '',
    overtime: Boolean(game.overtime),
    espn_event_id: game.espnEventId ? String(game.espnEventId) : '',
  };
}

/** The season menu in the add sheet also reaches back a few seasons with nothing saved yet. */
export function backfillSeasonChoices(choices = [], current, depth = 4) {
  const years = [...choices];
  for (let offset = 0; offset <= depth; offset += 1) if (Number.isFinite(current)) years.push(current - offset);
  return [...new Set(years.filter(Number.isFinite))].sort((a, b) => b - a);
}

/**
 * Every game of the season for the dashboard log: ESPN finals merged with saved games, newest first.
 * AJ works every game, so an ESPN final with no saved row is a game still waiting for its vest.
 * Saved games ESPN does not list are kept. The saved result wins over ESPN's when both exist.
 */
export function buildSeasonRows(scheduleEvents = [], savedGames = []) {
  const used = new Set();
  const rows = [];
  for (const event of scheduleEvents) {
    if (!event?.date || !event.opponent || (event.result !== 'W' && event.result !== 'L')) continue;
    const saved = savedGames.find((game) => !used.has(game.id) && (
      (game.espn_event_id && String(game.espn_event_id) === String(event.espnEventId))
      || savedKey(game.date, game.opponent) === savedKey(event.date, event.opponent)));
    if (saved) used.add(saved.id);
    rows.push({
      key: `espn-${event.espnEventId}`,
      date: event.date,
      opponent: saved?.opponent || event.opponent,
      location: saved?.location || event.location,
      ranking: saved ? saved.ranking : event.ranking,
      result: saved?.result === 'W' || saved?.result === 'L' ? saved.result : event.result,
      overtime: saved?.result ? Boolean(saved.overtime) : Boolean(event.overtime),
      score: event.score || null,
      saved: saved || null,
      event,
    });
  }
  for (const game of savedGames) {
    if (used.has(game.id) || (game.result !== 'W' && game.result !== 'L')) continue;
    rows.push({ key: `saved-${game.id}`, date: game.date || '', opponent: game.opponent, location: game.location,
      ranking: game.ranking, result: game.result, overtime: Boolean(game.overtime), score: null, saved: game, event: null });
  }
  return rows.sort((a, b) => b.date.localeCompare(a.date));
}
