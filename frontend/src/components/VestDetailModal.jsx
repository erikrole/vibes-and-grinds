import { APP_MODES, productSwitchHref } from '../constants/appModes';
import { useCallback, useMemo, useRef, useState } from 'react';
import useFocusTrap from '../hooks/useFocusTrap';
import { formatDate, formatLocationLabel, toSuperscript } from '../utils/vestTrackerMath';
import { seasonBreakdown } from '../utils/vestHighlights';
import { vestRecords } from '../utils/vestPicker';
import { shareVestCard } from '../utils/vestShareCard';
import { Record } from './VestInsights';
import VestChip from './VestChip';

const isDone = (game) => game.result === 'W' || game.result === 'L';

/** Link from a game to that day's stop in the coffee journal (sibling host in production). */
const coffeeVisitHref = (id) => {
  const base = productSwitchHref(APP_MODES.VIBES);
  return `${base}${base.includes('?') ? '&' : '?'}visit=${encodeURIComponent(id)}`;
};

export default function VestDetailModal({ game, outfit, seasonGames, allGames, scores, coffeeByDate, seasonLabel, onClose, onEditGame, onFilterOutfit, onCompare }) {
  const panelRef = useRef(null);
  const closeRef = useRef(null);
  const handleClose = useCallback(() => onClose(), [onClose]);
  useFocusTrap(panelRef, { onEscape: handleClose, initialFocusRef: closeRef });

  const scoreRow = useMemo(
    () => game ? (scores || []).find((row) => String(row.game_id) === String(game.id) || (game.espn_event_id && String(row.espn_event_id) === String(game.espn_event_id))) : null,
    [game, scores]
  );

  return (
    <div className="dialog-shell vest-tracker" role="dialog" aria-modal="true" aria-labelledby="vest-detail-title">
      <button className="dialog-backdrop" onClick={handleClose} aria-label="Close details" />
      <div className="dialog-positioner">
        <section ref={panelRef} className="dialog-panel max-w-2xl overflow-y-auto vt-detail-panel">
          <header className="vt-section-head sticky top-0 z-10 bg-[color:var(--vt-card)]">
            <span className="vt-label vt-label-red">{game ? 'Game' : 'Vest'}</span>
            <button ref={closeRef} type="button" onClick={handleClose} className="vt-label hover:text-[color:var(--vt-ink)]">Close</button>
          </header>
          {game ? (
            <GameDetail
              game={game}
              score={scoreRow}
              coffee={coffeeByDate?.[game.date] || []}
              onEdit={onEditGame ? () => { onClose(); onEditGame(game); } : undefined}
            />
          ) : (
            <OutfitDetail
              outfit={outfit}
              seasonGames={seasonGames}
              allGames={allGames}
              seasonLabel={seasonLabel}
              scores={scores}
              onFilter={() => { onFilterOutfit(outfit.outfit); onClose(); }}
              onCompare={onCompare ? () => { onCompare(outfit.outfit); onClose(); } : undefined}
            />
          )}
        </section>
      </div>
    </div>
  );
}

function GameDetail({ game, score, coffee, onEdit }) {
  const done = isDone(game);
  const hasScore = score?.wisconsin_score != null && score?.opponent_score != null;
  const hasHalf = score?.wisconsin_h1 != null && score?.opponent_h1 != null;
  const where = [score?.venue, score?.venue_city].filter(Boolean).join(', ');
  return (
    <div className="vd-body">
      <p className="vt-label">
        {formatDate(game.date) || 'Date TBD'}
        {game.location === 'N' ? <span className="vd-tag">Neutral site</span> : null}
      </p>
      <h2 id="vest-detail-title" className="vd-title">
        {formatLocationLabel(game.location, 'full')} {game.ranking ? <span className="vp-rank">{toSuperscript(game.ranking)}</span> : null}{game.opponent}
      </h2>
      <div className="vd-final">
        <span className={`vpk-result ${game.result === 'W' ? 'is-w' : game.result === 'L' ? 'is-l' : 'is-tbd'}`}>
          {done ? game.result : 'TBD'}{hasScore ? ` ${score.wisconsin_score}–${score.opponent_score}` : ''}{game.overtime ? ' OT' : ''}
        </span>
        {game.outfit ? <VestChip name={game.outfit} size="md" showName /> : <span className="vsl-missing">No vest logged</span>}
      </div>
      <dl className="vd-facts">
        {hasHalf && <Fact label="Halftime" value={`${score.wisconsin_h1}–${score.opponent_h1}`} />}
        {where && <Fact label="Venue" value={where} />}
        {score?.broadcast && <Fact label="TV" value={score.broadcast} />}
        {score?.attendance ? <Fact label="Attendance" value={Number(score.attendance).toLocaleString()} /> : null}
        {game.quadrant ? <Fact label="NET quadrant" value={`Q${game.quadrant}`} /> : null}
        {coffee.length > 0 && <Fact label="Coffee that day" value={coffee.map((stop, index) => (
          <span key={stop.id ?? stop.shop}>{index > 0 ? ' · ' : ''}{stop.id != null ? <a className="vd-coffee-link" href={coffeeVisitHref(stop.id)}>{stop.shop}</a> : stop.shop}</span>
        ))} />}
      </dl>
      {onEdit && (
        <div className="vd-actions"><button type="button" onClick={onEdit} className="vt-btn-ghost text-sm">Edit game</button></div>
      )}
    </div>
  );
}

