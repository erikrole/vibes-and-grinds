import { useCallback, useState, useEffect, memo, useRef } from 'react';
import { formatDate, formatLocationLabel, toIsoDate, toSuperscript } from '../utils/vestTrackerMath';
import { formFromScheduleGame } from '../utils/vestSchedulePicker';
import { seasonTitle } from '../utils/vestSeason';
import useFocusTrap from '../hooks/useFocusTrap';

const emptyForm = (today = '') => ({
  date: today,
  location: 'vs',
  opponent: '',
  ranking: '',
  outfit: '',
  result: '',
  overtime: false,
  espn_event_id: '',
});

/**
 * Log/edit sheet. AJ picks a game he worked from ESPN's finals for the season, then the vest he wore.
 * Results come from ESPN. Hand entry is for played games ESPN does not list.
 */
function VestGameForm({
  enabled = true,
  canDelete = false,
  editingGame,
  existingOutfits,
  schedule,
  season,
  seasonOptions = [],
  onSeason,
  today = '',
  onSave,
  onDelete,
  onCancel,
  onSignIn,
  hideTrigger = false,
  manualRequest = 0,
}) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState('pick');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [formState, setFormState] = useState(() => emptyForm(today));
  const [addingOutfit, setAddingOutfit] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const panelRef = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    if (editingGame) {
      setOpen(true);
      setStep('details');
      setAddingOutfit(false);
      setFormState({
        date: editingGame.date || '',
        location: editingGame.location || 'vs',
        opponent: editingGame.opponent || '',
        ranking: editingGame.ranking ? String(editingGame.ranking) : '',
        outfit: editingGame.outfit || '',
        result: editingGame.result || '',
        overtime: Boolean(editingGame.overtime),
        espn_event_id: editingGame.espn_event_id || '',
      });
    }
  }, [editingGame]);

  // The season log opens hand entry directly for games ESPN does not list.
  useEffect(() => {
    if (!manualRequest) return;
    setFormState(emptyForm(today));
    setAddingOutfit(existingOutfits.length === 0);
    setError('');
    setStep('details');
    setOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manualRequest]);

  const reset = () => {
    setFormState(emptyForm(today));
    setAddingOutfit(false);
    setConfirmDelete(false);
    setError('');
  };

  const handleCancel = useCallback(() => {
    if (saving) return;
    setFormState(emptyForm(today));
    setAddingOutfit(false);
    setConfirmDelete(false);
    setError('');
    setOpen(false);
    onCancel?.();
  }, [onCancel, saving, today]);

  useFocusTrap(panelRef, { onEscape: handleCancel, enabled: enabled && (open || Boolean(editingGame)), initialFocusRef: closeRef });

  const start = () => {
    if (!enabled) { onSignIn?.(); return; }
    reset();
    setStep('pick');
    setAddingOutfit(existingOutfits.length === 0);
    setOpen(true);
  };

  const pickGame = (game) => {
    setError('');
    setFormState(formFromScheduleGame(game));
    setAddingOutfit(existingOutfits.length === 0);
    setStep('details');
  };

  const enterManually = () => {
    setError('');
    setFormState(emptyForm(today));
    setAddingOutfit(existingOutfits.length === 0);
    setStep('details');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const opponent = formState.opponent.trim();
    if (!opponent) return;
    if (!editingGame && !formState.outfit.trim()) { setError('Pick the vest you wore.'); return; }
    if (!editingGame && !formState.espn_event_id && !formState.result) { setError('Choose a win or a loss.'); return; }

    setSaving(true); setError('');
    try {
      await onSave({
        date: toIsoDate(formState.date),
        location: formState.location,
        opponent,
        ranking: formState.ranking.trim() ? parseInt(formState.ranking, 10) : null,
        outfit: formState.outfit.trim(),
        result: formState.result,
        overtime: formState.result ? Boolean(formState.overtime) : false,
        espn_event_id: formState.espn_event_id || null,
      });
      reset();
      setOpen(false);
    } catch (err) { setError(err.message); } finally { setSaving(false); }
  };

  if (!open && !editingGame) {
    if (hideTrigger) return null;
    return (
      <section className="mb-6">
        <button
          type="button"
          onClick={start}
          className="w-full border border-dashed border-[color:var(--vt-rule-strong)] rounded py-3.5 px-5 hover:border-[color:var(--vt-red)] hover:bg-[color:var(--vt-red-soft)] transition-colors group"
        >
          <span className="vt-condensed text-sm tracking-[0.18em] uppercase text-[color:var(--vt-ink-mute)] group-hover:text-[color:var(--vt-red)]">
            {enabled ? '+ Log a game you worked' : 'Sign in to log a game'}
          </span>
        </button>
      </section>
    );
  }

  const linked = Boolean(formState.espn_event_id);
  const fromSchedule = linked && !editingGame;
  const resultLabel = formState.result === 'W' ? 'Win' : formState.result === 'L' ? 'Loss' : 'Waiting for the final';
  const title = editingGame ? 'Edit game' : step === 'pick' ? 'Which game did you work?' : fromSchedule ? 'Log your vest' : 'Log a game by hand';

  return (
    <div className="dialog-shell vest-tracker" role="dialog" aria-modal="true" aria-labelledby="vest-game-form-title">
      <button className="dialog-backdrop" onClick={handleCancel} aria-label="Close game form" />
      <div className="dialog-positioner">
      <section ref={panelRef} className="dialog-panel max-w-3xl overflow-y-auto vt-detail-panel">
      <div className="vt-section-head sticky top-0 z-10 bg-[color:var(--vt-card)]">
        <span id="vest-game-form-title" className="vt-label vt-label-red">{title}</span>
        <button ref={closeRef} type="button" onClick={handleCancel} className="vt-label hover:text-[color:var(--vt-ink)] transition-colors">Close</button>
      </div>

      {step === 'pick' && !editingGame ? (
        <SchedulePicker
          schedule={schedule}
          season={season}
          seasonOptions={seasonOptions}
          onSeason={onSeason}
          onPick={pickGame}
          onManual={enterManually}
        />
      ) : (
      <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-3">
        {error && <p role="alert" className="vgf-error">{error}</p>}
        {!editingGame && (
          <button type="button" className="vp-text-btn" onClick={() => setStep('pick')}>← Back to the schedule</button>
        )}
        {fromSchedule && (
          <p className="vgf-picked">
            <strong>{formatLocationLabel(formState.location, 'full')} {formState.opponent}</strong>
            <span>{formatDate(formState.date)} · {resultLabel}{formState.overtime ? ' (OT)' : ''} · from ESPN</span>
          </p>
        )}
        <fieldset disabled={saving || !enabled} className="space-y-3">
        <Field label="Vest">
          {addingOutfit ? (
            <input
              autoFocus={fromSchedule}
              value={formState.outfit}
              onChange={(e) => setFormState((p) => ({ ...p, outfit: e.target.value }))}
              className="text-base"
              placeholder="e.g. Red Vest"
              onKeyDown={(e) => {
                if (e.key === 'Escape' && existingOutfits.length) {
                  e.stopPropagation();
                  setAddingOutfit(false);
                  setFormState((p) => ({ ...p, outfit: '' }));
                }
              }}
            />
          ) : (
            <select
              value={formState.outfit}
              onChange={(e) => {
                if (e.target.value === '__add__') {
                  setAddingOutfit(true);
                  setFormState((p) => ({ ...p, outfit: '' }));
                } else {
                  setFormState((p) => ({ ...p, outfit: e.target.value }));
                }
              }}
              className="text-base cursor-pointer"
            >
              <option value="">{editingGame ? 'None' : 'Which vest?'}</option>
              {existingOutfits.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
              <option value="__add__">+ New vest</option>
            </select>
          )}
        </Field>

        <div className={fromSchedule ? 'vgf-details' : undefined}>
        {fromSchedule && <p className="vt-label">Game details from the schedule. Change anything that looks off.</p>}
        <div className="space-y-3">
        <Field label="Opponent">
          <input
            value={formState.opponent}
            onChange={(e) => setFormState((p) => ({ ...p, opponent: e.target.value }))}
            className="text-base"
            placeholder="e.g. Indiana"
            required
          />
        </Field>

        <div className="vgf-row">
          <Segmented
            label="Location"
            value={formState.location}
            onChange={(location) => setFormState((p) => ({ ...p, location }))}
            options={[{ value: 'vs', label: 'Home' }, { value: '@', label: 'Away' }, { value: 'N', label: 'Neutral' }]}
          />
          {linked ? (
            <div className="vgf-field">
              <span className="vt-label">Result</span>
              <p className="vgf-espn-result">{resultLabel}{formState.overtime ? ' (OT)' : ''} <span>from ESPN</span></p>
            </div>
          ) : (
            <Segmented
              label="Result"
              value={formState.result}
              onChange={(result) => setFormState((p) => ({ ...p, result }))}
              options={[{ value: 'W', label: 'Win' }, { value: 'L', label: 'Loss' }, ...(editingGame ? [{ value: '', label: 'Not played' }] : [])]}
            />
          )}
        </div>

        <div className="vgf-row vgf-row-3">
          <Field label="Date">
            <input
              type="date"
              required={!editingGame}
              max={editingGame ? undefined : today || undefined}
              value={formState.date}
              onChange={(e) => setFormState((p) => ({ ...p, date: e.target.value }))}
              className="text-sm"
            />
          </Field>

          <Field label="AP rank">
            <input
              type="number"
              min="1"
              max="25"
              value={formState.ranking}
              onChange={(e) => setFormState((p) => ({ ...p, ranking: e.target.value }))}
              className="text-sm"
              placeholder="Unranked"
            />
          </Field>

          <label className="vgf-toggle">
            <input
              type="checkbox"
              checked={formState.overtime}
              disabled={!formState.result || linked}
              onChange={(e) => setFormState((p) => ({ ...p, overtime: e.target.checked }))}
              className="accent-[color:var(--vt-red)]"
            />
            <span>Overtime</span>
          </label>
        </div>
        </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2">
          <button type="submit" className="vt-btn-primary text-sm">
            {saving ? 'Saving…' : editingGame ? 'Save changes' : 'Log game'}
          </button>
          {editingGame && canDelete && onDelete && (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="vt-btn-ghost text-xs"
              style={{ color: 'var(--vt-red)', borderColor: 'var(--vt-rule-strong)' }}
            >
              Delete
            </button>
          )}
        </div>
        {confirmDelete && (
          <div role="alertdialog" aria-labelledby="vest-delete-title" className="mt-4 border border-[color:var(--vt-red)] bg-[color:var(--vt-red-soft)] p-4 rounded">
            <p id="vest-delete-title" className="vt-condensed text-lg uppercase">Delete game against {editingGame.opponent}?</p>
            <p className="vt-mono text-xs text-[color:var(--vt-ink-mute)] mt-1">The previous game list is saved in owner tools and can be restored.</p>
            <div className="flex gap-2 mt-4">
              <button type="button" className="vt-btn-primary" onClick={async () => { setSaving(true); setError('');
                      try { await onDelete(editingGame.id); reset(); setOpen(false); }
                      catch (err) { setError(err.message); } finally { setSaving(false); } }}>Delete game</button>
              <button type="button" className="vt-btn-ghost" onClick={() => setConfirmDelete(false)}>Keep game</button>
            </div>
          </div>
        )}
        </fieldset>
      </form>
      )}
      </section>
      </div>
    </div>
  );
}

