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
