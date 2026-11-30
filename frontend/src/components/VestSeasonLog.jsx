import { memo, useState } from 'react';
import VestPicker from './VestPicker';
import { formatDate, formatLocationLabel, toSuperscript } from '../utils/vestTrackerMath';
import { formFromScheduleGame } from '../utils/vestSchedulePicker';
import { vestSwatch } from '../utils/vestPicker';

/**
 * The season, game by game. AJ works every game, so each ESPN final shows its result and either
 * the vest he wore or a picker to log it in one step.
 */
function VestSeasonLog({ rows, games, canLog, onLog, onView, onSignIn, onManual, seasonTitle, loading }) {
  const [showAll, setShowAll] = useState(false);
  const [picking, setPicking] = useState(null);
  const logged = rows.filter((row) => row.saved?.outfit).length;
  const waiting = rows.length - logged;
  const visible = showAll ? rows : rows.slice(0, 12);

  return (
    <section className="vp-section" aria-labelledby="vest-season-log-heading">
      <div className="vp-section-head">
        <div>
          <h2 id="vest-season-log-heading">Games worked</h2>
          <p className="vp-section-note">
            {rows.length
              ? `${logged} of ${rows.length} logged${waiting ? ` · ${waiting} still need a vest` : ''}. Results from ESPN.`
              : loading ? 'Loading the schedule…' : `No ${seasonTitle} games played yet.`}
          </p>
        </div>
        {rows.length > 12 && (
          <button type="button" onClick={() => setShowAll((value) => !value)} className="vp-text-btn">
            {showAll ? 'Show recent' : `View all ${rows.length}`}
          </button>
        )}
      </div>

      {rows.length > 0 && (
        <ul className="vp-tickets vsl-list">
          {visible.map((row) => (
            <SeasonRow key={row.key} row={row} canLog={canLog} onPick={setPicking} onView={onView} onSignIn={onSignIn} />
          ))}
        </ul>
      )}

      {picking && (
        <VestPicker
          row={picking}
          games={games}
          onPick={(vest) => onLog({ ...formFromScheduleGame(picking.event), outfit: vest })}
          onClose={() => setPicking(null)}
        />
      )}

      {canLog && onManual && (
        <p className="vsl-manual">
          Missing a game? <button type="button" className="vp-text-btn" onClick={onManual}>Log it by hand</button>
        </p>
      )}
    </section>
  );
}

function SeasonRow({ row, canLog, onPick, onView, onSignIn }) {
  const where = formatLocationLabel(row.location, 'full');
  const label = `${where} ${row.opponent}, ${formatDate(row.date)}`;
  const outfit = row.saved?.outfit || '';

  let vestCell;
  if (outfit) {
    vestCell = <span className="vsl-vest"><span className="vsl-dot" style={{ '--swatch': vestSwatch(outfit) }} aria-hidden="true" />{outfit}</span>;
  } else if (!row.event || row.saved) {
    vestCell = <span className="vsl-missing">No vest logged</span>;
  } else if (!canLog) {
    vestCell = onSignIn
      ? <button type="button" className="vsl-missing vsl-signin" onClick={onSignIn}>Sign in to log</button>
      : <span className="vsl-missing">Not logged</span>;
  } else {
    vestCell = <button type="button" className="vsl-log" onClick={() => onPick(row)} aria-label={`Log vest for ${label}`}>Log vest</button>;
  }

  const score = row.score && Number.isFinite(row.score.wisconsin)
    ? `${row.score.wisconsin}–${row.score.opponent}${row.overtime ? ' OT' : ''}`
    : row.overtime ? 'OT' : '';
  const body = (
    <>
      <span className={`vp-stub ${row.result === 'W' ? 'is-w' : 'is-l'}`}>
        <span className="vp-stub-mark">{row.result}</span>
      </span>
      <span className="vp-ticket-body">
        <strong className="vp-opponent">
          {where} {row.ranking ? <span className="vp-rank">{toSuperscript(row.ranking)}</span> : null}{row.opponent}
        </strong>
        <span className="vp-ticket-meta">
          <span>{formatDate(row.date)}</span>
          {score ? <span className="vsl-score">{score}</span> : null}
        </span>
      </span>
    </>
  );

  return (
    <li className={`vp-ticket vsl-row${outfit ? '' : ' is-open'}`}>
      {row.saved && onView ? (
        <button type="button" className="vp-ticket-hit" onClick={() => onView(row.saved)} aria-label={`View ${label}`}>{body}</button>
      ) : (
        <div className="vp-ticket-hit">{body}</div>
      )}
      <div className="vsl-cell">{vestCell}</div>
    </li>
  );
}

export default memo(VestSeasonLog);
