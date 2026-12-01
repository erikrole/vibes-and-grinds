import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatDate, formatLocationLabel } from '../utils/vestTrackerMath';
import { recordAfter, vestRecords } from '../utils/vestPicker';
import useFocusTrap from '../hooks/useFocusTrap';
import VestChip from './VestChip';

const scoreText = (row) => (row.score && Number.isFinite(row.score.wisconsin) ? ` ${row.score.wisconsin}–${row.score.opponent}` : '');

/**
 * "Which vest?" sheet for one game. Big tiles with each vest's all-time record; one tap logs it,
 * a stamp shows the vest's new record, then the sheet closes or moves to the next unlogged game.
 */
export default function VestPicker({ row, games, nextRow, onNext, onPick, onClose }) {
  const [saving, setSaving] = useState('');
  const [error, setError] = useState('');
  const [newVest, setNewVest] = useState('');
  const [addingNew, setAddingNew] = useState(false);
  const [query, setQuery] = useState('');
  const [stamp, setStamp] = useState(null);
  const panelRef = useRef(null);
  const closeRef = useRef(null);
  const timer = useRef(null);
  const records = useMemo(() => vestRecords(games), [games]);
  const unworn = useMemo(() => {
    const worn = new Set(records.map((record) => record.vest));
    return [...new Set(games.map((game) => game.outfit).filter(Boolean))].filter((vest) => !worn.has(vest)).sort();
  }, [games, records]);
  const needle = query.trim().toLowerCase();
  const shown = needle ? records.filter((record) => record.vest.toLowerCase().includes(needle)) : records;
  const shownUnworn = needle ? unworn.filter((vest) => vest.toLowerCase().includes(needle)) : unworn;

  useEffect(() => () => clearTimeout(timer.current), []);
  // A new game in the same sheet starts fresh.
  useEffect(() => { setStamp(null); setSaving(''); setError(''); setQuery(''); setAddingNew(false); setNewVest(''); panelRef.current?.scrollTo?.(0, 0); }, [row.key]);

  const close = useCallback(() => { if (!saving || stamp) onClose(); }, [saving, stamp, onClose]);
  useFocusTrap(panelRef, { onEscape: close, enabled: true, initialFocusRef: closeRef });

  const pick = async (vest) => {
    const name = vest.trim();
    if (!name || saving) return;
    const line = recordAfter(games, name, row.result);
    setSaving(name); setError('');
    try {
      await onPick(name);
      panelRef.current?.scrollTo?.(0, 0);
      setStamp({ vest: name, line });
      if (!nextRow) {
        const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        timer.current = setTimeout(onClose, reduce ? 700 : 1300);
      }
    } catch (err) {
      setError(err.message);
      setSaving('');
    }
  };

  const where = formatLocationLabel(row.location, 'full');

  return (
    <div className="dialog-shell vest-tracker" role="dialog" aria-modal="true" aria-labelledby="vest-picker-title">
      <button className="dialog-backdrop" onClick={close} aria-label="Close vest picker" />
      <div className="dialog-positioner">
        <section ref={panelRef} className="dialog-panel max-w-2xl overflow-y-auto vt-detail-panel vpk-panel">
          <div className="vt-section-head sticky top-0 z-10 bg-[color:var(--vt-card)]">
            <span className="vt-label vt-label-red">Log your vest</span>
            <button ref={closeRef} type="button" onClick={close} className="vt-label hover:text-[color:var(--vt-ink)] transition-colors">Close</button>
          </div>

          <div className="vpk-game">
            <span className={`vpk-result ${row.result === 'W' ? 'is-w' : 'is-l'}`}>{row.result}{scoreText(row)}{row.overtime ? ' OT' : ''}</span>
            <h2 id="vest-picker-title" className="vp-display vpk-title">Which vest {where} {row.opponent}?</h2>
            <p className="vp-section-note">{formatDate(row.date)}{row.location === 'N' ? ' · Neutral site' : ''}</p>
          </div>

          {records.length + unworn.length > 10 && (
            <div className="vpk-search">
              <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a vest" aria-label="Find a vest" />
            </div>
          )}

          {error && <p role="alert" className="vgf-error mx-5 sm:mx-6">{error}</p>}

          <div className="vpk-grid" role="list">
            {shown.map((record) => (
              <button
                key={record.vest}
                type="button"
                role="listitem"
                className="vpk-tile"
                disabled={Boolean(saving)}
                aria-busy={saving === record.vest}
                onClick={() => pick(record.vest)}
                aria-label={`${record.vest}, ${record.wins} and ${record.losses}${record.lastWorn ? ', worn last game' : ''}`}
              >
                <VestChip name={record.vest} size="lg" />
                <span className="vpk-name">{record.vest}</span>
                <span className="vpk-record">{record.wins}–{record.losses}{record.streak ? <em> · {record.streak}</em> : null}</span>
                <span className="vpk-bar" aria-hidden="true"><span style={{ width: `${Math.round(record.pct * 100)}%` }} /></span>
                {record.badge && <span className="vpk-badge">{record.badge}</span>}
                {record.lastWorn && <span className="vpk-last">Worn last game</span>}
                {saving === record.vest && !stamp && <span className="vpk-saving">Saving…</span>}
              </button>
            ))}
            {shownUnworn.map((vest) => (
              <button key={vest} type="button" role="listitem" className="vpk-tile" disabled={Boolean(saving)} onClick={() => pick(vest)}>
                <VestChip name={vest} size="lg" />
                <span className="vpk-name">{vest}</span>
                <span className="vpk-record">No finals yet</span>
              </button>
            ))}
            {addingNew ? (
              <form className="vpk-tile vpk-new-form" role="listitem" onSubmit={(event) => { event.preventDefault(); pick(newVest); }}>
                <VestChip name={newVest} size="lg" />
                <input autoFocus value={newVest} disabled={Boolean(saving)} onChange={(event) => setNewVest(event.target.value)} placeholder="e.g. Red Vest" aria-label="New vest name"
                  onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); setAddingNew(false); } }} />
                <button type="submit" className="vt-btn-primary text-sm" disabled={!newVest.trim() || Boolean(saving)}>Wear it</button>
              </form>
            ) : (
              <button type="button" role="listitem" className="vpk-tile vpk-new" disabled={Boolean(saving)} onClick={() => { setAddingNew(true); setNewVest(query); }}>
                <span className="vpk-plus" aria-hidden="true">+</span>
                <span className="vpk-name">New vest</span>
                <span className="vpk-record">First time out</span>
              </button>
            )}
          </div>

          {stamp && (
            <div className="vpk-stamp-wrap" role="status">
              <div className={`vpk-stamp ${row.result === 'W' ? 'is-w' : 'is-l'}`}>
                <span>Logged · {row.result === 'W' ? 'Win' : 'Loss'}{scoreText(row)}</span>
                <strong>{stamp.vest}</strong>
                {stamp.line ? <span className="vpk-stamp-line">Now {stamp.line}</span> : null}
              </div>
              {nextRow && (
                <div className="vpk-next">
                  <button type="button" className="vt-btn-primary" onClick={() => onNext(nextRow)}>
                    Next: {formatLocationLabel(nextRow.location, 'full')} {nextRow.opponent} →
                  </button>
                  <button type="button" className="vt-btn-ghost" onClick={onClose}>Done</button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
