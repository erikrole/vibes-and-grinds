import { forwardRef, memo, useEffect, useState } from 'react';
import { defaultPair, pointsFor } from '../utils/vestHighlights';
import VestChip from './VestChip';

const pct = (brief) => (brief ? `${brief.winRatePct}%` : '—');
const rec = (record) => (record?.games ? `${record.wins}–${record.losses}` : '—');
const signed = (value) => (value == null ? '—' : `${value > 0 ? '+' : ''}${value}`);

/**
 * Tale of the tape: two vests side by side, starting with the two most worn.
 * Rows are counted records; the better side of each row is marked, nothing is advised.
 */
const VestCompare = forwardRef(function VestCompare({ briefs, games, scores, pick }, ref) {
  const [pair, setPair] = useState(() => defaultPair(briefs));
  const names = [...(briefs || [])].sort((x, y) => y.games - x.games || x.outfit.localeCompare(y.outfit)).map((brief) => brief.outfit);

  useEffect(() => {
    setPair((current) => {
      const fallback = defaultPair(briefs);
      return current.map((name, index) => (name && names.includes(name) ? name : fallback[index]));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [names.join('|')]);

  useEffect(() => {
    if (!pick?.vest) return;
    setPair((current) => [pick.vest, current[1] && current[1] !== pick.vest ? current[1] : names.find((name) => name !== pick.vest) || null]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pick]);

  if ((briefs || []).length < 2) return null;
  const [a, b] = pair.map((name) => (briefs || []).find((brief) => brief.outfit === name));
  const ptsA = a ? pointsFor(games, scores, a.outfit) : null;
  const ptsB = b ? pointsFor(games, scores, b.outfit) : null;
  const rows = [
    ['Record', rec(a), rec(b), a?.wins - a?.losses, b?.wins - b?.losses],
    ['Win %', pct(a), pct(b), a?.winRatePct, b?.winRatePct],
    ['Avg margin', signed(a?.margin?.avg), signed(b?.margin?.avg), a?.margin?.avg, b?.margin?.avg],
    ['Points scored', ptsA?.scored ?? '—', ptsB?.scored ?? '—', ptsA?.scored, ptsB?.scored],
    ['Points allowed', ptsA?.allowed ?? '—', ptsB?.allowed ?? '—', ptsA ? -ptsA.allowed : null, ptsB ? -ptsB.allowed : null],
    ['Home', rec(a?.home), rec(b?.home)],
    ['Away', rec(a?.away), rec(b?.away)],
    ['Neutral', rec(a?.neutral), rec(b?.neutral)],
    ['Vs ranked', rec(a?.ranked), rec(b?.ranked), a?.ranked?.wins, b?.ranked?.wins],
    ['Best win run', a?.streak?.longestWin || '—', b?.streak?.longestWin || '—', a?.streak?.longestWin, b?.streak?.longestWin],
  ];

  return (
    <section ref={ref} className="vp-section" aria-labelledby="vest-compare-heading">
      <div className="vp-section-head">
        <div>
          <h2 id="vest-compare-heading">Tale of the tape</h2>
          <p className="vp-section-note">Two vests this season, side by side. The stronger number in each row is marked.</p>
        </div>
      </div>
      <div className="vp-tape">
        <div className="vp-tape-head">
          {[0, 1].map((slot) => (
            <label key={slot} className="vp-tape-pick">
              <VestChip name={pair[slot] || ''} size="lg" />
              <select aria-label={`Vest ${slot + 1}`} value={pair[slot] || ''} onChange={(event) => setPair((current) => { const next = [...current]; next[slot] = event.target.value; return next; })}>
                {names.map((name) => <option key={name} value={name} disabled={name === pair[slot === 0 ? 1 : 0]}>{name}</option>)}
              </select>
            </label>
          ))}
        </div>
        <table className="vp-tape-table">
          <tbody>
            {rows.map(([label, left, right, scoreA, scoreB]) => {
              const comparable = Number.isFinite(scoreA) && Number.isFinite(scoreB) && scoreA !== scoreB;
              return (
                <tr key={label}>
                  <td className={comparable && scoreA > scoreB ? 'is-edge' : ''}>{left}</td>
                  <th scope="row">{label}</th>
                  <td className={comparable && scoreB > scoreA ? 'is-edge' : ''}>{right}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
});

export default memo(VestCompare);
