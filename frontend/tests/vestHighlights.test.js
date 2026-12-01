import assert from 'node:assert/strict';
import test from 'node:test';
import { buildPlaques, defaultPair, pointsFor, seasonBreakdown } from '../src/utils/vestHighlights.js';
import { buildOutfitBriefs } from '../src/utils/vestInsights.js';

const games = [
  { id: 1, date: '2025-11-03', opponent: 'Campbell', outfit: 'Red Vest', result: 'W', ranking: null },
  { id: 2, date: '2025-11-08', opponent: 'NIU', outfit: 'Red Vest', result: 'W', ranking: null },
  { id: 3, date: '2025-12-01', opponent: 'Illinois', outfit: 'Gray Suit Coat', result: 'W', ranking: 8, overtime: true },
  { id: 4, date: '2026-11-02', opponent: 'Denver', outfit: 'Red Vest', result: 'L', ranking: null },
];
const scores = [
  { game_id: 1, wisconsin_score: 90, opponent_score: 50 },
  { game_id: 2, wisconsin_score: 70, opponent_score: 60 },
  { game_id: 3, wisconsin_score: 92, opponent_score: 90 },
  { game_id: 4, wisconsin_score: 60, opponent_score: 70 },
];

test('plaques are counted from saved games and finals', () => {
  const plaques = buildPlaques(games, scores, buildOutfitBriefs(games, scores));
  const byKey = Object.fromEntries(plaques.map((plaque) => [plaque.key, plaque]));
  assert.equal(byKey.streak.value, '2 wins'); assert.equal(byKey.streak.vest, 'Red Vest');
  assert.equal(byKey.biggest.value, '+40'); assert.equal(byKey.biggest.game.id, 1);
  assert.equal(byKey.closest.value, '+2 OT');
  assert.equal(byKey.closet.value, '2'); assert.equal(byKey.closet.detail, 'in 4 games');
  assert.equal(byKey.ranked.detail, 'Gray Suit Coat');
});

test('points, seasons, and the default comparison pair', () => {
  assert.deepEqual(pointsFor(games, scores, 'Red Vest'), { games: 3, scored: 73.3, allowed: 60 });
  assert.deepEqual(seasonBreakdown(games, 'Red Vest').map((s) => [s.label, s.wins, s.losses]), [['2026–27', 0, 1], ['2025–26', 2, 0]]);
  assert.deepEqual(defaultPair(buildOutfitBriefs(games, scores)), ['Red Vest', 'Gray Suit Coat']);
});

test('the vest card lists the record and biggest wins as facts', async () => {
  const { vestCardLines } = await import('../src/utils/vestShareCard.js');
  const briefs = buildOutfitBriefs(games, scores);
  const red = briefs.find((brief) => brief.outfit === 'Red Vest');
  const lines = vestCardLines({ outfit: red, career: { wins: 2, losses: 1, games: 3 }, games, scores });
  assert.equal(lines.record, '2–1'); assert.equal(lines.pct, 67);
  assert.deepEqual(lines.best, ['+40  vs Campbell', '+10  vs NIU']);
  assert.equal(lines.streak, 'Best run: 2 straight wins');
});