function SchedulePicker({ schedule = [], season, seasonOptions, onSeason, onPick, onManual }) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? schedule : schedule.slice(0, 8);

  return (
    <div className="p-5 sm:p-6 space-y-5">
      <div className="vgf-pick-head">
        <p className="vgf-pick-lede">Pick the game you worked. ESPN fills in the opponent, date, and final; you add the vest.</p>
        {onSeason && seasonOptions.length > 1 && (
          <label className="vgf-field vgf-season">
            <span className="vt-label">Season</span>
            <select value={season} onChange={(event) => onSeason(Number(event.target.value))} className="text-sm cursor-pointer">
              {seasonOptions.map((year) => <option key={year} value={year}>{seasonTitle(year)}</option>)}
            </select>
          </label>
        )}
      </div>

      {schedule.length > 0 ? (
        <PickList
          title="Played games"
          note="Newest first"
          games={visible}
          onPick={onPick}
          more={schedule.length > 8 ? (
            <button type="button" className="vp-text-btn" onClick={() => setShowAll((value) => !value)}>
              {showAll ? 'Show fewer' : `Show all ${schedule.length}`}
            </button>
          ) : null}
        />
      ) : (
        <p className="vp-note">No unsaved {seasonTitle(season)} finals on ESPN. Every played game is saved, or ESPN could not be reached.</p>
      )}

      <div className="vgf-manual">
        <span>Not on the list?</span>
        <button type="button" className="vt-btn-ghost text-sm" onClick={onManual}>Log it by hand</button>
      </div>
    </div>
  );
}

