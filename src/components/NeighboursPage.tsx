import { useEffect, useMemo, useRef, useState } from 'react';
import { useBackGuard } from '../lib/backGuard';
import { meetOverseas, neighboursOf } from '../lib/borders';
import { rich, t } from '../lib/language';
import { COLORS } from '../lib/leaflet';
import { cornersOf } from '../lib/mainland';
import { draw, states } from '../lib/quizzes';
import { play } from '../lib/sound';
import type { Country } from '../types/game';
import { NameForm } from './NameForm';
import { Page } from './Page';
import { lightUp, QuizMap } from './QuizMap';
import { QuizResult, useBest } from './QuizResult';

const ROUNDS = 5;
const MISSED = '#ff9ec4';
const secondsFor = (neighbours: number) => 20 + 8 * neighbours;

interface Result { country: Country; found: number; of: number }

/** Why a country does not count as another neighbour, or null if it does. */
export function notANeighbour({ code, name }: Country, country: Country, found: string[]): string | null {
  if (found.includes(code)) return t('You already named {name}.', { name });
  if (code === country.code) return t('{name} is the country in the middle.', { name });
  if (neighboursOf(country.code).has(code)) return null;
  return meetOverseas(code, country.code)
    ? t('{name} only touches an overseas part, so you do not need it here.', { name })
    : t('{name} does not border {country}.', { name, country: country.name });
}

/** Five countries, each with all its neighbours to name against the clock. */
export function NeighboursPage({ countries }: { countries: Map<string, Country> }) {
  const all = useMemo(() => states(countries.values()), [countries]);
  const pool = useMemo(() => all.filter((c) => neighboursOf(c.code).size >= 2), [all]);
  const [asked, setAsked] = useState(() => draw(pool, ROUNDS));
  const [results, setResults] = useState<Result[]>([]);
  const [found, setFound] = useState<string[]>([]);
  const [said, setSaid] = useState('');
  /** The first clock waits for the player. */
  const [phase, setPhase] = useState<'ready' | 'playing' | 'shown'>('ready');
  const [left, setLeft] = useState(0);
  const { best, record, start, finish } = useBest('neighbours');
  useBackGuard((results.length > 0 || phase !== 'ready') && results.length < asked.length);

  const index = results.length - (phase === 'shown' ? 1 : 0);
  const country: Country | undefined = asked[index];
  const neighbours = useMemo(() => [...(country ? neighboursOf(country.code) : [])], [country]);
  const nameOf = (code: string) => countries.get(code)?.name ?? code;
  const named = results.reduce((sum, r) => sum + r.found, 0);
  const total = results.reduce((sum, r) => sum + r.of, 0);

  const marks = useMemo(() => lightUp(countries, [
    [phase === 'shown' ? neighbours : [], MISSED], [found, COLORS.caught], [country ? [country.code] : [], COLORS.actual],
  ]), [country, neighbours, found, phase, countries]);
  const view = useMemo(() => (country ? cornersOf([country]) : null), [country]);

  const settle = (count: number) => {
    const done = [...results, { country: country!, found: count, of: neighbours.length }];
    play(count === neighbours.length ? 'good' : 'miss');
    setResults(done);
    setPhase('shown');
    if (done.length === asked.length) {
      finish(Math.round((100 * done.reduce((n, r) => n + r.found, 0)) / done.reduce((n, r) => n + r.of, 0)));
    }
  };
  const timeUp = useRef(() => {});
  useEffect(() => { timeUp.current = () => settle(found.length); });

  useEffect(() => {
    if (phase !== 'playing') return;
    const end = Date.now() + secondsFor(neighbours.length) * 1000;
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(seconds);
      if (seconds) return;
      clearInterval(timer);
      timeUp.current();
    };
    const timer = setInterval(tick, 250);
    tick();
    return () => clearInterval(timer);
  }, [phase, neighbours]);

  const answer = (guess: Country | null) => {
    if (!country) return;
    if (!guess) return settle(found.length);
    const refusal = notANeighbour(guess, country, found);
    if (refusal) return setSaid(refusal);
    const next = [...found, guess.code];
    setFound(next);
    if (next.length === neighbours.length) return settle(next.length);
    play('pin');
    setSaid(t('Yes, {guess}.', { guess: guess.name }));
  };

  const next = (to: 'playing' | 'ready') => {
    setFound([]);
    setSaid('');
    setPhase(to);
  };

  if (!country) {
    return (
      <QuizResult
        title={t('Good fences.')} score={named} text={t('of {total} neighbours named, which is {value}%.', { total, value: Math.round((100 * named) / total) })} best={t('Your best is {best}%.', { best })} record={record}
        onAgain={() => { setAsked(draw(pool, ROUNDS)); setResults([]); next('ready'); }}
      >
        {results.map((r) => <li key={r.country.code}><span>{r.country.name}</span><b>{t('{found} of {of}', { found: r.found, of: r.of })}</b></li>)}
      </QuizResult>
    );
  }

  const missed = neighbours.filter((code) => !found.includes(code));
  return (
    <Page title={t('Who are the neighbours?')}>
      <div className="quiz">
        <QuizMap countries={countries} marks={marks} view={view} label={t('Map with {country} lit up', { country: country.name })} />
        <div className="quiz-side">
          <p className="dim">{t('Country {index} of {asked}', { index: index + 1, asked: asked.length })}{total > 0 && t(', {named} of {total} named', { named, total })}</p>
          <h2>{country.name}</h2>
          {phase === 'ready' && (
            <>
              <p>{t('It has {neighbours} neighbours on land. You get {neighbours2} seconds to name them all.', { neighbours: neighbours.length, neighbours2: secondsFor(neighbours.length) })}</p>
              <button className="btn primary" onClick={() => { start(); setPhase('playing'); }}>{t('Start the clock')}</button>
            </>
          )}
          {phase === 'playing' && (
            <>
              <p className={left <= 10 ? 'quiz-clock urgent' : 'quiz-clock'}>{rich('<0>{left}</0> seconds, {found} of {neighbours} found', { left, found: found.length, neighbours: neighbours.length }, <b role="timer" />)}</p>
              <NameForm key={`${index}-${found.length}-${said}`} countries={countries} pool={all} onAnswer={answer} skip={t('Give up')} />
              <p aria-live="polite">{said}</p>
              {found.length > 0 && <p className="dim">{found.map(nameOf).join(', ')}</p>}
            </>
          )}
          {phase === 'shown' && (
            <div aria-live="polite">
              <p>{missed.length ? t('You found {found} of {neighbours}. Missing: {value}.', { found: found.length, neighbours: neighbours.length, value: missed.map(nameOf).join(', ') }) : t('All {neighbours} found.', { neighbours: neighbours.length })}</p>
              <button key={index} className="btn primary" autoFocus onClick={() => next(results.length === asked.length ? 'ready' : 'playing')}>{results.length === asked.length ? t('See results') : t('Next country')}</button>
            </div>
          )}
        </div>
      </div>
      <p className="dim challenge-note">{t('Only land borders count, without those of overseas parts. This game does not count for statistics or badges.')}</p>
    </Page>
  );
}
