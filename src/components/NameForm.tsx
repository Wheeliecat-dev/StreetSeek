import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { nameReader } from '../lib/countryNames';
import { LANGUAGE, t } from '../lib/language';
import type { Country } from '../types/game';

interface Props {
  /** All countries, so that any of them is understood as an answer. */
  countries: Map<string, Country>;
  /** The countries that can come up, which a misspelled name is compared with. */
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
export function NameForm({ countries, pool, onAnswer, onTyping, hints = [], disabled, skip = t('Skip') }: Props) {
  const read = useMemo(() => nameReader(countries.values(), pool, [LANGUAGE, ...navigator.languages]), [countries, pool]);
  const [typed, setTyped] = useState('');
  const [hint, setHint] = useState('');
  /** Countries the typed name fits equally well. */
  const [options, setOptions] = useState<Country[]>([]);
  const [given, setGiven] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!disabled) input.current?.focus({ preventScroll: true });
  }, [disabled]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const found = read(typed);
    if (found.length === 1) return onAnswer(found[0]);
    const few = found.length > 1 && found.length <= 5;
    setOptions(few ? found : []);
    setHint(few ? t('Which one do you mean?') : found.length ? t('More countries fit that. Type a bit more.')
      : typed.trim() ? t('No country has that name. Check the spelling.') : t('Type the name of a country.'));
  };

  return (
    <form className="form" onSubmit={submit}>
      <label className="field"><span>{t('Country')}</span>
        <input
          ref={input} value={typed} autoComplete="off" autoCapitalize="words" spellCheck={false} disabled={disabled}
          aria-describedby="quiz-hint" onChange={(e) => { setTyped(e.target.value); setHint(''); setOptions([]); if (onTyping) { const found = read(e.target.value); onTyping(found.length === 1 ? found[0] : undefined); } }}
        />
      </label>
      <p id="quiz-hint" className={hint ? 'form-error' : undefined} role="alert">{hint}</p>
      {options.length > 0 && (
        <div className="row name-options">
          {options.map((c) => <button type="button" key={c.code} className="btn" disabled={disabled} onClick={() => onAnswer(c)}>{c.name}</button>)}
        </div>
      )}
      <div className="row">
        <button className="btn primary" disabled={disabled}>{t('Guess')}</button>
        <button type="button" className="btn" disabled={disabled} onClick={() => onAnswer(null)}>{skip}</button>
        {hints.length > 0 && (
          <button type="button" className="btn" disabled={disabled || given >= hints.length} onClick={() => setGiven(given + 1)}>
            {given === 0 ? t('Hint') : given < hints.length ? t('Another hint') : t('No more hints')}
          </button>
        )}
      </div>
      <div aria-live="polite">{hints.slice(0, given).map((h) => <p key={h}>{h}</p>)}</div>
    </form>
  );
}
