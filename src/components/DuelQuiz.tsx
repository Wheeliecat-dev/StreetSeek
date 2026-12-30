import { lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react';
import { isLinked, neighboursOf, routeBetween } from '../lib/borders';
import { capitalsOf } from '../lib/capitals';
import { cluesAbout } from '../lib/clues';
import { bestRival, type DuelRound, type Quiz, type Result } from '../lib/duel';
import { formatDistance, placeName } from '../lib/format';
import { ANSWER_NAMES } from '../lib/landmarks';
import { LANGUAGE, listed, t } from '../lib/language';
import { COLORS } from '../lib/leaflet';
import { cornersOf } from '../lib/mainland';
import { states } from '../lib/quizzes';
import { play } from '../lib/sound';
import type { Country, LatLng, Settings } from '../types/game';
import { Flag } from './FlagPage';
import { NameForm } from './NameForm';
import { notANeighbour } from './NeighboursPage';
import { Outline } from './OutlinePage';
import { lightUp, QuizMap } from './QuizMap';
import { cornersOfRoute, notAStop, onRoute, routeColors } from './RoutePage';
import { HeatMap, Tries, TryHint, tryOf, type Try } from './WarmerPage';
import { Clues } from './WhoPage';

/** Loaded apart: other duels do not need the models. */
const LandmarkQuestion = lazy(() => import('./LandmarkDuel').then((m) => ({ default: m.LandmarkQuestion })));
const LandmarkAnswer = lazy(() => import('./LandmarkDuel').then((m) => ({ default: m.LandmarkAnswer })));
const LandmarkGallery = lazy(() => import('./LandmarkDuel').then((m) => ({ default: m.LandmarkGallery })));

export interface QuestionProps {
  quiz: Quiz;
  round: DuelRound;
  countries: Map<string, Country>;
  units: Settings['units'];
  /** How long a round takes. */
  seconds: number;
  /** Seconds to go, or null before the start. */
  left: number | null;
  /** Whether an answer still counts. */
  open: boolean;
  /** Sends the one answer of this round, as a call to the server. */
  onAnswer: (call: string, args: Record<string, unknown>) => void;
  onReady: () => void;
  onUnavailable: () => void;
}

/** A mini-game round that is being played. */
export function DuelQuestion(props: QuestionProps) {
  const { quiz, onReady } = props;
  // Only flags and landmarks have something to load.
  useEffect(() => {
    if (quiz.id !== 'flags' && quiz.id !== 'landmarks') onReady();
    // Once per question. The callbacks are new on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  switch (quiz.id) {
    case 'capitals': return <CapitalQuestion {...props} />;
    case 'warmer': return <HiddenQuestion {...props} />;
    case 'neighbours': return <NeighbourQuestion {...props} />;
    case 'route': return <RouteQuestion {...props} />;
    case 'landmarks': return <Suspense><LandmarkQuestion {...props} /></Suspense>;
    default: return <NameQuestion {...props} />;
  }
}

/** What to look at on one side, what to do on the other. */
export function Sides({ look, title, children }: { look: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="duel-quiz">
      <div className="quiz">
        {look}
        <div className="quiz-side"><h2>{title}</h2>{children}</div>
      </div>
    </div>
  );
}

/** Hands in what is there when time is up. */
export function useTimeUp(left: number | null, send: () => void) {
  useEffect(() => {
    if (left === 0) send();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);
}

/** One name for an outline, a flag or a few clues. */
function NameQuestion({ quiz, round, countries, seconds, left, open, onAnswer, onReady, onUnavailable }: QuestionProps) {
  const country = countries.get(round.locationId)!;
  const pool = useMemo(() => quiz.pool(countries), [quiz.id, countries]); // eslint-disable-line react-hooks/exhaustive-deps
  const clues = useMemo(() => (quiz.id === 'whoami' ? cluesAbout(country) : []), [quiz.id, country]);
  const [typed, setTyped] = useState<Country>();
  const name = (guess: Country | null) => onAnswer('duel_name', { p_country: guess?.code ?? null });
  // A name that was never sent still counts.
  useTimeUp(left, () => typed && name(typed));

  const every = seconds / Math.max(1, clues.length);
  const given = Math.min(clues.length, 1 + Math.floor((seconds - (left ?? seconds)) / every));
  const look = quiz.id === 'whoami' ? <Clues clues={clues.slice(0, given)} />
    : quiz.id === 'flags' ? <Flag country={country} shown={false} onLoad={onReady} onError={onUnavailable} />
    : <Outline country={country} shown={false} />;
  return (
    <Sides look={look} title={quiz.title}>
      {quiz.id === 'whoami' && (
        <p>{given < clues.length
          ? t('Next clue in {given} {given|second|seconds}. You have one answer.', { given: Math.ceil(given * every - (seconds - (left ?? seconds))) })
          : t('That was the last clue. You have one answer.')}</p>
      )}
      <NameForm countries={countries} pool={pool} disabled={!open} onAnswer={name} onTyping={setTyped} />
    </Sides>
  );
}

function CapitalQuestion({ round, countries, left, open, onAnswer }: QuestionProps) {
  const [capital] = useMemo(() => capitalsOf(countries).filter((c) => c.country.code === round.locationId), [countries, round.locationId]);
  const [pin, setPin] = useState<LatLng | null>(null);
  const lock = () => { if (pin) onAnswer('duel_guess', { p_latitude: pin.lat, p_longitude: pin.lng }); };
  // A pin that was never locked in still counts.
  useTimeUp(left, lock);

  const place = (at: LatLng) => {
    play('pin');
    setPin(at);
  };
  return (
    <Sides
      title={t(capital.city)}
      look={<QuizMap countries={countries} pin={pin} onPin={open ? place : undefined} label={t('Map of the world without names. Click to place your pin.')} />}
    >
      <p>{pin ? t('You can still move your pin.') : t('Click the map to place your pin. Zoom in to be more exact.')}</p>
      <button className="btn primary" data-sound="lock" disabled={!pin || !open} onClick={lock}>{pin ? t('Lock in guess') : t('Mark the map')}</button>
    </Sides>
  );
}

/** The quizzes where a player goes on naming countries. `skip` hands in what there is. */
function NameMore({ countries, open, said, skip, onName, onDone }: {
  countries: Map<string, Country>; open: boolean; said: ReactNode; skip: string; onName: (guess: Country) => void; onDone: () => void;
}) {
  const [asked, setAsked] = useState(0);
  const pool = useMemo(() => states(countries.values()), [countries]);
  const answer = (guess: Country | null) => {
    setAsked(asked + 1);
    if (guess) onName(guess);
    else onDone();
  };
  return (
    <>
      <NameForm key={asked} countries={countries} pool={pool} disabled={!open} onAnswer={answer} skip={skip} />
      <p aria-live="polite">{said}</p>
    </>
  );
}

const codesOf = (tries: Try[]) => tries.map((x) => x.country.code);

function HiddenQuestion({ round, countries, units, left, open, quiz, onAnswer }: QuestionProps) {
  const secret = countries.get(round.locationId)!;
  const [tries, setTries] = useState<Try[]>([]);
  const [said, setSaid] = useState('');
  const [found, setFound] = useState(false);
  const last = tries.at(-1);
  const send = (codes: string[]) => onAnswer('duel_list', { p_countries: codes });
  useTimeUp(left, () => send(codesOf(tries)));

  const guess = (country: Country) => {
    if (country === secret) {
      play('good');
      setFound(true);
      return send([...codesOf(tries), secret.code]);
    }
    if (tries.some((x) => x.country === country)) return setSaid(t('You already tried {country}.', { country: country.name }));
    play('pin');
    setSaid('');
    setTries([...tries, tryOf(country, secret)]);
  };
  return (
    <Sides title={found ? t('Yes, {secret}.', { secret: secret.name }) : quiz.title} look={<HeatMap countries={countries} tries={tries} secret={found ? secret : undefined} units={units} />}>
      <NameMore
        countries={countries} open={open} skip={t('Give up')} onName={guess} onDone={() => send(codesOf(tries))}
        said={found ? t('Found at guess {tries}.', { tries: tries.length + 1 }) : said || (last ? <TryHint last={last} /> : t('Start with any country.'))}
      />
      <Tries tries={tries} units={units} />
    </Sides>
  );
}

const namesOf = (codes: Iterable<string>, countries: Map<string, Country>) => [...codes].map((c) => countries.get(c)?.name ?? c).join(', ');

function NeighbourQuestion({ round, countries, left, open, onAnswer }: QuestionProps) {
  const country = countries.get(round.locationId)!;
  const [found, setFound] = useState<string[]>([]);
  const [said, setSaid] = useState('');
  const total = neighboursOf(country.code).size;
  const send = (codes: string[]) => onAnswer('duel_list', { p_countries: codes });
  useTimeUp(left, () => send(found));

  const marks = useMemo(() => lightUp(countries, [[found, COLORS.caught], [[country.code], COLORS.actual]]), [countries, found, country]);
  const view = useMemo(() => cornersOf([country]), [country]);
  const name = (guess: Country) => {
    const refusal = notANeighbour(guess, country, found);
    if (refusal) return setSaid(refusal);
    const next = [...found, guess.code];
    setFound(next);
    setSaid(t('Yes, {guess}.', { guess: guess.name }));
    if (next.length < total) return play('pin');
    play('good');
    send(next);
  };
  return (
    <Sides title={country.name} look={<QuizMap countries={countries} marks={marks} view={view} label={t('Map with {country} lit up', { country: country.name })} />}>
      <p>{t('{found} of {total} neighbours found', { found: found.length, total })}</p>
      <NameMore countries={countries} open={open} said={said} skip={t('Hand in')} onName={name} onDone={() => send(found)} />
      {found.length > 0 && <p className="dim">{namesOf(found, countries)}</p>}
    </Sides>
  );
}

function RouteQuestion({ round, countries, left, open, onAnswer }: QuestionProps) {
  const route = useMemo(() => routeBetween(round.locationId, round.to!)!, [round.locationId, round.to]);
  const [named, setNamed] = useState<string[]>([]);
  const [said, setSaid] = useState('');
  const send = (codes: string[]) => onAnswer('duel_list', { p_countries: codes });
  useTimeUp(left, () => send(named));

  const marks = useMemo(() => lightUp(countries, routeColors(route, named)), [countries, route, named]);
  const view = useMemo(() => cornersOfRoute(route, countries), [route, countries]);
  const ends = { from: namesOf([route.from], countries), to: namesOf([route.to], countries) };
  const name = (guess: Country) => {
    const refusal = notAStop(guess, route, named);
    if (refusal) return setSaid(refusal);
    const next = [...named, guess.code];
    setNamed(next);
    if (isLinked(route.from, route.to, next)) {
      play('good');
      setSaid(t('You are there.'));
      return send(next);
    }
    play('pin');
    setSaid(onRoute(guess, route));
  };
  return (
    <Sides title={t('{from} to {to}', ends)} look={<QuizMap countries={countries} marks={marks} view={view} label={t('Map with {from} and {to} lit up', ends)} />}>
      <p>{t('Name the countries between them. The shortest route has {between} {between|country|countries}.', { between: route.between })}</p>
      <NameMore countries={countries} open={open} said={said} skip={t('Give up')} onName={name} onDone={() => send(named)} />
      {named.length > 0 && <p className="dim">{t('Named so far: {named}', { named: namesOf(named, countries) })}</p>}
    </Sides>
  );
}

/** What a finished round was about. */
export function placeOf(round: DuelRound, quiz: Quiz | null, countries: Map<string, Country>): string {
  const { country, place } = round.location!;
  if (quiz?.id === 'capitals' || quiz?.id === 'pixel') return `${place}, ${namesOf([country], countries)}`;
  if (quiz?.id === 'landmarks') return `${t(place!)}, ${namesOf([country], countries)}`;
  if (quiz?.id === 'route') return t('{from} to {to}', { from: namesOf([country], countries), to: namesOf([round.to!], countries) });
  return placeName(round.location!, countries);
}

/** What one player did in a finished round, in a few words. Capitals are about distance instead. */
export function describe(quiz: Quiz, round: DuelRound, result: Result | null, countries: Map<string, Country>, units: Settings['units']): string {
  if (quiz.id === 'pixel') {
    return !result?.named ? t('No guess') : result.correct ? t('Right city') : t('{city}, {distance} off', { city: result.named, distance: formatDistance(result.km ?? 0, units) });
  }
  const list = result?.list ?? [];
  const { country } = round.location!;
  const seconds = ((result?.ms ?? 0) / 1000).toLocaleString(LANGUAGE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const after = t('after {seconds} seconds', { seconds });
  if (quiz.id === 'landmarks') {
    const found = result?.found ?? [];
    return found.length ? `${listed(found.map((a) => ANSWER_NAMES[a]))}, ${after}` : t('Nothing found');
  }
  if (quiz.id === 'neighbours') {
    const all = neighboursOf(country);
    const found = list.filter((c) => all.has(c)).length;
    return found === all.size ? t('All {found}, {after}', { found, after }) : t('{found} of {total} named', { found, total: all.size });
  }
  if (quiz.id === 'route') {
    if (!result?.correct) return t('Did not get there');
    const extra = list.length - routeBetween(country, round.to!)!.between;
    return `${extra ? t('{extra} {extra|country|countries} more than needed', { extra }) : t('Shortest route')}, ${after}`;
  }
  if (quiz.id === 'warmer' && list.length) {
    return result?.correct ? t('Found at guess {list}, {after}', { list: list.length, after }) : t('Not found in {list} {list|guess|guesses}', { list: list.length });
  }
  return result?.named ? t('{country} {after}', { country: namesOf([result.named], countries), after }) : t('No answer');
}

interface AnswerProps {
  quiz: Quiz;
  countries: Map<string, Country>;
  /** The name of the opponent, or null in a group. */
  opponent: string | null;
}

/** What the colours on a map mean. */
const Key = ({ colors }: { colors: [string, string][] }) => (
  <ul className="heat-key">{colors.map(([color, text]) => <li key={text}><i style={{ background: color }} />{text}</li>)}</ul>
);

/** The answer to one question, next to the points. */
export function QuizAnswer({ quiz, round, countries, units, opponent }: AnswerProps & { round: DuelRound; units: Settings['units'] }) {
  const country = countries.get(round.location!.country)!;
  switch (quiz.id) {
    case 'flags': return <Flag country={country} shown />;
    case 'whoami': return <Clues clues={cluesAbout(country)} country={country} />;
    case 'warmer': return <HiddenAnswer round={round} secret={country} countries={countries} units={units} />;
    case 'neighbours':
    case 'route': return <NamedAnswer round={round} country={country} countries={countries} opponent={opponent} />;
    case 'landmarks': return <Suspense><LandmarkAnswer round={round} countries={countries} /></Suspense>;
    default: return <Outline country={country} shown />;
  }
}

function HiddenAnswer({ round, secret, countries, units }: { round: DuelRound; secret: Country; countries: Map<string, Country>; units: Settings['units'] }) {
  const tries = useMemo(
    () => (round.mine?.list ?? []).flatMap((c) => (c !== secret.code && countries.has(c) ? [tryOf(countries.get(c)!, secret)] : [])),
    [round.n], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return <HeatMap countries={countries} tries={tries} secret={secret} units={units} wide />;
}

/** Neighbours or stops on a route, in the colours of who named them. */
function NamedAnswer({ round, country, countries, opponent }: { round: DuelRound; country: Country; countries: Map<string, Country>; opponent: string | null }) {
  const { marks, view, missed } = useMemo(() => {
    const route = round.to ? routeBetween(country.code, round.to) : null;
    const right = route ? route.example : [...neighboursOf(country.code)];
    const [mine, theirs] = [round.mine?.list ?? [], round.rivals.flatMap((r) => r.result?.list ?? [])];
    return {
      marks: lightUp(countries, [
        [right, COLORS.line], [theirs, COLORS.rival], [mine, COLORS.guess], [mine.filter((c) => theirs.includes(c)), COLORS.caught],
        [[country.code, ...(round.to ? [round.to] : [])], COLORS.actual],
      ]),
      view: route ? cornersOfRoute(route, countries) : cornersOf([country]),
      missed: right.some((c) => !mine.includes(c) && !theirs.includes(c)),
    };
  }, [round.n]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div>
      <QuizMap countries={countries} marks={marks} view={view} label={t('Map of the countries you all named')} />
      <Key colors={[
        [COLORS.caught, opponent ? t('Both of you') : t('You and others')], [COLORS.guess, t('Only you')], [COLORS.rival, opponent ? t('Only {opponent}', { opponent }) : t('Only others')],
        ...(missed ? [[COLORS.line, opponent ? t('Neither of you') : t('Nobody')] as [string, string]] : []),
      ]} />
    </div>
  );
}

/** Every question of a match that is over: the flags or shapes, or a map that shows who was better where. */
export function QuizAnswers({ quiz, rounds, countries, opponent }: AnswerProps & { rounds: DuelRound[] }) {
  const { marks, view } = useMemo(() => {
    const places = (keep: (lead: number) => boolean) => rounds
      .filter((r) => keep((r.mine?.score ?? 0) - bestRival(r)))
      .flatMap((r) => [r.location!.country, ...(r.to ? [r.to] : [])]);
    return {
      marks: lightUp(countries, [[places((lead) => lead === 0), COLORS.actual], [places((lead) => lead > 0), COLORS.guess], [places((lead) => lead < 0), COLORS.rival]]),
      view: cornersOf(places(() => true).flatMap((c) => countries.get(c) ?? [])),
    };
  }, [rounds.length]); // eslint-disable-line react-hooks/exhaustive-deps
  if (quiz.id === 'landmarks') return <Suspense fallback={<div className="map" />}><LandmarkGallery rounds={rounds} /></Suspense>;
  if (quiz.id === 'flags' || quiz.id === 'outlines') {
    return (
      <div className="map duel-shapes">
        {rounds.map((r) => {
          const country = countries.get(r.location!.country)!;
          return quiz.id === 'flags' ? <Flag key={r.n} country={country} shown /> : <Outline key={r.n} country={country} shown />;
        })}
      </div>
    );
  }
  return (
    <div className="duel-map">
      <QuizMap countries={countries} marks={marks} view={view} label={t('Map of the countries in this match')} />
      <Key colors={[[COLORS.guess, opponent ? t('You did better') : t('You did best')], [COLORS.rival, opponent ? t('{opponent} did better', { opponent }) : t('Somebody else did better')], [COLORS.actual, t('Even')]]} />
    </div>
  );
}
