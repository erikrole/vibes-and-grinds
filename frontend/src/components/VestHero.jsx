import { memo } from 'react';
import { formatDate, formatLocationLabel, toSuperscript } from '../utils/vestTrackerMath';
import { seasonTitle } from '../utils/vestSeason';
import CountUp from './CountUp';
import VestChip from './VestChip';

/**
 * Team-page header: the season record in a Wisconsin red band, home/road/neutral splits,
 * the last game with the vest AJ wore, and the next tip from the schedule.
 */
function VestHero({ season, seasonOptions, onSeason, record, splits, streak, filter, onClearFilter, lastGame, nextGame, canLog, onLog, onView, onSignIn }) {
  const total = record.wins + record.losses;
  const pct = total ? Math.round((record.wins / total) * 100) : null;
  return (
    <section className="vh" aria-labelledby="vest-page-heading">
      <div className="vh-band">
        <div className="vh-top">
          <div>
            <p className="vh-kicker">Wisconsin men’s basketball</p>
            <h2 id="vest-page-heading" className="vh-season">{seasonTitle(season)}</h2>
          </div>
          <label className="vh-select">
            <span className="sr-only">Season</span>
            <select aria-label="Season" value={season} onChange={(event) => onSeason(Number(event.target.value))}>
              {seasonOptions.map((year) => <option key={year} value={year}>{seasonTitle(year)}</option>)}
            </select>
          </label>
        </div>
        <div className="vh-grid">
        <div>
        <div className="vh-record">
          <p className="vh-num" aria-label={`${record.wins} wins, ${record.losses} losses`}><CountUp value={record.wins} /><span>–</span><CountUp value={record.losses} delay={120} /></p>
          <p className="vh-label">
            {filter ? <><VestChip name={filter} size="sm" /> {filter} record</> : total ? 'Season record' : 'No finals yet'}
            {pct != null ? ` · ${pct}%` : ''}
            {filter && <button type="button" onClick={onClearFilter} className="vh-clear">Show all</button>}
          </p>
        </div>
        {splits.length > 0 && (
          <ul className="vh-splits">
            {splits.map((split) => (
              <li key={split.label}><span>{split.label}</span><strong>{split.wins}–{split.losses}</strong></li>
            ))}
            {streak && streak.count >= 2 && (
              <li><span>{streak.result === 'W' ? 'Won' : 'Lost'}</span><strong>{streak.count} straight</strong></li>
            )}
          </ul>
        )}
        </div>
        {lastGame && <LastGame row={lastGame} canLog={canLog} onLog={onLog} onView={onView} onSignIn={onSignIn} />}
        </div>
      </div>

      {nextGame && (
        <p className="vh-next">
          <span>Next tip</span> {formatLocationLabel(nextGame.location, 'full')} {nextGame.opponent} · {formatDate(nextGame.date)}
        </p>
      )}
    </section>
  );
}

function LastGame({ row, canLog, onLog, onView, onSignIn }) {
  const won = row.result === 'W';
  const us = row.score?.wisconsin;
  const them = row.score?.opponent;
  const vest = row.saved?.outfit;
  const open = row.saved && onView ? () => onView(row.saved) : null;
  return (
    <article className={`vh-last ${won ? 'is-w' : 'is-l'}`}>
      <button type="button" className="vh-last-hit" onClick={open || undefined} disabled={!open} aria-label={`Last game: ${won ? 'win' : 'loss'} ${formatLocationLabel(row.location, 'full')} ${row.opponent}`}>
        <span className="vh-last-kicker">Last game · {formatDate(row.date)}{row.location === 'N' ? ' · Neutral' : ''}</span>
        <span className="vh-last-score">
          <span className={won ? 'is-lead' : 'is-trail'}>{Number.isFinite(us) ? us : '—'}</span>
          <span className="vh-last-mid"><span className={`vh-pill ${won ? 'is-w' : 'is-l'}`}>{row.result}{row.overtime ? ' OT' : ''}</span></span>
          <span className={won ? 'is-trail' : 'is-lead'}>{Number.isFinite(them) ? them : '—'}</span>
        </span>
        <span className="vh-last-teams">
          <span>Wisconsin</span>
          <span>{formatLocationLabel(row.location, 'full')} {row.ranking ? <span className="vp-rank">{toSuperscript(row.ranking)}</span> : null}{row.opponent}</span>
        </span>
      </button>
      <div className="vh-last-vest">
        {vest ? <><span>AJ wore</span><VestChip name={vest} size="md" showName /></>
          : canLog ? <><span>No vest logged</span><button type="button" className="vsl-log" onClick={() => onLog(row)}>Log vest</button></>
            : onSignIn ? <><span>No vest logged</span><button type="button" className="vp-text-btn" onClick={onSignIn}>Sign in to log</button></> : <span>No vest logged</span>}
      </div>
    </article>
  );
}

export default memo(VestHero);
