import { useRef, useState } from 'react';
import type { Achievement } from '../lib/achievements';
import { t } from '../lib/language';
import { SHOWCASE_LIMIT } from '../lib/player';
import { BadgeArt } from './Badge';

interface Props {
  /** The badges on show, in order. */
  chosen: Achievement[];
  earned: Achievement[];
  tiers: Map<string, number>;
  named: (a: Achievement) => string;
  /** Only on your own profile. Without it the shelf is just for looking. */
  onSave?: (ids: string[]) => Promise<void>;
}

/** The badges a player shows off. On your own profile each spot can be changed. */
export function BadgeShelf({ chosen, earned, tiers, named, onSave }: Props) {
  const [open, setOpen] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const spots = useRef<(HTMLButtonElement | null)[]>([]);
  const art = (a: Achievement) => <BadgeArt achievement={a} tier={tiers.get(a.id) ?? 1} />;

  if (!onSave) {
    if (!chosen.length) return null;
    return <ul className="badge-shelf" aria-label={t('Favourite badges')}>{chosen.map((a) => <li key={a.id}><div className="shelf-spot">{art(a)}<span>{named(a)}</span></div></li>)}</ul>;
  }

  const ids = chosen.map((a) => a.id);
  const close = (spot: number) => {
    setOpen(null);
    spots.current[spot]?.focus();
  };
  /** Badges close up, so an empty spot is always filled from the left. */
  const change = async (spot: number, id: string | null) => {
    const next = [...ids];
    const elsewhere = id ? next.indexOf(id) : -1;
    if (id === null) next.splice(spot, 1);
    else if (elsewhere >= 0 && spot < next.length) [next[spot], next[elsewhere]] = [next[elsewhere], next[spot]];
    else if (elsewhere < 0) next[Math.min(spot, next.length)] = id;
    setBusy(true);
    setProblem('');
    try {
      await onSave(next);
      close(spot);
    } catch {
      setProblem(t('Your choice could not be saved. Try again in a moment.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="shelf-editor" onKeyDown={(e) => { if (e.key === 'Escape' && open !== null) close(open); }}>
      <h2>{t('Your favourite badges')}</h2>
      <p className="dim">{earned.length ? t('Choose up to {showcaseLimit} to show off. Everyone who visits your profile sees them.', { showcaseLimit: SHOWCASE_LIMIT }) : t('Earn a badge first, then show it off here.')}</p>
      <ul className="badge-shelf">
        {Array.from({ length: SHOWCASE_LIMIT }, (_, i) => {
          const a = chosen[i];
          return (
            <li key={i}>
              <button
                ref={(el) => { spots.current[i] = el; }} className={`shelf-spot${a ? '' : ' empty'}`} disabled={!earned.length}
                aria-expanded={open === i} aria-label={a ? t('Change {a}', { a: named(a) }) : t('Choose a badge')} onClick={() => setOpen(open === i ? null : i)}
              >
                {a ? art(a) : <i aria-hidden="true">+</i>}
                <span>{a ? named(a) : t('Choose a badge')}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {open !== null && (
        <div className="shelf-tray card" role="group" aria-label={t('Your earned badges')}>
          <ul>
            {earned.map((a) => (
              <li key={a.id}>
                <button disabled={busy} aria-pressed={ids.includes(a.id)} onClick={() => (chosen[open]?.id === a.id ? close(open) : void change(open, a.id))}>
                  {art(a)}<span>{named(a)}</span>
                </button>
              </li>
            ))}
          </ul>
          {problem && <p className="form-error" role="alert">{problem}</p>}
          <div className="row">
            {chosen[open] && <button className="btn" disabled={busy} onClick={() => void change(open, null)}>{t('Take {value} off', { value: t(chosen[open].name) })}</button>}
            <button className="btn quiet" onClick={() => close(open)}>{t('Cancel')}</button>
          </div>
        </div>
      )}
    </section>
  );
}
