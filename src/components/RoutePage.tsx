import { useMemo, useState } from 'react';
import { drawRoute, hasBorders, isLinked, type Route } from '../lib/borders';
import { COLORS } from '../lib/leaflet';
import { cornersOf } from '../lib/mainland';
import { states } from '../lib/quizzes';
import { play } from '../lib/sound';
import type { Country } from '../types/game';
import { NameForm } from './NameForm';
import { Page } from './Page';
import { QuizMap, type Mark } from './QuizMap';
import { QuizResult, useBest } from './QuizResult';

/** How many countries lie between the start and the finish, per route. */
const LENGTHS = [2, 3, 5];
const MAX_POINTS = 10;
const TITLE = 'Which way over land?';

interface Result { route: Route; named: number; arrived: boolean }

const drawGame = (): Route[] => {
  const used = new Set<string>();
  return LENGTHS.map((between) => {
    const route = drawRoute(between, used);
    used.add(route.from).add(route.to);
    return route;
  });
};
const pointsFor = ({ route, named, arrived }: Result) => (arrived ? Math.max(1, MAX_POINTS - (named - route.between)) : 0);
const several = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;

/** Three routes from one country to another, by naming the countries between. */
export function RoutePage({ countries }: { countries: Map<string, Country> }) {
  const [routes, setRoutes] = useState(drawGame);
  const [results, setResults] = useState<Result[]>([]);
  const [named, setNamed] = useState<string[]>([]);
  const [said, setSaid] = useState('');
  const [shown, setShown] = useState(false);
  const { best, record, start, finish } = useBest('route');
  const pool = useMemo(() => states(countries.values()), [countries]);

  const index = results.length - (shown ? 1 : 0);
  const route: Route | undefined = routes[index];
  const last = results[results.length - 1];
  const nameOf = (code: string) => countries.get(code)?.name ?? code;
  const total = results.reduce((sum, r) => sum + pointsFor(r), 0);

  const marks = useMemo(() => {
    const found = new Map<string, Mark>();
    if (!route) return found;
    const add = (code: string, color: string) => found.set(code, { color, label: countries.get(code)?.name });
    if (shown) route.example.forEach((code) => add(code, COLORS.line));
    named.forEach((code) => add(code, route.shortest.has(code) ? COLORS.caught : COLORS.guess));
    add(route.from, COLORS.actual);
    add(route.to, COLORS.actual);
    return found;
  }, [route, named, shown, countries]);
  const view = useMemo(
    () => (route ? cornersOf([route.from, ...route.example, route.to].flatMap((c) => countries.get(c) ?? [])) : null),
    [route, countries],
  );

  const settle = (count: number, arrived: boolean) => {
    const all = [...results, { route: route!, named: count, arrived }];
    play(arrived ? 'good' : 'miss');
    setResults(all);
    setShown(true);
    if (all.length === routes.length) finish(all.reduce((sum, r) => sum + pointsFor(r), 0));
  };

  const answer = (guess: Country | null) => {
    if (!route) return;
    if (!results.length && !named.length) start();
    if (!guess) return settle(named.length, false);
    const { code, name } = guess;
    if (code === route.from || code === route.to) return setSaid(`${name} is already on the map.`);
    if (named.includes(code)) return setSaid(`You already named ${name}.`);
    if (!hasBorders(code)) return setSaid(`${name} has no land borders, so it does not count.`);
    const next = [...named, code];
    setNamed(next);
    if (isLinked(route.from, route.to, next)) return settle(next.length, true);
    play('pin');
    setSaid(route.shortest.has(code) ? `${name} is on a shortest route.` : `${name} is not on a shortest route.`);
  };

  const next = () => {
    setNamed([]);
    setSaid('');
    setShown(false);
  };

  if (!route) {
    return (
      <QuizResult
        title="You have arrived." score={total} text={`of ${routes.length * MAX_POINTS} points.`} best={`Your best is ${best}.`} record={record}
        onAgain={() => { setRoutes(drawGame()); setResults([]); next(); }}
      >
        {results.map((r) => (
          <li key={r.route.from}>
            <span>{nameOf(r.route.from)} to {nameOf(r.route.to)}</span>
            <span className="dim">{r.arrived ? r.named === r.route.between ? 'Shortest' : `${r.named - r.route.between} extra` : 'Given up'}</span>
            <b>{pointsFor(r)}</b>
          </li>
        ))}
      </QuizResult>
    );
  }

  const extra = shown ? last.named - route.between : 0;
  return (
    <Page title={TITLE}>
      <div className="quiz">
        <QuizMap countries={countries} marks={marks} view={view} label={`Map with ${nameOf(route.from)} and ${nameOf(route.to)} lit up`} />
        <div className="quiz-side">
          <p className="dim">Route {index + 1} of {routes.length}, {total} points</p>
          <h2>{nameOf(route.from)} to {nameOf(route.to)}</h2>
          {shown ? (
            <div aria-live="polite">
              <p>{!last.arrived ? 'You gave up on this one.' : extra ? `You are there, with ${several(extra, 'country', 'countries')} more than needed.` : 'You are there, by the shortest route.'} <b>{several(pointsFor(last), 'point', 'points')}.</b></p>
              {(!last.arrived || extra > 0) && <p>A shortest route: {route.example.map(nameOf).join(', ')}.</p>}
              <button key={index} className="btn primary" autoFocus onClick={next}>{results.length === routes.length ? 'See results' : 'Next route'}</button>
            </div>
          ) : (
            <>
              <p>Name the countries between them. The shortest route has {several(route.between, 'country', 'countries')}.</p>
              <NameForm key={`${index}-${named.length}-${said}`} countries={countries} pool={pool} onAnswer={answer} skip="Give up" />
              <p aria-live="polite">{said}</p>
              {named.length > 0 && <p className="dim">Named so far: {named.map(nameOf).join(', ')}</p>}
            </>
          )}
        </div>
      </div>
      <p className="dim challenge-note">Name them in any order. Each route is worth {MAX_POINTS} points, minus one for every country more than needed. Only land borders count. This game does not count for statistics or badges.</p>
    </Page>
  );
}