function OutfitDetail({ outfit, seasonGames, allGames, seasonLabel, scores, onFilter, onCompare }) {
  const [sharing, setSharing] = useState('');
  const name = outfit?.outfit;
  const allTime = seasonLabel === 'All-time';
  const history = useMemo(() => ((allTime ? allGames : seasonGames) || []).filter((entry) => entry.outfit === name && isDone(entry)), [allTime, allGames, seasonGames, name]);
  const career = useMemo(() => vestRecords(allGames || []).find((record) => record.vest === name), [allGames, name]);
  const seasons = useMemo(() => seasonBreakdown(allGames || [], name), [allGames, name]);
  if (!outfit) return null;

  const share = async () => {
    setSharing('Making the card…');
    try { setSharing(await shareVestCard({ outfit, career, games: allGames, scores })); }
    catch { setSharing('Could not make the card.'); }
  };

  return (
    <div className="vd-body">
      <div className="vd-vest-head">
        <VestChip name={name} size="lg" />
        <div>
          <p className="vt-label">Vest</p>
          <h2 id="vest-detail-title" className="vd-title">{name}</h2>
        </div>
      </div>
      <div className="vd-records">
        <div>
          <span className="vp-kicker vp-kicker-ink">{seasonLabel || 'This season'}</span>
          <strong><Record wins={outfit.wins} losses={outfit.losses} /></strong>
          <small>{outfit.winRatePct}% · {outfit.games} {outfit.games === 1 ? 'game' : 'games'}</small>
        </div>
        {career && !allTime && (
          <div>
            <span className="vp-kicker vp-kicker-ink">All-time</span>
            <strong><Record wins={career.wins} losses={career.losses} /></strong>
            <small>{Math.round(career.pct * 100)}% · {career.games} {career.games === 1 ? 'game' : 'games'}</small>
          </div>
        )}
        <div>
          <span className="vp-kicker vp-kicker-ink">Home · away · neutral</span>
          <strong className="vd-splits">{split(outfit.home)} · {split(outfit.away)} · {split(outfit.neutral)}</strong>
          {outfit.margin ? <small>Average margin {outfit.margin.avg > 0 ? '+' : ''}{outfit.margin.avg}</small> : null}
        </div>
      </div>
      {seasons.length > 1 && (
        <p className="vd-seasons">{seasons.map((season) => `${season.label} ${season.wins}–${season.losses}`).join(' · ')}</p>
      )}
      <p className="vt-label mt-6 mb-2">{seasonLabel || 'Season'} games</p>
      <ul className="vd-history">
        {[...history].reverse().map((entry) => (
          <li key={entry.id}>
            <strong className={`vp-mini-result ${entry.result === 'W' ? 'is-w' : 'is-l'}`}>{entry.result}</strong>
            <span>{formatLocationLabel(entry.location, 'full')} {entry.opponent}{entry.location === 'N' ? ' (N)' : ''}</span>
            <small>{formatDate(entry.date)}</small>
          </li>
        ))}
      </ul>
      <div className="vd-actions">
        <button type="button" onClick={onFilter} className="vt-btn-primary text-sm">Show only {name}</button>
        {onCompare && <button type="button" onClick={onCompare} className="vt-btn-ghost text-sm">Compare with…</button>}
        <button type="button" onClick={share} className="vt-btn-ghost text-sm">Share card</button>
      </div>
      {sharing && <p role="status" className="vp-section-note mt-2">{sharing}</p>}
    </div>
  );
}

function split(record) {
  return record?.games ? `${record.wins}–${record.losses}` : '—';
}

function Fact({ label, value }) {
  return <div><dt className="vp-kicker vp-kicker-ink">{label}</dt><dd>{value}</dd></div>;
}
