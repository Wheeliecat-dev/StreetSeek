import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { LANDMARKS, type Landmark } from '../landmarks/models.mjs';
import { createViewer, type Viewer } from '../landmarks/viewer.mjs';
import { nameReader } from '../lib/countryNames';
import { ANSWER_NAMES, answersOf, MISTAKES, readAnswers, worthOf, type Answer } from '../lib/landmarks';
import { LANGUAGE, t } from '../lib/language';
import { play } from '../lib/sound';
import type { Country } from '../types/game';
import { QuizMark } from './QuizMark';

/** For a duel, where the server only gives the id. */
export const landmarkOf = (id: string): Landmark | undefined => LANDMARKS.find((l) => l.id === id);

/** A wireframe that turns. */
export function LandmarkModel({ landmark }: { landmark: Landmark }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const viewer = useRef<Viewer>(null);
  const [failed, setFailed] = useState(false);
  /** Goes up when a phone took the drawing away and gives it back. */
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const stop = new AbortController();
    element.addEventListener('webglcontextlost', (e) => e.preventDefault(), { signal: stop.signal });
    element.addEventListener('webglcontextrestored', () => setAttempt((n) => n + 1), { signal: stop.signal });
    try {
      viewer.current = createViewer(element);
    } catch {
      setFailed(true);
    }
    return () => {
      stop.abort();
      viewer.current?.destroy();
      viewer.current = null;
    };
  }, [attempt]);
  useEffect(() => viewer.current?.show(landmark.build(), landmark.yaw), [landmark, attempt]);

  if (failed) return <div className="landmark-model"><p role="alert">{t('Your browser cannot show 3D models. Try another one, or a newer version.')}</p></div>;
  return (
    <div className="landmark-model">
      <canvas ref={canvas} tabIndex={0} role="img" aria-label={t('Wireframe model of a landmark. Drag it or use the arrow keys to turn it.')} />
    </div>
  );
}

/** What there is to find, and what of it is found. The rest shows once the round is over. */
export function LandmarkAnswers({ landmark, found, shown, countries, points = true }: {
  landmark: Landmark; found: Answer[]; shown: boolean; countries: Map<string, Country>;
  /** False where time took part of the points, as after a duel round. */
  points?: boolean;
}) {
  const words: Record<Answer, string> = {
    name: t(landmark.name), city: landmark.city ? t(landmark.city) : '',
    country: landmark.codes.map((c) => countries.get(c)?.name).filter(Boolean).join(' / '),
  };
  return (
    <ul className="landmark-answers" aria-label={t('What to find')}>
      {answersOf(landmark).map((a) => {
        const right = found.includes(a);
        return (
          <li key={a} className={right ? 'right' : undefined}>
            {right || shown ? <QuizMark right={right} /> : <i aria-hidden="true" />}
            <span><small>{ANSWER_NAMES[a]}</small>{right || shown ? words[a] : '?'}</span>
            {points && <b>{shown && !right ? 0 : `${right ? '+' : ''}${worthOf(landmark, a).toLocaleString(LANGUAGE)}`}</b>}
          </li>
        );
      })}
    </ul>
  );
}

interface FormProps {
  landmark: Landmark;
  countries: Map<string, Country>;
  found: Answer[];
  disabled?: boolean;
  onFound: (all: Answer[]) => void;
  /** Everything is found, the player stops, or the mistakes are used up. */
  onEnd: (all: Answer[], lost: boolean) => void;
}

/**
 * One field for the name, the city and the country, one by one or all at once.
 * Give it a key per landmark, so that tips and mistakes start again.
 */
export function LandmarkForm({ landmark, countries, found, disabled, onFound, onEnd }: FormProps) {
  const [typed, setTyped] = useState('');
  const [note, setNote] = useState<{ text: string; good?: boolean } | null>(null);
  /** Countries that a misspelled name fits equally well. */
  const [options, setOptions] = useState<Country[]>([]);
  /** Wrong answers so far, in small letters. The same one twice is one mistake. */
  const [wrong, setWrong] = useState<string[]>([]);
  const [given, setGiven] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const read = useMemo(() => nameReader(countries.values(), countries.values(), [LANGUAGE, ...navigator.languages]), [countries]);

  // On a phone the keyboard would cover the model right away.
  useEffect(() => {
    if (!disabled && matchMedia('(pointer: fine)').matches) input.current?.focus({ preventScroll: true });
  }, [disabled]);

  const guess = (text: string) => {
    if (disabled) return;
    setOptions([]);
    input.current?.focus({ preventScroll: true });
    const said = text.trim();
    if (!said) return setNote({ text: t('Type a landmark, a city or a country.') });
    const right = readAnswers(said, landmark, read);
    const fresh = right.filter((a) => !found.includes(a));
    if (fresh.length) {
      const all = [...found, ...fresh];
      play('good');
      onFound(all);
      if (all.length === answersOf(landmark).length) return onEnd(all, false);
      setTyped('');
      return setNote({ good: true, text: t('Right! What else do you know?') });
    }
    if (right.length) {
      setTyped('');
      return setNote({ text: t('You already have that one.') });
    }
    const few = read(said);
    if (few.length > 1 && few.length <= 5) {
      setOptions(few);
      return setNote({ text: t('Which one do you mean?') });
    }
    if (wrong.includes(said.toLowerCase())) return setNote({ text: t('You already tried {country}.', { country: said }) });
    play('miss');
    if (wrong.length + 1 >= MISTAKES) return onEnd(found, true);
    setWrong([...wrong, said.toLowerCase()]);
    setNote({ text: t('“{guess}” is not right. Try again.', { guess: said }) });
  };
  const submit = (e: FormEvent) => { e.preventDefault(); guess(typed); };

  const left = MISTAKES - wrong.length;
  const tips = landmark.tips;
  return (
    <form className="form landmark-form" onSubmit={submit}>
      <label className="field"><span>{t('Name, city or country')}</span>
        <input
          ref={input} value={typed} disabled={disabled} autoComplete="off" autoCapitalize="words" spellCheck={false} aria-describedby="landmark-note"
          onChange={(e) => { setTyped(e.target.value); setNote(null); setOptions([]); }}
        />
      </label>
      <p id="landmark-note" className={note ? (note.good ? 'form-note' : 'form-error') : 'dim'} role="status">{note?.text ?? t('One at a time or all at once.')}</p>
      {options.length > 0 && (
        <div className="row name-options">
          {options.map((c) => <button type="button" key={c.code} className="btn" onClick={() => guess(c.name)}>{c.name}</button>)}
        </div>
      )}
      <p className="landmark-lives" role="status">
        <span aria-hidden="true">{Array.from({ length: MISTAKES }, (_, i) => <i key={i} className={i < left ? undefined : 'lost'} />)}</span>
        {left === 1 ? t('The next mistake ends the round.') : t('{left} mistakes left', { left })}
      </p>
      <div className="row">
        <button className="btn primary" disabled={disabled}>{t('Guess')}</button>
        <button type="button" className="btn" disabled={disabled || given >= tips.length} onClick={() => setGiven(given + 1)}>
          {given === 0 ? t('Hint') : given < tips.length ? t('Another hint') : t('No more hints')}
        </button>
        <button type="button" className="btn" disabled={disabled} onClick={() => onEnd(found, false)}>{found.length ? t('Show the rest') : t('Give up')}</button>
      </div>
      <div className="landmark-tips" aria-live="polite">{tips.slice(0, given).map((tip) => <p key={tip}>{t(tip)}</p>)}</div>
    </form>
  );
}
