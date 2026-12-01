// A 1080×1350 PNG "vest card": swatch, record, win bar, streak, margin, and best wins. Facts only.
import { scoredGames } from './vestHighlights.js';
import { vestSwatch } from './vestPicker.js';

const W = 1080;
const H = 1350;
const RED = '#c5050c';
const INK = '#1d1815';
const MUTE = '#6f6660';
const PAPER = '#faf7f2';
const WIN = '#0c6e32';

/** Lines for the card, kept separate from drawing so they can be tested. */
export function vestCardLines({ outfit, career, games, scores }) {
  const name = outfit.outfit;
  const record = career || { wins: outfit.wins, losses: outfit.losses, games: outfit.games };
  const best = scoredGames(games, scores)
    .filter((entry) => entry.game.outfit === name && entry.margin > 0)
    .sort((a, b) => b.margin - a.margin)
    .slice(0, 3)
    .map((entry) => `+${entry.margin}  ${entry.game.location === '@' ? 'at' : 'vs'} ${entry.game.opponent}`);
  return {
    name,
    record: `${record.wins}–${record.losses}`,
    pct: record.games ? Math.round((record.wins / record.games) * 100) : 0,
    games: record.games,
    streak: outfit.streak?.longestWin >= 2 ? `Best run: ${outfit.streak.longestWin} straight wins` : '',
    margin: outfit.margin ? `Average margin ${outfit.margin.avg > 0 ? '+' : ''}${outfit.margin.avg}` : '',
    best,
  };
}

async function drawCard(lines) {
  try { await document.fonts?.ready; } catch { /* system fonts are fine */ }
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = RED; ctx.fillRect(0, 0, W, 150);
  ctx.fillStyle = '#fff';
  ctx.font = '700 34px "Barlow Condensed", Barlow, sans-serif';
  ctx.fillText('WISCONSIN VEST TRACKER', 80, 92);

  ctx.beginPath(); ctx.arc(170, 330, 90, 0, Math.PI * 2);
  ctx.fillStyle = vestSwatch(lines.name); ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(29,24,21,.25)'; ctx.stroke();

  ctx.fillStyle = INK;
  ctx.font = '700 76px "Barlow Condensed", Barlow, sans-serif';
  const name = lines.name.length > 18 ? `${lines.name.slice(0, 17)}…` : lines.name;
  ctx.fillText(name.toUpperCase(), 300, 320);
  ctx.fillStyle = MUTE; ctx.font = '500 34px Inter, sans-serif';
  ctx.fillText(`All-time · ${lines.games} ${lines.games === 1 ? 'game' : 'games'}`, 300, 372);

  ctx.fillStyle = INK; ctx.font = '700 260px Anton, Impact, sans-serif';
  ctx.fillText(lines.record, 80, 700);
  ctx.fillStyle = '#e6dfd4'; ctx.fillRect(80, 750, 920, 26);
  ctx.fillStyle = WIN; ctx.fillRect(80, 750, Math.round(920 * lines.pct / 100), 26);
  ctx.fillStyle = MUTE; ctx.font = '600 34px Inter, sans-serif';
  ctx.fillText(`${lines.pct}% wins`, 80, 830);

  let y = 920;
  ctx.fillStyle = INK; ctx.font = '600 40px Inter, sans-serif';
  for (const text of [lines.streak, lines.margin].filter(Boolean)) { ctx.fillText(text, 80, y); y += 64; }
  if (lines.best.length) {
    y += 16;
    ctx.fillStyle = RED; ctx.font = '700 30px "Barlow Condensed", Barlow, sans-serif';
    ctx.fillText('BIGGEST WINS', 80, y); y += 56;
    ctx.fillStyle = INK; ctx.font = '500 38px Inter, sans-serif';
    for (const text of lines.best) { ctx.fillText(text, 80, y); y += 56; }
  }
  ctx.fillStyle = MUTE; ctx.font = '500 28px Inter, sans-serif';
  ctx.fillText('coffee.erikrole.com/?app=vest', 80, H - 70);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

/** Share the card where the Web Share API takes files; otherwise download it. Returns a status line. */
export async function shareVestCard(input) {
  const lines = vestCardLines(input);
  const blob = await drawCard(lines);
  if (!blob) throw new Error('Canvas unavailable');
  const file = new File([blob], `${lines.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-vest-card.png`, { type: 'image/png' });
  if (navigator.share && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: `${lines.name} — Vest tracker` }); return 'Shared.'; }
    catch (error) { if (error?.name === 'AbortError') return ''; }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = file.name; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'Card downloaded.';
}
