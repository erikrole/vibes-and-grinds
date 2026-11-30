import assert from 'node:assert/strict';
import test from 'node:test';
import { vestRecords, vestSwatch } from '../src/utils/vestPicker.js';

test('swatches follow the color in the vest name', () => {
  assert.equal(vestSwatch('Black Zipup Vest'), '#151214');
  assert.equal(vestSwatch('Grey Vest'), '#8c8784');
  assert.equal(vestSwatch('Lucky Pullover'), '#6f6660');
});

test('vest records count completed games, sort by most worn, and badge factually', () => {
  const games = [
    { date: '2026-01-01', outfit: 'Red Vest', result: 'W' },
    { date: '2026-01-02', outfit: 'Red Vest', result: 'L' },
    { date: '2026-01-03', outfit: 'Red Vest', result: 'W' },
    { date: '2026-01-04', outfit: 'Red Vest', result: 'W' },
    { date: '2026-01-05', outfit: 'Black Vest', result: 'W' },
    { date: '2026-01-06', outfit: 'Black Vest', result: 'W' },
    { date: '2026-01-07', outfit: 'Black Vest', result: 'W' },
    { date: '2026-01-08', outfit: 'Gray Vest', result: '' },
  ];
  const records = vestRecords(games);
  assert.deepEqual(records.map((r) => [r.vest, r.wins, r.losses, r.streak, r.badge]), [
    ['Red Vest', 3, 1, '2W', 'Most worn'],
    ['Black Vest', 3, 0, '3W', 'Best record'],
  ]);
});
