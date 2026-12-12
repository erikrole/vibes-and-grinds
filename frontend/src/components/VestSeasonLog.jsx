import { memo, useState } from 'react';
import { formatLocationLabel, toSuperscript } from '../utils/vestTrackerMath';
import useEntrance from '../hooks/useEntrance';
import VestChip from './VestChip';

const WEEKDAY = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' });
const MONTH = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });
const dateParts = (iso) => {
  const date = new Date(`${iso}T12:00:00Z`);
  if (!Number.isFinite(date.getTime())) return { weekday: '', month: '', day: '' };
  return { weekday: WEEKDAY.format(date), month: MONTH.format(date), day: String(date.getUTCDate()) };
};

/**
 * Every game of the season, newest first, in a sports-app results list:
 * date, opponent, the vest AJ wore (or a Log vest button), and the final.
 */
function VestSeasonLog({ rows: allRows, canLog, onPick, onView, onSignIn, onManual, seasonTitle, loading, filter, onClearFilter, coffeeByDate }) {
  const [showAll, setShowAll] = useState(false);
  const entering = useEntrance();
  const logged = allRows.filter((row) => row.saved?.outfit).length;
  const waiting = allRows.length - logged;
  const rows = filter ? allRows.filter((row) => row.saved?.outfit === filter) : allRows;
  const visible = showAll ? rows : rows.slice(0, 15);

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
        {rows.length > 15 && (
          <button type="button" onClick={() => setShowAll((value) => !value)} className="vp-text-btn">
            {showAll ? 'Show recent' : `View all ${rows.length}`}
          </button>
        )}
      </div>

      {rows.length > 0 && (
        <ul className={`vg-list ${entering}`}>
          {visible.map((row) => (
            <GameRow key={row.key} row={row} canLog={canLog} onPick={onPick} onView={onView} onSignIn={onSignIn} coffee={coffeeByDate?.[row.date]} />
          ))}
        </ul>
      )}

      {canLog && onManual && (
        <p className="vsl-manual">
          Missing a game? <button type="button" className="vp-text-btn" onClick={onManual}>Log it by hand</button>
        </p>
      )}
    </section>
  );
}

function GameRow({ row, canLog, onPick, onView, onSignIn, coffee }) {
  const where = formatLocationLabel(row.location, 'full');
  const { weekday, month, day } = dateParts(row.date);
  const outfit = row.saved?.outfit || '';
  const label = `${where} ${row.opponent}, ${month} ${day}`;
  const won = row.result === 'W';
  const hasScore = row.score && Number.isFinite(row.score.wisconsin);

  let vest;
  if (outfit) vest = <VestChip name={outfit} size="sm" showName />;
  else if (!row.event || row.saved) vest = <span className="vsl-missing">No vest logged</span>;
  else if (canLog) vest = <button type="button" className="vg-log" onClick={() => onPick(row)} aria-label={`Log vest for ${label}`}>+ Log vest</button>;
  else vest = onSignIn
    ? <button type="button" className="vsl-missing vsl-signin" onClick={onSignIn}>Sign in to log</button>
    : <span className="vsl-missing">Not logged</span>;

  const body = (
    <>
      <span className="vg-date" aria-hidden="true"><small>{weekday}</small><strong>{day}</strong><small>{month}</small></span>
      <span className="vg-main">
        <strong className="vg-opp">
          {where} {row.ranking ? <span className="vp-rank">{toSuperscript(row.ranking)}</span> : null}{row.opponent}
          {row.location === 'N' ? <span className="vsl-tag">Neutral</span> : null}
        </strong>
        {coffee?.length ? <span className="vsl-coffee" title={coffee.map((stop) => stop.shop).join(', ')}><svg className="vsl-cup" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h12v5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5V9Z" /><path d="M17 10.5h1.2a2.3 2.3 0 0 1 0 4.6H17" /></svg>{coffee[0].shop}{coffee.length > 1 ? ` +${coffee.length - 1}` : ''}</span> : null}
      </span>
      <span className="vg-final">
        <span className={`vh-pill ${won ? 'is-w' : 'is-l'}`}>{row.result}</span>
        {hasScore ? <span className="vg-score">{row.score.wisconsin}–{row.score.opponent}{row.overtime ? <small> OT</small> : null}</span> : null}
      </span>
    </>
  );

  return (
    <li className={`vg-row${outfit ? '' : ' is-open'}`}>
      {row.saved && onView
        ? <button type="button" className="vg-hit" onClick={() => onView(row.saved)} aria-label={`View ${label}`}>{body}</button>
        : <div className="vg-hit">{body}</div>}
      <div className="vg-vest">{vest}</div>
    </li>
  );
}

export default memo(VestSeasonLog);
