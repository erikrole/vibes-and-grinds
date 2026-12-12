/**
 * Coffee journal first viewport: brand, visit count, and averages together.
 * The wordmark lives in the shared masthead; this is the journal's own heading.
 */
import CountUp from './CountUp';

export default function CoffeeJournalHero({
  visitCount,
  avgVibe,
  avgCoffee,
  avgComposite,
  onAddVisit,
  showAddVisit = false,
}) {
  return (
    <section className="journal-hero" aria-labelledby="journal-brand">
      <div className="journal-hero__brand-row">
        <div className="journal-hero__brand">
          <h2 id="journal-brand" className="journal-hero__title">Coffee journal</h2>
          <p className="journal-hero__lede">
            AJ’s stops around Madison and on the road with the Badgers.
          </p>
        </div>
        {showAddVisit && onAddVisit && (
          <div className="journal-hero__cta">
            <button type="button" onClick={onAddVisit} className="btn-primary">
              Add visit
            </button>
            <p className="journal-hero__cta-hint">Browse the log below, or press <kbd>n</kbd></p>
          </div>
        )}
      </div>

      <div className="journal-hero__summary" aria-label="Journal summary">
        <div className="journal-hero__count">
          <p className="hero-numeral journal-hero__numeral"><CountUp value={visitCount} /></p>
          <p className="journal-hero__count-label">
            {visitCount === 1 ? 'stop logged' : 'stops logged'}
          </p>
        </div>

        <div className="rule-v journal-hero__rule-v" aria-hidden="true" />
        <div className="rule-h journal-hero__rule-h" aria-hidden="true" />

        <div className="journal-hero__stats">
          <EditorialStat label="Vibe" value={avgVibe} index={0} />
          <EditorialStat label="Coffee" value={avgCoffee} index={1} />
          <EditorialStat label="Overall" value={avgComposite} suffix="/ 20" index={2} />
        </div>
      </div>
    </section>
  );
}

function EditorialStat({ label, value, suffix, index = 0 }) {
  return (
    <div className="journal-hero__stat">
      <p className="eyebrow truncate">{label}</p>
      <div className="journal-hero__stat-value">
        <span className="journal-hero__stat-num"><CountUp value={value} delay={120 + index * 90} /></span>
        {suffix && <span className="journal-hero__stat-suffix">{suffix}</span>}
      </div>
    </div>
  );
}
