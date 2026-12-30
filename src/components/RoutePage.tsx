import { useMemo, useState } from 'react';
import { useBackGuard } from '../lib/backGuard';
import { drawRoute, hasBorders, isLinked, type Route } from '../lib/borders';
import { t } from '../lib/language';
import { COLORS } from '../lib/leaflet';
import { cornersOf } from '../lib/mainland';
import { states } from '../lib/quizzes';
import { play } from '../lib/sound';
import type { Country } from '../types/game';
import { NameForm } from './NameForm';
import { Page } from './Page';
import { lightUp, QuizMap } from './QuizMap';
import { QuizResult, useBest } from './QuizResult';

/** How many countries lie between the start and the finish, per route. */
const LENGTHS = [2, 3, 5];
const MAX_POINTS = 10;
const TITLE = t('Which way over land?');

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

/** Why a country is no stop on a route, or null if it is. */
export function notAStop({ code, name }: Country, route: Route, named: string[]): string | null {
  if (code === route.from || code === route.to) return t('{name} is already on the map.', { name });
  if (named.includes(code)) return t('You already named {name}.', { name });
  return hasBorders(code) ? null : t('{name} has no land borders, so it does not count.', { name });
}

/** What to say about a stop. */
export const onRoute = ({ code, name }: Country, route: Route): string =>
  (route.shortest.has(code) ? t('{name} is on a shortest route.', { name }) : t('{name} is not on a shortest route.', { name }));

/** Stops on a shortest route and detours each have a colour. */
export const routeColors = (route: Route, named: string[]): [string[], string][] => [
  [named.filter((c) => !route.shortest.has(c)), COLORS.guess], [named.filter((c) => route.shortest.has(c)), COLORS.caught],
  [[route.from, route.to], COLORS.actual],
];
export const cornersOfRoute = (route: Route, countries: Map<string, Country>) =>
  cornersOf([route.from, ...route.example, route.to].flatMap((c) => countries.get(c) ?? []));

/** Three routes from one country to another, by naming the countries between. */
export function RoutePage({ countries }: { countries: Map<string, Country> }) {
  const [routes, setRoutes] = useState(drawGame);
  const [results, setResults] = useState<Result[]>([]);
  const [named, setNamed] = useState<string[]>([]);
  const [said, setSaid] = useState('');
  const [shown, setShown] = useState(false);
  const { best, record, start, finish } = useBest('route');
  useBackGuard(results.length + named.length > 0 && results.length < routes.length);
  const pool = useMemo(() => states(countries.values()), [countries]);

  const index = results.length - (shown ? 1 : 0);
  const route: Route | undefined = routes[index];
  const last = results[results.length - 1];
  const nameOf = (code: string) => countries.get(code)?.name ?? code;
  const total = results.reduce((sum, r) => sum + pointsFor(r), 0);

  const marks = useMemo(
    () => lightUp(countries, route ? [[shown ? route.example : [], COLORS.line], ...routeColors(route, named)] : []),
    [route, named, shown, countries],
  );
  const view = useMemo(() => (route ? cornersOfRoute(route, countries) : null), [route, countries]);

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
    const refusal = notAStop(guess, route, named);
    if (refusal) return setSaid(refusal);
    const next = [...named, guess.code];
    setNamed(next);
    if (isLinked(route.from, route.to, next)) return settle(next.length, true);
    play('pin');
    setSaid(onRoute(guess, route));
  };

  const next = () => {
    setNamed([]);
    setSaid('');
    setShown(false);
  };

  if (!route) {
    return (
      <QuizResult
        title={t('You have arrived.')} score={total} text={t('of {max} points.', { max: routes.length * MAX_POINTS })} best={t('Your best is {best}.', { best })} record={record}
        onAgain={() => { setRoutes(drawGame()); setResults([]); next(); }}
      >
        {results.map((r) => (
          <li key={r.route.from}>
            <span>{t('{from} to {to}', { from: nameOf(r.route.from), to: nameOf(r.route.to) })}</span>
            <span className="dim">{r.arrived ? r.named === r.route.between ? t('Shortest') : t('{extra} extra', { extra: r.named - r.route.between }) : t('Given up')}</span>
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
        <QuizMap countries={countries} marks={marks} view={view} label={t('Map with {from} and {to} lit up', { from: nameOf(route.from), to: nameOf(route.to) })} />
        <div className="quiz-side">
          <p className="dim">{t('Route {index} of {routes}, {total} points', { index: index + 1, routes: routes.length, total })}</p>
          <h2>{t('{from} to {to}', { from: nameOf(route.from), to: nameOf(route.to) })}</h2>
          {shown ? (
            <div aria-live="polite">
              <p>{!last.arrived ? t('You gave up on this one.') : extra ? t('You are there, with {extra} {extra|country|countries} more than needed.', { extra }) : t('You are there, by the shortest route.')} <b>{t('{points} {points|point|points}.', { points: pointsFor(last) })}</b></p>
              {(!last.arrived || extra > 0) && <p>{t('A shortest route: {value}.', { value: route.example.map(nameOf).join(', ') })}</p>}
              <button key={index} className="btn primary" autoFocus onClick={next}>{results.length === routes.length ? t('See results') : t('Next route')}</button>
            </div>
          ) : (
            <>
              <p>{t('Name the countries between them. The shortest route has {between} {between|country|countries}.', { between: route.between })}</p>
              <NameForm key={`${index}-${named.length}-${said}`} countries={countries} pool={pool} onAnswer={answer} skip={t('Give up')} />
              <p aria-live="polite">{said}</p>
              {named.length > 0 && <p className="dim">{t('Named so far: {value}', { value: named.map(nameOf).join(', ') })}</p>}
            </>
          )}
        </div>
      </div>
      <p className="dim challenge-note">{t('Name them in any order. Each route is worth {maxPoints} points, minus one for every country more than needed. Only land borders count. This game does not count for statistics or badges.', { maxPoints: MAX_POINTS })}</p>
    </Page>
  );
}
