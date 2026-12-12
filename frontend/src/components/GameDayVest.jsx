import { useEffect, useState } from 'react';
import { APP_MODES, productSwitchHref } from '../constants/appModes';
import { fetchVestGames } from '../utils/api';
import { formatLocationLabel } from '../utils/vestTrackerMath';
import VestChip from './VestChip';

let gamesPromise = null;
const loadGames = () => {
  gamesPromise ||= fetchVestGames()
    .then((data) => (Array.isArray(data) ? data : data?.games || []))
    .catch(() => { gamesPromise = null; return []; });
  return gamesPromise;
};

/** On a visit made the day of a logged Badgers game: the vest AJ wore and how it went. */
export default function GameDayVest({ date }) {
  const [game, setGame] = useState(null);
  useEffect(() => {
    let live = true;
    setGame(null);
    if (!date) return undefined;
    loadGames().then((games) => {
      if (live) setGame(games.find((item) => item.date === String(date).slice(0, 10) && item.outfit) || null);
    });
    return () => { live = false; };
  }, [date]);

  if (!game) return null;
  const result = game.result === 'W' ? 'Won' : game.result === 'L' ? 'Lost' : null;
  return (
    <a className="gameday-vest" href={productSwitchHref(APP_MODES.VEST)}>
      <VestChip name={game.outfit} size="sm" />
      <span>
        <strong>AJ wore the {game.outfit}</strong>
        <small>{[result, `${formatLocationLabel(game.location, 'full')} ${game.opponent}`].filter(Boolean).join(' ')} · Vest Tracker</small>
      </span>
    </a>
  );
}