function PickList({ title, note, games, onPick, more }) {
  return (
    <section aria-label={title}>
      <div className="vgf-pick-title">
        <span className="vt-label vt-label-red">{title}</span>
        {note && <span className="vt-label">{note}</span>}
      </div>
      <ul className="vp-tickets vgf-pick-list">
        {games.map((game) => {
          const done = game.result === 'W' || game.result === 'L';
          const where = formatLocationLabel(game.location, 'full');
          return (
            <li key={game.id || game.espnEventId} className="vp-ticket">
              <button
                type="button"
                className="vp-ticket-hit"
                onClick={() => onPick(game)}
                aria-label={`Add ${where} ${game.opponent}, ${formatDate(game.date)}`}
              >
                <span className={`vp-stub ${done ? (game.result === 'W' ? 'is-w' : 'is-l') : 'is-tbd'}`}>
                  <span className="vp-stub-mark">{done ? game.result : 'TBD'}</span>
                </span>
                <span className="vp-ticket-body">
                  <strong className="vp-opponent">
                    {where} {game.ranking ? <span className="vp-rank">{toSuperscript(game.ranking)}</span> : null}{game.opponent}
                  </strong>
                  <span className="vp-ticket-meta"><span>{formatDate(game.date)}</span>{game.overtime ? <span>OT</span> : null}</span>
                </span>
                <span className="vgf-pick-add" aria-hidden="true">Add</span>
              </button>
            </li>
          );
        })}
      </ul>
      {more && <div className="mt-2">{more}</div>}
    </section>
  );
}

function Segmented({ label, value, onChange, options }) {
  return (
    <div className="vgf-field">
      <span className="vt-label" id={`vgf-${label}`}>{label}</span>
      <div className="vgf-seg" role="group" aria-labelledby={`vgf-${label}`}>
        {options.map((option) => (
          <button key={option.label} type="button" aria-pressed={value === option.value} onClick={() => onChange(option.value)}>
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Field({ label, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="vt-label">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}

export default memo(VestGameForm);
