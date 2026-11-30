import assert from 'node:assert/strict';
import test from 'node:test';
import { addableScheduleGames, backfillSeasonChoices, buildSeasonRows, formFromScheduleGame } from '../src/utils/vestSchedulePicker.js';

const schedule = [
  { espnEventId: '1', date: '2025-11-03', opponent: 'Northern Illinois', location: 'vs', result: 'W', ranking: null },
  { espnEventId: '2', date: '2025-11-10', opponent: 'Purdue', location: '@', result: 'L', overtime: true, ranking: 4 },
  { espnEventId: '3', date: '2025-11-20', opponent: 'Iowa', location: 'N', result: '', ranking: null },
  { espnEventId: '4', date: '2025-12-01', opponent: 'Michigan State', location: 'vs', result: '', ranking: 9 },
  { espnEventId: '5', date: '2025-12-05', opponent: 'Indiana', location: '@', result: '', ranking: null },
];

test('only unsaved ESPN finals are offered, newest first', () => {
  const saved = [
    { espn_event_id: '1', date: '2025-11-03', opponent: 'NIU' },
    { date: '2025-11-10', opponent: 'Purdue Boilermakers' },
  ];
  assert.deepEqual(addableScheduleGames(schedule, []).map((game) => game.espnEventId), ['2', '1']);
  assert.deepEqual(addableScheduleGames(schedule, [saved[0]]).map((game) => game.espnEventId), ['2']);
  assert.deepEqual(addableScheduleGames(schedule, [{ date: '2025-11-10', opponent: 'Purdue' }]).map((game) => game.espnEventId), ['1']);
});

test('a tapped schedule game fills everything except the outfit', () => {
  assert.deepEqual(formFromScheduleGame(schedule[1]), {
    date: '2025-11-10', location: '@', opponent: 'Purdue', ranking: '4', outfit: '', result: 'L', overtime: true, espn_event_id: '2',
  });
  assert.equal(formFromScheduleGame(schedule[2]).result, '');
});

test('the add sheet can reach earlier seasons with no saved games', () => {
  assert.deepEqual(backfillSeasonChoices([2027, 2026], 2027, 3), [2027, 2026, 2025, 2024]);
});

test('the season log lists every final, marks logged games, and keeps games ESPN misses', () => {
  const saved = [
    { id: 7, espn_event_id: '2', date: '2025-11-10', opponent: 'Purdue', location: '@', outfit: 'Red Vest', result: 'L', overtime: false },
    { id: 8, date: '2025-10-20', opponent: 'Exhibition', location: 'vs', outfit: 'Black Vest', result: 'W' },
    { id: 9, espn_event_id: '5', date: '2025-12-05', opponent: 'Indiana', location: '@', outfit: '', result: '' },
  ];
  const rows = buildSeasonRows(schedule, saved);
  assert.deepEqual(rows.map((row) => [row.opponent, row.result, row.saved?.outfit ?? null]), [
    ['Purdue', 'L', 'Red Vest'],
    ['Northern Illinois', 'W', null],
    ['Exhibition', 'W', 'Black Vest'],
  ]);
});
