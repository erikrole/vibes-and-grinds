import { memo, useState } from 'react';
import VestPicker from './VestPicker';
import { formatDate, formatLocationLabel, toSuperscript } from '../utils/vestTrackerMath';
import { formFromScheduleGame } from '../utils/vestSchedulePicker';
import VestChip from './VestChip';

/**
 * The season, game by game. AJ works every game, so each ESPN final shows its result and either
 * the vest he wore or a picker to log it in one step.
 */
function VestSeasonLog({ rows: allRows, games, canLog, onLog, onView, onSignIn, onManual, seasonTitle, loading, filter, onClearFilter, coffeeByDate }) {
  const [showAll, setShowAll] = useState(false);
  const [picking, setPicking] = useState(null);
  const logged = allRows.filter((row) => row.saved?.outfit).length;
  const waiting = allRows.length - logged;
  const rows = filter ? allRows.filter((row) => row.saved?.outfit === filter) : allRows;
  const visible = showAll ? rows : rows.slice(0, 12);
  // Oldest unlogged first, so a catch-up run walks forward through the season.
  const queue = allRows.filter((row) => row.event && !row.saved).reverse();

  return (
    <section className="vp-section" aria-labelledby="vest-season-log-heading">
      <div className="vp-section-head">
        <div>
          <h2 id="vest-season-log-heading">Games worked</h2>
          <p className="vp-section-note">
            {filter
              ? <>{rows.length} {rows.length === 1 ? 'game' : 'games'} in {filter}. <button type="button" className="vp-text-btn" onClick={onClearFilter}>Show all</button></>
              : allRows.length
                ? `${logged} of ${allRows.length} logged${waiting ? ` · ${waiting} still need a vest` : ''}. Results from ESPN.`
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
            <SeasonRow key={row.key} row={row} canLog={canLog} onPick={setPicking} onView={onView} onSignIn={onSignIn} coffee={coffeeByDate?.[row.date]} />
          ))}
        </ul>
      )}

      {picking && (
        <VestPicker
          row={picking}
          games={games}
          onPick={(vest) => onLog({ ...formFromScheduleGame(picking.event), outfit: vest })}
          nextRow={queue.find((row) => row.key !== picking.key) || null}
          onNext={(row) => setPicking(row)}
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

function SeasonRow({ row, canLog, onPick, onView, onSignIn, coffee }) {
  const where = formatLocationLabel(row.location, 'full');
  const label = `${where} ${row.opponent}, ${formatDate(row.date)}`;
  const outfit = row.saved?.outfit || '';

  let vestCell;
  if (outfit) {
    vestCell = <VestChip name={outfit} size="sm" showName className="vsl-vest" />;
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
          {row.location === 'N' ? <span className="vsl-tag">Neutral</span> : null}
          {coffee?.length ? <span className="vsl-coffee" title={coffee.map((stop) => stop.shop).join(', ')}>☕ {coffee[0].shop}{coffee.length > 1 ? ` +${coffee.length - 1}` : ''}</span> : null}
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
