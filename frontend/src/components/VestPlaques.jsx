import { memo } from 'react';
import VestChip from './VestChip';

/** Factual season highlights. Each plaque opens the game or vest it counts. */
function VestPlaques({ plaques, onViewGame, onViewVest }) {
  if (!plaques?.length) return null;
  return (
    <section className="vp-section" aria-labelledby="vest-plaques-heading">
      <div className="vp-section-head">
        <h2 id="vest-plaques-heading">Season highlights</h2>
      </div>
      <ul className="vp-plaques">
        {plaques.map((plaque) => {
          const open = plaque.game ? () => onViewGame?.(plaque.game) : plaque.vest ? () => onViewVest?.(plaque.vest) : null;
          const vest = plaque.vest || plaque.game?.outfit;
          const body = (
            <>
              <span className="vp-kicker vp-kicker-ink">{plaque.label}</span>
              <strong>{plaque.value}</strong>
              <span className="vp-plaque-detail">{vest ? <VestChip name={vest} size="sm" /> : null}{plaque.detail}</span>
            </>
          );
          return <li key={plaque.key}>{open ? <button type="button" onClick={open}>{body}</button> : <div>{body}</div>}</li>;
        })}
      </ul>
    </section>
  );
}

export default memo(VestPlaques);
