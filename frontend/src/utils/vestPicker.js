// Swatches, garment shapes and records for vest chips. Colors and shapes come from words in the vest's name.
const SWATCHES = [
  [/\b(red|cardinal|crimson)\b/, '#c5050c'],
  [/\bpink\b/, '#e58fb0'],
  [/\b(light gr[ae]y|heather|silver)\b/, '#b9b4ae'],
  [/\b(dark gr[ae]y|charcoal)\b/, '#55504c'],
  [/\bgr[ae]y\b/, '#8c8784'],
  [/\bblack\b/, '#151214'],
  [/\b(white|cream|ivory)\b/, '#f2eee8'],
  [/\bnavy\b/, '#1f2a44'],
  [/\bblue\b/, '#2f5fa8'],
  [/\b(green|olive)\b/, '#4a6b3a'],
  [/\b(tan|khaki|camel|brown)\b/, '#a7845a'],
];

export function vestSwatch(name = '') {
  const lower = String(name).toLowerCase();
  return SWATCHES.find(([pattern]) => pattern.test(lower))?.[1] || '#6f6660';
}

export function vestMark(name = '') {
  return /\b(bucky|badgers|w)\b/i.test(name);
}

/** Garment shape for the chip icon: puffer, zip, pullover, polo, suit, or vest. */
export function vestShape(name = '') {
  const lower = String(name).toLowerCase();
  if (/puffer/.test(lower)) return 'puffer';
  if (/zip/.test(lower)) return 'zip';
  if (/pullover|hoodie|sweater/.test(lower)) return 'pullover';
  if (/polo|shirt/.test(lower)) return 'polo';
  if (/suit|coat|blazer|jacket/.test(lower)) return 'suit';
  return 'vest';
}

/** Dark swatches need a light outline to read on the dark theme. */
export const isDarkSwatch = (color) => ['#151214', '#1f2a44', '#55504c'].includes(color);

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
  const lastWorn = [...records].sort((a, b) => (b.last || '').localeCompare(a.last || ''))[0]?.vest;
  return records.map((record, index) => ({
    ...record,
    lastWorn: record.vest === lastWorn,
    badge: best && record.vest === best.vest ? 'Best record' : index === 0 && record.games > 1 ? 'Most worn' : '',
  }));
}

/** A vest's record line after adding one more result, for the logging stamp. */
export function recordAfter(games, vest, result) {
  const next = vestRecords([...games, { date: '9999-12-31', outfit: vest, result }]).find((record) => record.vest === vest);
  return next ? `${next.wins}–${next.losses}${next.streak ? ` · ${next.streak}` : ''}` : '';
}
