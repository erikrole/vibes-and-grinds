import { json } from './auth.mjs';
import { fetchScheduleGames } from './vest-schedule.mjs';
export const mapGame = (row) => ({ id: row.game_id, date: row.date, location: row.location || 'vs', opponent: row.opponent,
  ranking: row.ranking, outfit: row.outfit || '', result: row.result || '', overtime: Boolean(row.overtime), espn_event_id: row.espn_event_id });

const realDay = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;

export async function vestRoute(request, DB, fetcher = fetch) {
  const revision = (await DB.prepare('SELECT revision FROM vest_state WHERE id = 1').first()).revision;
  if (request.method === 'GET') return json({ revision, games: (await DB.prepare('SELECT * FROM vest_games ORDER BY date ASC, game_id ASC').all()).results.map(mapGame) });
  if (request.method === 'POST') return vestQuickWrite(request, DB, revision, fetcher);
  if (request.method !== 'PUT') return json({ error: 'Method not allowed.' }, 405);
  const payload = await request.json();
  const games = payload.games;
  if (!Array.isArray(games) || games.length > 500 || !Number.isInteger(payload.revision)) return json({ error: 'Reload the saved game list before editing.' }, 400);
  const seen = new Set();
  for (const game of games) {
    if (!Number.isSafeInteger(game.id) || game.id < 1 || seen.has(game.id) || typeof game.opponent !== 'string' || !game.opponent.trim()
      || (game.date != null && game.date !== '' && (typeof game.date !== 'string' || !realDay(game.date.trim())))
      || !['', 'W', 'L'].includes(game.result || '') || !['vs', '@', 'N'].includes(game.location || 'vs')
      || (game.ranking != null && game.ranking !== '' && (!Number.isInteger(Number(game.ranking)) || Number(game.ranking) < 1))) return json({ error: 'Every game needs a unique ID and valid game details.' }, 400);
    seen.add(game.id);
  }
  if (payload.revision !== revision) return json({ error: 'The game list changed in another session. Reload before saving.' }, 409);
  const previous = (await DB.prepare('SELECT * FROM vest_games ORDER BY game_id').all()).results;
  const token = crypto.randomUUID();
  const locked = '(SELECT commit_token FROM vest_state WHERE id = 1) = ?';
  const ops = [DB.prepare('UPDATE vest_state SET commit_token = ? WHERE id = 1 AND revision = ?').bind(token, payload.revision),
    DB.prepare(`INSERT INTO vest_snapshots (games_json) SELECT ? WHERE ${locked}`).bind(JSON.stringify(previous), token)];
  if (games.length) ops.push(DB.prepare(`DELETE FROM vest_games WHERE game_id NOT IN (${games.map(() => '?').join(',')}) AND ${locked}`).bind(...games.map((game) => game.id), token));
  else ops.push(DB.prepare(`DELETE FROM vest_games WHERE ${locked}`).bind(token));
  for (const game of games) ops.push(DB.prepare(`INSERT INTO vest_games (game_id, date, location, opponent, ranking, outfit, result, overtime, espn_event_id, updated_at)
    SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP WHERE ${locked}
    ON CONFLICT(game_id) DO UPDATE SET date=excluded.date, location=excluded.location, opponent=excluded.opponent,
      ranking=excluded.ranking, outfit=excluded.outfit, result=excluded.result, overtime=excluded.overtime,
      espn_event_id=COALESCE(excluded.espn_event_id, vest_games.espn_event_id), updated_at=CURRENT_TIMESTAMP`)
    .bind(game.id, (game.date || '').trim() || null, game.location || 'vs', game.opponent.trim(), game.ranking ? Number(game.ranking) : null,
      game.outfit || '', game.result || '', game.overtime ? 1 : 0, game.espn_event_id || null, token));
  ops.push(DB.prepare(`UPDATE vest_state SET revision = revision + 1, commit_token = NULL WHERE id = 1 AND ${locked}`).bind(token));
  const results = await DB.batch(ops);
  if (!results[results.length - 1].meta.changes) return json({ error: 'The game list changed in another session. Reload before saving.' }, 409);
  return json({ success: true, saved: games.length, revision: revision + 1 });
}


const DATE = /^\d{4}-\d{2}-\d{2}$/;
const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const conflict = () => json({ error: 'The game list changed in another session. Reload and try again.' }, 409);
const chicagoToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
export const seasonOf = (date) => {
  const [year, month] = String(date || '').split('-').map(Number);
  return Number.isFinite(year) && Number.isFinite(month) ? (month >= 7 ? year + 1 : year) : null;
};
const finished = (result) => result === 'W' || result === 'L';

/** One new game, normalized. Returns null when a field is invalid. */
export function cleanNewGame(game) {
  if (!game || typeof game !== 'object') return null;
  const opponent = text(game.opponent, 80);
  const date = game.date == null || game.date === '' ? null : String(game.date);
  const ranking = game.ranking == null || game.ranking === '' ? null : Number(game.ranking);
  const espn = game.espn_event_id == null || game.espn_event_id === '' ? null : String(game.espn_event_id);
  if (!opponent || (date && !DATE.test(date)) || !['', 'W', 'L'].includes(game.result || '')
    || !['vs', '@', 'N'].includes(game.location || 'vs') || (ranking != null && (!Number.isInteger(ranking) || ranking < 1 || ranking > 400))
    || (espn && !/^\d{1,20}$/.test(espn))) return null;
  return { date, location: game.location || 'vs', opponent, ranking, outfit: text(game.outfit, 60),
    result: game.result || '', overtime: game.result ? Boolean(game.overtime) : false, espn_event_id: espn };
}

