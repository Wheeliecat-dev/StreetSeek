import { useEffect, useMemo, useRef, useState } from 'react';
import { meetOverseas, neighboursOf } from '../lib/borders';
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
  if (found.includes(code)) return `You already named ${name}.`;
  if (code === country.code) return `${name} is the country in the middle.`;
  if (neighboursOf(country.code).has(code)) return null;
  return meetOverseas(code, country.code)
    ? `${name} only touches an overseas part, so you do not need it here.`
    : `${name} does not border ${country.name}.`;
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
    setSaid(`Yes, ${guess.name}.`);
  };

  const next = (to: 'playing' | 'ready') => {
    setFound([]);
    setSaid('');
    setPhase(to);
  };

  if (!country) {
    return (
      <QuizResult
        title="Good fences." score={named} text={`of ${total} neighbours named, which is ${Math.round((100 * named) / total)}%.`} best={`Your best is ${best}%.`} record={record}
        onAgain={() => { setAsked(draw(pool, ROUNDS)); setResults([]); next('ready'); }}
      >
        {results.map((r) => <li key={r.country.code}><span>{r.country.name}</span><b>{r.found} of {r.of}</b></li>)}
      </QuizResult>
    );
  }

  const missed = neighbours.filter((code) => !found.includes(code));
  return (
    <Page title="Who are the neighbours?">
      <div className="quiz">
        <QuizMap countries={countries} marks={marks} view={view} label={`Map with ${country.name} lit up`} />
        <div className="quiz-side">
          <p className="dim">Country {index + 1} of {asked.length}{total > 0 && `, ${named} of ${total} named`}</p>
          <h2>{country.name}</h2>
          {phase === 'ready' && (
            <>
              <p>It has {neighbours.length} neighbours on land. You get {secondsFor(neighbours.length)} seconds to name them all.</p>
              <button className="btn primary" onClick={() => { start(); setPhase('playing'); }}>Start the clock</button>
            </>
          )}
          {phase === 'playing' && (
            <>
              <p className={left <= 10 ? 'quiz-clock urgent' : 'quiz-clock'}><b role="timer">{left}</b> seconds, {found.length} of {neighbours.length} found</p>
              <NameForm key={`${index}-${found.length}-${said}`} countries={countries} pool={all} onAnswer={answer} skip="Give up" />
              <p aria-live="polite">{said}</p>
              {found.length > 0 && <p className="dim">{found.map(nameOf).join(', ')}</p>}
            </>
          )}
          {phase === 'shown' && (
            <div aria-live="polite">
              <p>{missed.length ? `You found ${found.length} of ${neighbours.length}. Missing: ${missed.map(nameOf).join(', ')}.` : `All ${neighbours.length} found.`}</p>
              <button key={index} className="btn primary" autoFocus onClick={() => next(results.length === asked.length ? 'ready' : 'playing')}>{results.length === asked.length ? 'See results' : 'Next country'}</button>
            </div>
          )}
        </div>
      </div>
      <p className="dim challenge-note">Only land borders count, without those of overseas parts. This game does not count for statistics or badges.</p>
    </Page>
  );
}
