import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { LANDMARKS, type Landmark } from '../landmarks/models.mjs';
import { createViewer, type Viewer } from '../landmarks/viewer.mjs';
import { useBackGuard } from '../lib/backGuard';
import { nameReader } from '../lib/countryNames';
import { answersOf, landmarkScore, readAnswers, worthOf, type Answer } from '../lib/landmarks';
import { LANGUAGE, listed, rich, t } from '../lib/language';
import { COLORS } from '../lib/leaflet';
import { cornersOf } from '../lib/mainland';
import { draw } from '../lib/quizzes';
import { MAX_ROUND_SCORE } from '../lib/scoring';
import { play } from '../lib/sound';
import type { Country } from '../types/game';
import { Page } from './Page';
import { QuizMap } from './QuizMap';
import { QuizMark } from './QuizMark';
import { QuizResult, useBest } from './QuizResult';

const ROUNDS = 5;
const number = (n: number) => n.toLocaleString(LANGUAGE);

interface Result { landmark: Landmark; found: Answer[] }

function Model({ landmark }: { landmark: Landmark }) {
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

/** Five wireframe models. One field takes the name, the city and the country, one by one or all at once. */
export function LandmarksPage({ countries }: { countries: Map<string, Country> }) {
  const [asked, setAsked] = useState(() => draw(LANDMARKS, ROUNDS));
  const [results, setResults] = useState<Result[]>([]);
  const [found, setFound] = useState<Answer[]>([]);
  const [shown, setShown] = useState(false);
  const [typed, setTyped] = useState('');
  const [note, setNote] = useState<{ text: string; good?: boolean } | null>(null);
  /** Countries that a misspelled name fits equally well. */
  const [options, setOptions] = useState<Country[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const { best, record, start, finish } = useBest('landmarks');
  useBackGuard(results.length + found.length > 0 && results.length < asked.length);
  const read = useMemo(() => nameReader(countries.values(), countries.values(), [LANGUAGE, ...navigator.languages]), [countries]);

  const index = results.length - (shown ? 1 : 0);
  const landmark: Landmark | undefined = asked[index];
  const country = landmark && countries.get(landmark.codes[0]);
  const done = results.reduce((sum, r) => sum + landmarkScore(r.landmark, r.found), 0);
  const total = done + (landmark && !shown ? landmarkScore(landmark, found) : 0);
  const marks = useMemo(() => new Map(country ? [[country.code, { color: COLORS.caught, label: country.name }]] : []), [country]);
  const view = useMemo(() => (country ? cornersOf([country]) : null), [country]);

  // On a phone the keyboard would cover the model right away.
  useEffect(() => {
    if (!shown && matchMedia('(pointer: fine)').matches) input.current?.focus({ preventScroll: true });
  }, [index, shown]);

  const clear = () => { setTyped(''); setNote(null); setOptions([]); };
  const end = (all: Answer[]) => {
    if (!landmark) return;
    if (!results.length) start();
    setResults([...results, { landmark, found: all }]);
    setShown(true);
    clear();
    if (results.length + 1 === asked.length) finish(done + landmarkScore(landmark, all));
  };
  const guess = (text: string) => {
    if (!landmark) return;
    setOptions([]);
    if (!text.trim()) return setNote({ text: t('Type a landmark, a city or a country.') });
    const right = readAnswers(text, landmark, read);
    const fresh = right.filter((a) => !found.includes(a));
    if (fresh.length) {
      const all = [...found, ...fresh];
      play('good');
      setFound(all);
      if (all.length === answersOf(landmark).length) return end(all);
      clear();
      setNote({ good: true, text: t('Right! What else do you know?') });
    } else if (right.length) {
      setTyped('');
      setNote({ text: t('You already have that one.') });
    } else {
      const few = read(text);
      if (few.length > 1 && few.length <= 5) {
        setOptions(few);
        setNote({ text: t('Which one do you mean?') });
      } else {
        play('miss');
        setNote({ text: t('“{guess}” is not right. Try again.', { guess: text.trim() }) });
      }
    }
    input.current?.focus({ preventScroll: true });
  };
  const submit = (e: FormEvent) => { e.preventDefault(); guess(typed); };
  const next = () => { setShown(false); setFound([]); clear(); };

  const labels: Record<Answer, string> = { name: t('Landmark'), city: t('City'), country: t('Country') };

  if (!landmark) {
    return (
      <QuizResult
        title={t('That was the last landmark.')} score={number(done)} text={t('of {max} points.', { max: asked.length * MAX_ROUND_SCORE })} best={t('Your best is {best}.', { best: number(best) })} record={record}
        onAgain={() => { setAsked(draw(LANDMARKS, ROUNDS)); setResults([]); next(); }}
      >
        {results.map((r) => (
          <li key={r.landmark.id}>
            <span>{t(r.landmark.name)}</span>
            <span className="dim">{r.found.length ? listed(answersOf(r.landmark).filter((a) => r.found.includes(a)).map((a) => labels[a])) : t('Nothing found')}</span>
            <b>{number(landmarkScore(r.landmark, r.found))}</b>
          </li>
        ))}
      </QuizResult>
    );
  }

  const words: Record<Answer, string> = {
    name: t(landmark.name), city: landmark.city ? t(landmark.city) : '',
    country: landmark.codes.map((c) => countries.get(c)?.name).filter(Boolean).join(' / '),
  };
  return (
    <Page title={t('Which landmark is this?')}>
      <div className="quiz landmark-quiz">
        <Model landmark={landmark} />
        <div className="quiz-side">
          <p className="quiz-count">{t('Landmark {index} of {asked}, {total} {total|point|points}', { index: index + 1, asked: asked.length, total })}</p>
          <ul className="landmark-answers" aria-label={t('What to find')}>
            {answersOf(landmark).map((a) => {
              const right = found.includes(a);
              return (
                <li key={a} className={right ? 'right' : undefined}>
                  {right || shown ? <QuizMark right={right} /> : <i aria-hidden="true" />}
                  <span><small>{labels[a]}</small>{right || shown ? words[a] : '?'}</span>
                  <b>{shown && !right ? 0 : `${right ? '+' : ''}${number(worthOf(landmark, a))}`}</b>
                </li>
              );
            })}
          </ul>
          {shown ? (
            <>
              <QuizMap countries={countries} marks={marks} view={view} answer={landmark.at} label={t('Map with {landmark}', { landmark: t(landmark.name) })} />
              <button key={index} className="btn primary" autoFocus onClick={next}>{results.length === asked.length ? t('See results') : t('Next landmark')}</button>
            </>
          ) : (
            <form className="form" onSubmit={submit}>
              <label className="field"><span>{t('Name, city or country')}</span>
                <input
                  ref={input} value={typed} autoComplete="off" autoCapitalize="words" spellCheck={false} aria-describedby="landmark-note"
                  onChange={(e) => { setTyped(e.target.value); setNote(null); setOptions([]); }}
                />
              </label>
              <p id="landmark-note" className={note ? (note.good ? 'form-note' : 'form-error') : 'dim'} role="status">{note?.text ?? t('One at a time or all at once.')}</p>
              {options.length > 0 && (
                <div className="row name-options">
                  {options.map((c) => <button type="button" key={c.code} className="btn" onClick={() => guess(c.name)}>{c.name}</button>)}
                </div>
              )}
              <div className="row">
                <button className="btn primary">{t('Guess')}</button>
                <button type="button" className="btn" onClick={() => end(found)}>{found.length ? t('Show the rest') : t('Give up')}</button>
              </div>
            </form>
          )}
        </div>
      </div>
      <p className="dim challenge-note">{rich('{note} This quiz does not count for statistics or badges.', { note: t('Drag the model to turn it, and scroll or pinch to zoom. Small typos and other names are fine.') })}</p>
    </Page>
  );
}