/** ESPN finals for the given seasons, keyed by event ID. Seasons ESPN cannot serve are skipped. */
async function espnFinals(seasons, fetcher) {
  const finals = new Map();
  let reached = false;
  for (const season of [...new Set(seasons)].filter(Boolean)) {
    try {
      for (const game of await fetchScheduleGames(season, fetcher)) if (finished(game.result)) finals.set(game.espnEventId, game);
      reached = true;
    } catch { /* this season stays as saved */ }
  }
  return { finals, reached };
}

/**
 * Narrow writes that both owner and contributor sessions may make:
 * - add: one finished game with its outfit. A schedule game takes its result from ESPN; a game ESPN does not list needs a past date and a W/L.
 * - log: the outfit (and, for a game ESPN does not list, the result) of a game with no result yet.
 * - sync: fill results ESPN has posted for saved, linked games that have none.
 * Finished games, opponents, dates and deletions stay on the owner-only PUT.
 */
async function vestQuickWrite(request, DB, revision, fetcher) {
  let payload;
  try { payload = await request.json(); } catch { return json({ error: 'Send a game to save.' }, 400); }
  const previous = (await DB.prepare('SELECT * FROM vest_games ORDER BY game_id').all()).results;
  const token = crypto.randomUUID();
  const locked = '(SELECT commit_token FROM vest_state WHERE id = 1) = ?';
  const writes = [];
  const listPayload = async (rev) => json({ success: true, revision: rev,
    games: (await DB.prepare('SELECT * FROM vest_games ORDER BY date ASC, game_id ASC').all()).results.map(mapGame) });

  if (payload?.add) {
    const game = cleanNewGame(payload.add);
    if (!game) return json({ error: 'Add an opponent and check the game details.' }, 400);
    if (!game.outfit) return json({ error: 'Pick the vest you wore.' }, 400);
    if (previous.length >= 500) return json({ error: 'The game list is full.' }, 400);
    if (game.espn_event_id) {
      if (previous.some((row) => row.espn_event_id === game.espn_event_id)) return json({ error: 'That game is already saved.' }, 409);
      const { finals, reached } = await espnFinals([seasonOf(game.date)], fetcher);
      if (!reached) return json({ error: 'Could not reach ESPN for the final. Try again in a minute.' }, 502);
      const final = finals.get(game.espn_event_id);
      if (!final) return json({ error: 'ESPN has no final for that game yet. Add it after the game ends.' }, 400);
      game.result = final.result;
      game.overtime = final.overtime;
    } else if (!finished(game.result) || !game.date || game.date > chicagoToday()) {
      return json({ error: 'Add games once they are played, with the date and a win or loss.' }, 400);
    }
    writes.push(DB.prepare(`INSERT INTO vest_games (game_id, date, location, opponent, ranking, outfit, result, overtime, espn_event_id, updated_at)
      SELECT (SELECT COALESCE(MAX(game_id), 0) + 1 FROM vest_games), ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP WHERE ${locked}`)
      .bind(game.date, game.location, game.opponent, game.ranking, game.outfit, game.result, game.overtime ? 1 : 0, game.espn_event_id, token));
  } else if (payload?.log) {
    const { id } = payload.log;
    const row = previous.find((item) => item.game_id === id);
    if (!Number.isSafeInteger(id) || !row) return json({ error: 'That game is no longer saved. Reload and try again.' }, 404);
    if (finished(row.result)) return json({ error: 'That game already has a result. Ask Erik to change it.' }, 403);
    const wantsResult = payload.log.result !== undefined && payload.log.result !== '';
    if (wantsResult && row.espn_event_id) return json({ error: 'This result comes from ESPN once the game is final.' }, 400);
    const result = wantsResult ? payload.log.result : '';
    if (!['', 'W', 'L'].includes(result)) return json({ error: 'Choose a win or a loss.' }, 400);
    const outfit = payload.log.outfit === undefined ? row.outfit || '' : text(payload.log.outfit, 60);
    writes.push(DB.prepare(`UPDATE vest_games SET outfit = ?, result = ?, overtime = ?, updated_at = CURRENT_TIMESTAMP
      WHERE game_id = ? AND COALESCE(result, '') NOT IN ('W', 'L') AND ${locked}`).bind(outfit, result, result && payload.log.overtime ? 1 : 0, id, token));
  } else if (payload?.sync) {
    const today = chicagoToday();
    const waiting = previous.filter((row) => row.espn_event_id && !finished(row.result) && row.date && row.date <= today);
    if (!waiting.length) return listPayload(revision);
    const { finals } = await espnFinals(waiting.map((row) => seasonOf(row.date)), fetcher);
    for (const row of waiting) {
      const final = finals.get(String(row.espn_event_id));
      if (!final) continue;
      writes.push(DB.prepare(`UPDATE vest_games SET result = ?, overtime = ?, updated_at = CURRENT_TIMESTAMP
        WHERE game_id = ? AND COALESCE(result, '') NOT IN ('W', 'L') AND ${locked}`).bind(final.result, final.overtime ? 1 : 0, row.game_id, token));
    }
    if (!writes.length) return listPayload(revision);
  } else {
    return json({ error: 'Send a game to save.' }, 400);
  }

  const ops = [DB.prepare('UPDATE vest_state SET commit_token = ? WHERE id = 1 AND revision = ?').bind(token, revision),
    DB.prepare(`INSERT INTO vest_snapshots (games_json) SELECT ? WHERE ${locked}`).bind(JSON.stringify(previous), token),
    ...writes,
    DB.prepare(`UPDATE vest_state SET revision = revision + 1, commit_token = NULL WHERE id = 1 AND ${locked}`).bind(token)];
  const results = await DB.batch(ops);
  if (!results[results.length - 1].meta.changes) return conflict();
  return listPayload(revision + 1);
}
