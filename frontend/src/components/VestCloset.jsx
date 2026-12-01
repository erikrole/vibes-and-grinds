import { memo, useMemo, useState } from 'react';
import { vestRecords, vestShape } from '../utils/vestPicker';
import VestChip from './VestChip';

const GROUPS = [
  { value: 'all', label: 'All' },
  { value: 'vests', label: 'Vests', shapes: ['vest', 'zip', 'puffer'] },
  { value: 'suits', label: 'Suits', shapes: ['suit'] },
  { value: 'tops', label: 'Tops', shapes: ['pullover', 'polo'] },
];

/**
 * Every vest AJ has worn, like a closet: this season's record up front, all-time underneath,
 * and the last five results as round markers.
 */
function VestCloset({ allGames, seasonBriefs, seasonLabel, onView }) {
  const [group, setGroup] = useState('all');
  const career = useMemo(() => vestRecords(allGames), [allGames]);
  const season = useMemo(() => new Map((seasonBriefs || []).map((brief) => [brief.outfit, brief])), [seasonBriefs]);
  const groups = GROUPS.filter((entry) => entry.value === 'all' || career.some((record) => entry.shapes.includes(vestShape(record.vest))));
  const shown = career
    .filter((record) => group === 'all' || GROUPS.find((entry) => entry.value === group)?.shapes.includes(vestShape(record.vest)))
    .sort((a, b) => (season.get(b.vest)?.games || 0) - (season.get(a.vest)?.games || 0) || b.games - a.games || a.vest.localeCompare(b.vest));

  if (!career.length) {
    return <p className="vp-note">The closet fills in as vests are logged.</p>;
  }

  return (
    <section className="vp-section" aria-labelledby="vest-closet-heading">
      <div className="vp-section-head">
        <div>
          <h2 id="vest-closet-heading">The closet</h2>
          <p className="vp-section-note">{career.length} {career.length === 1 ? 'piece' : 'pieces'} worn. {seasonLabel} record up front, all-time below.</p>
        </div>
      </div>
      {groups.length > 2 && (
        <div className="vc-groups" role="group" aria-label="Filter the closet">
          {groups.map((entry) => (
            <button key={entry.value} type="button" aria-pressed={group === entry.value} className={group === entry.value ? 'is-active' : ''} onClick={() => setGroup(entry.value)}>
              {entry.value === 'all' ? null : <VestChip name={entry.value === 'vests' ? 'Vest' : entry.value === 'suits' ? 'Suit' : 'Pullover'} size="sm" />}
              {entry.label}
            </button>
          ))}
        </div>
      )}
      <ul className="vc-grid">
        {shown.map((record) => {
          const now = season.get(record.vest);
          return (
            <li key={record.vest}>
              <button type="button" className="vc-tile" onClick={() => onView(record.vest)}>
                {record.badge ? <span className="vpk-badge">{record.badge}</span> : null}
                <VestChip name={record.vest} size="lg" />
                <span className="vc-name">{record.vest}</span>
                <span className="vc-record">
                  {now ? <strong>{now.wins}–{now.losses}</strong> : <strong className="vc-idle">—</strong>}
                  <small>{now ? seasonLabel : `Not worn ${seasonLabel}`}</small>
                </span>
                <span className="vc-career">All-time {record.wins}–{record.losses}</span>
                <span className="vc-form" aria-label={`Last ${Math.min(5, record.results.length)} results`}>
                  {record.results.slice(-5).map((result, index) => <span key={index} className={`vh-dot ${result === 'W' ? 'is-w' : 'is-l'}`}>{result}</span>)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default memo(VestCloset);
