import assert from 'node:assert/strict';
import test from 'node:test';
import { recordAfter, vestMark, vestRecords, vestShape, vestSwatch } from '../src/utils/vestPicker.js';

test('swatches follow the color in the vest name', () => {
  assert.equal(vestSwatch('Black Zipup Vest'), '#151214');
  assert.equal(vestSwatch('Grey Vest'), '#8c8784');
  assert.notEqual(vestSwatch('Light Gray Vest'), vestSwatch('Dark Gray Vest'));
  assert.equal(vestSwatch('Pink Motion W Polo'), '#e58fb0');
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

test('garment shapes come from the name', () => {
  assert.deepEqual(['Puffer with Block W', 'Black Zipup Vest', 'Black Pullover', 'Pink Motion W Polo', 'Gray Suit Coat', 'Red Vest'].map(vestShape),
    ['puffer', 'zip', 'pullover', 'polo', 'suit', 'vest']);
});

test('the logging stamp shows the record after the new game', () => {
  const games = [{ date: '2026-01-01', outfit: 'Red Vest', result: 'W' }, { date: '2026-01-02', outfit: 'Red Vest', result: 'W' }];
  assert.equal(recordAfter(games, 'Red Vest', 'W'), '3–0 · 3W');
  assert.equal(recordAfter(games, 'New Vest', 'L'), '0–1');
  assert.equal(vestRecords(games)[0].lastWorn, true);
});

test('only named chest marks receive a badge', () => {
  for (const name of ['Bucky', 'Black vest with Badgers', 'Block W', 'motion w polo', 'Vintage W', 'W']) assert.ok(vestMark(name));
  for (const name of [undefined, 'White Vest', 'Black Pullover', 'Black with stripes']) assert.equal(vestMark(name), false);
});
