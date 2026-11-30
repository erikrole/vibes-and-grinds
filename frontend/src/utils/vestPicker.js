// Swatches and records for the vest picker. Colors come from words in the vest's name.
const SWATCHES = [
  [/\b(red|cardinal|crimson)\b/, 'var(--vp-red, #c5050c)'],
  [/\b(black|charcoal)\b/, '#151214'],
  [/\b(gr[ae]y|heather|silver)\b/, '#8c8784'],
  [/\b(white|cream|ivory)\b/, '#f2eee8'],
  [/\b(navy)\b/, '#1f2a44'],
  [/\b(blue)\b/, '#2f5fa8'],
  [/\b(green|olive)\b/, '#4a6b3a'],
  [/\b(tan|khaki|camel|brown)\b/, '#a7845a'],
];

export function vestSwatch(name = '') {
  const lower = String(name).toLowerCase();
  return SWATCHES.find(([pattern]) => pattern.test(lower))?.[1] || '#6f6660';
}

/** All-time record per vest from completed games, most worn first, plus factual badges. */
export function vestRecords(games = []) {
  const byVest = new Map();
  for (const game of [...games].sort((a, b) => (a.date || '').localeCompare(b.date || ''))) {
    if (!game.outfit || (game.result !== 'W' && game.result !== 'L')) continue;
    const entry = byVest.get(game.outfit) || { vest: game.outfit, wins: 0, losses: 0, last: null, results: [] };
    if (game.result === 'W') entry.wins += 1; else entry.losses += 1;
    entry.results.push(game.result);
    entry.last = game.date || entry.last;
    byVest.set(game.outfit, entry);
  }
  const records = [...byVest.values()].map((entry) => {
    let streak = 0;
    for (let i = entry.results.length - 1; i >= 0 && entry.results[i] === entry.results[entry.results.length - 1]; i -= 1) streak += 1;
    return { ...entry, games: entry.wins + entry.losses, pct: entry.wins / (entry.wins + entry.losses),
      streak: streak >= 2 ? `${streak}${entry.results[entry.results.length - 1]}` : '' };
  }).sort((a, b) => b.games - a.games || b.pct - a.pct || a.vest.localeCompare(b.vest));
  const qualified = records.filter((record) => record.games >= 3);
  const best = [...qualified].sort((a, b) => b.pct - a.pct || b.games - a.games)[0];
  return records.map((record, index) => ({
    ...record,
    badge: best && record.vest === best.vest ? 'Best record' : index === 0 && record.games > 1 ? 'Most worn' : '',
  }));
}
