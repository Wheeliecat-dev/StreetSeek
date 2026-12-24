import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { nameReader } from '../lib/outlines';
import type { Country } from '../types/game';

interface Props {
  /** All countries, so that any of them is understood as an answer. */
  countries: Map<string, Country>;
  /** The countries that can come up, for the list of suggestions. */
  pool: Country[];
  /** null means the player skipped. */
  onAnswer: (guess: Country | null) => void;
  /** Hears which country the field names so far. */
  onTyping?: (guess: Country | undefined) => void;
  /** Shown one at a time, when the player asks. */
  hints?: string[];
  disabled?: boolean;
  /** What the button that passes null says. */
  skip?: string;
}

/** Where a player types the name of a country. */
export function NameForm({ countries, pool, onAnswer, onTyping, hints = [], disabled, skip = 'Skip' }: Props) {
  const read = useMemo(() => nameReader(countries.values()), [countries]);
  const names = useMemo(() => pool.map((c) => c.name).sort((a, b) => a.localeCompare(b)), [pool]);
  const [typed, setTyped] = useState('');
  const [hint, setHint] = useState('');
  const [given, setGiven] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!disabled) input.current?.focus({ preventScroll: true });
  }, [disabled]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const guess = read(typed);
    if (guess) onAnswer(guess);
    else setHint(typed.trim() ? 'No country has that name. Check the spelling, or pick one from the list.' : 'Type the name of a country.');
  };

  return (
    <form className="form" onSubmit={submit}>
      <label className="field"><span>Country</span>
        <input
          ref={input} list="quiz-names" value={typed} autoComplete="off" autoCapitalize="words" spellCheck={false} disabled={disabled}
          aria-describedby="quiz-hint" onChange={(e) => { setTyped(e.target.value); setHint(''); onTyping?.(read(e.target.value)); }}
        />
      </label>
      <datalist id="quiz-names">{names.map((n) => <option key={n} value={n} />)}</datalist>
      <p id="quiz-hint" className={hint ? 'form-error' : undefined} role="alert">{hint}</p>
      <div className="row">
        <button className="btn primary" disabled={disabled}>Guess</button>
        <button type="button" className="btn" disabled={disabled} onClick={() => onAnswer(null)}>{skip}</button>
        {hints.length > 0 && (
          <button type="button" className="btn" disabled={disabled || given >= hints.length} onClick={() => setGiven(given + 1)}>
            {given === 0 ? 'Hint' : given < hints.length ? 'Another hint' : 'No more hints'}
          </button>
        )}
      </div>
      <div aria-live="polite">{hints.slice(0, given).map((h) => <p key={h}>{h}</p>)}</div>
    </form>
  );
}
