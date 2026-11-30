import { useCallback, useMemo, useRef, useState } from 'react';
import { formatDate, formatLocationLabel } from '../utils/vestTrackerMath';
import { vestRecords, vestSwatch } from '../utils/vestPicker';
import useFocusTrap from '../hooks/useFocusTrap';

/**
 * "Which vest?" sheet for one game. Big tiles with each vest's all-time record; one tap logs it,
 * then a short stamp confirms before the sheet closes.
 */
export default function VestPicker({ row, games, onPick, onClose }) {
  const [saving, setSaving] = useState('');
  const [error, setError] = useState('');
  const [newVest, setNewVest] = useState('');
  const [addingNew, setAddingNew] = useState(false);
  const [stamped, setStamped] = useState('');
  const panelRef = useRef(null);
  const closeRef = useRef(null);
  const records = useMemo(() => vestRecords(games), [games]);
  const unworn = useMemo(() => {
    const worn = new Set(records.map((record) => record.vest));
    return [...new Set(games.map((game) => game.outfit).filter(Boolean))].filter((vest) => !worn.has(vest)).sort();
  }, [games, records]);

  const close = useCallback(() => { if (!saving) onClose(); }, [saving, onClose]);
  useFocusTrap(panelRef, { onEscape: close, enabled: true, initialFocusRef: closeRef });

  const pick = async (vest) => {
    const name = vest.trim();
    if (!name || saving) return;
    setSaving(name); setError('');
    try {
      await onPick(name);
      setStamped(name);
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      setTimeout(onClose, reduce ? 500 : 950);
    } catch (err) {
      setError(err.message);
      setSaving('');
    }
  };

  const where = formatLocationLabel(row.location, 'full');
  const score = row.score && Number.isFinite(row.score.wisconsin) ? ` ${row.score.wisconsin}–${row.score.opponent}` : '';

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
            <span className={`vpk-result ${row.result === 'W' ? 'is-w' : 'is-l'}`}>{row.result}{score}{row.overtime ? ' OT' : ''}</span>
            <h2 id="vest-picker-title" className="vp-display vpk-title">Which vest {where} {row.opponent}?</h2>
            <p className="vp-section-note">{formatDate(row.date)}</p>
          </div>

          {error && <p role="alert" className="vgf-error mx-5 sm:mx-6">{error}</p>}

          <div className="vpk-grid" role="list">
            {records.map((record) => (
              <button
                key={record.vest}
                type="button"
                role="listitem"
                className="vpk-tile"
                disabled={Boolean(saving)}
                aria-busy={saving === record.vest}
                onClick={() => pick(record.vest)}
                aria-label={`${record.vest}, ${record.wins} and ${record.losses}`}
              >
                <span className="vpk-swatch" style={{ '--swatch': vestSwatch(record.vest) }} aria-hidden="true" />
                <span className="vpk-name">{record.vest}</span>
                <span className="vpk-record">{record.wins}–{record.losses}{record.streak ? <em> · {record.streak}</em> : null}</span>
                <span className="vpk-bar" aria-hidden="true"><span style={{ width: `${Math.round(record.pct * 100)}%` }} /></span>
                {record.badge && <span className="vpk-badge">{record.badge}</span>}
                {saving === record.vest && <span className="vpk-saving">Saving…</span>}
              </button>
            ))}
            {unworn.map((vest) => (
              <button key={vest} type="button" role="listitem" className="vpk-tile" disabled={Boolean(saving)} onClick={() => pick(vest)}>
                <span className="vpk-swatch" style={{ '--swatch': vestSwatch(vest) }} aria-hidden="true" />
                <span className="vpk-name">{vest}</span>
                <span className="vpk-record">No finals yet</span>
              </button>
            ))}
            {addingNew ? (
              <form className="vpk-tile vpk-new-form" role="listitem" onSubmit={(event) => { event.preventDefault(); pick(newVest); }}>
                <span className="vpk-swatch" style={{ '--swatch': vestSwatch(newVest) }} aria-hidden="true" />
                <input autoFocus value={newVest} disabled={Boolean(saving)} onChange={(event) => setNewVest(event.target.value)} placeholder="e.g. Red Vest" aria-label="New vest name"
                  onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); setAddingNew(false); } }} />
                <button type="submit" className="vt-btn-primary text-sm" disabled={!newVest.trim() || Boolean(saving)}>Wear it</button>
              </form>
            ) : (
              <button type="button" role="listitem" className="vpk-tile vpk-new" disabled={Boolean(saving)} onClick={() => setAddingNew(true)}>
                <span className="vpk-plus" aria-hidden="true">+</span>
                <span className="vpk-name">New vest</span>
                <span className="vpk-record">First time out</span>
              </button>
            )}
          </div>

          {stamped && (
            <div className="vpk-stamp-wrap" role="status">
              <div className={`vpk-stamp ${row.result === 'W' ? 'is-w' : 'is-l'}`}>
                <span>Logged</span>
                <strong>{stamped}</strong>
                <span>{row.result === 'W' ? 'Win' : 'Loss'}{score}</span>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
