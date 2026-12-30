import { useMemo, useState } from 'react';
import { useBackGuard } from '../lib/backGuard';
import { neighboursOf } from '../lib/borders';
import { formatDistance } from '../lib/format';
import { rich, t } from '../lib/language';
import { cornersOf, directionTo, gapKm } from '../lib/mainland';
import { draw, states } from '../lib/quizzes';
import { play } from '../lib/sound';
import type { Country, Settings } from '../types/game';
import { NameForm } from './NameForm';
import { Page } from './Page';
import { QuizMap, type Mark } from './QuizMap';
import { useBest } from './QuizResult';
import { Confetti } from './Flair';

const FOUND = '#8fe3cb';
/** From hot to cold: up to this many kilometres away, this colour. */
const HEAT: [number, string, string][] = [
  [0, '#ff4d3d', t('Next to it')], [1000, '#ff8a3d', t('Hot')], [2500, '#ffc145', t('Warm')],
  [5000, '#e6d9a8', t('Lukewarm')], [9000, '#7fb2ea', t('Cold')], [Infinity, '#5674d8', t('Freezing')],
];

const heat = (km: number) => HEAT.find(([upTo]) => km <= upTo)!;

export interface Try { country: Country; km: number; direction: ReturnType<typeof directionTo> }

export const tryOf = (guess: Country, secret: Country): Try => ({
  country: guess,
  // The borders are a little rough, so countries that touch are listed apart.
  km: neighboursOf(guess.code).has(secret.code) ? 0 : Math.max(1, gapKm(guess, secret)),
  direction: directionTo(guess, secret),
});

interface HeatProps { tries: Try[]; units: Settings['units'] }

/** Every guess in the colour of its distance, and the secret once it is given. `wide` keeps the whole world in sight and points at the secret. */
export function HeatMap({ countries, tries, secret, units, wide = false }: HeatProps & { countries: Map<string, Country>; secret?: Country; wide?: boolean }) {
  const marks = useMemo(() => {
    const found = new Map<string, Mark>(tries.map((x) => [x.country.code, { color: heat(x.km)[1], label: `${x.country.name}: ${x.km ? formatDistance(x.km, units) : t('next to it')}` }]));
    if (secret) found.set(secret.code, { color: FOUND, label: secret.name });
    return found;
  }, [tries, secret, units]);
  const view = useMemo(() => (secret && !wide ? cornersOf([secret, ...countries.values()].filter((c) => c === secret || neighboursOf(secret.code).has(c.code))) : null), [secret, countries, wide]);
  const answer = useMemo(() => {
    if (!secret || !wide) return null;
    const [a, b] = cornersOf([secret]);
    return { lat: (a.lat + b.lat) / 2, lng: (a.lng + b.lng) / 2 };
  }, [secret, wide]);
  return (
    <div>
      <QuizMap countries={countries} marks={marks} view={view} answer={answer} label={t('Map of the world, coloured by how close your guesses are')} />
      <ul className="heat-key">{HEAT.map(([km, color, name]) => <li key={km}><i style={{ background: color }} />{name}</li>)}</ul>
    </div>
  );
}

/** Which way to go from the last guess. */
export const TryHint = ({ last }: { last: Try }) => <>{rich('<0>{value}.</0> From {country}, go {direction}.', { value: heat(last.km)[2], country: last.country.name, direction: t(last.direction.name) }, <b />)}</>;

/** The guesses, the closest first. */
export function Tries({ tries, units }: HeatProps) {
  if (!tries.length) return null;
  return (
    <ol className="breakdown tries">
      {tries.toSorted((a, b) => a.km - b.km).map((x) => (
        <li key={x.country.code}>
          <span><i style={{ background: heat(x.km)[1] }} />{x.country.name}</span>
          <span className="dim">{x.km ? formatDistance(x.km, units) : t('Next to it')}</span>
          <b><svg viewBox="0 0 24 24" role="img" aria-label={t(x.direction.name)} style={{ rotate: `${x.direction.degrees}deg` }}><path d="M12 3l7 9h-4.500v9h-5v-9H5Z" /></svg></b>
        </li>
      ))}
    </ol>
  );
}

/** One hidden country to close in on. */
export function WarmerPage({ countries, units }: { countries: Map<string, Country>; units: Settings['units'] }) {
  const pool = useMemo(() => states(countries.values()), [countries]);
  const [secret, setSecret] = useState(() => draw(pool, 1)[0]);
  const [tries, setTries] = useState<Try[]>([]);
  const [said, setSaid] = useState('');
  const [end, setEnd] = useState<'found' | 'given up' | null>(null);
  const { best, record, start, finish } = useBest('warmer', true);
  useBackGuard(tries.length > 0 && !end);

  const last = tries[tries.length - 1];

  const answer = (guess: Country | null) => {
    if (!tries.length) start();
    if (!guess) {
      play('miss');
      return setEnd('given up');
    }
    if (guess === secret) {
      play('good');
      setEnd('found');
      return finish(tries.length + 1);
    }
    if (tries.some((x) => x.country === guess)) return setSaid(t('You already tried {guess}.', { guess: guess.name }));
    play('pin');
    setSaid('');
    setTries([...tries, tryOf(guess, secret)]);
  };

  const again = () => {
    setSecret(draw(pool.filter((c) => c !== secret), 1)[0]);
    setTries([]);
    setSaid('');
    setEnd(null);
  };

  const count = tries.length + 1;
  return (
    <Page title={t('Warmer or colder?')}>
      {end === 'found' && record && <Confetti />}
      <div className="quiz">
        <HeatMap countries={countries} tries={tries} secret={end ? secret : undefined} units={units} />
        <div className="quiz-side">
          {end ? (
            <div aria-live="polite">
              <h2>{end === 'found' ? t('Yes, {secret}.', { secret: secret.name }) : t('It’s {secret}.', { secret: secret.name })}</h2>
              <p>{end === 'given up' ? t('You gave up after {tries} {tries|guess|guesses}.', { tries: tries.length }) : count === 1 ? t('You found it at the first guess.') : t('You found it in {count} {count|guess|guesses}.', { count })}</p>
              {end === 'found' && (record ? <p className="mode-name"><mark>{t('New personal best')}</mark></p> : <p>{t('Your best is {best}.', { best })}</p>)}
              <button className="btn primary" autoFocus onClick={again}>{t('Play again')}</button>
            </div>
          ) : (
            <>
              <p>{tries.length ? <span className="dim">{best > 0 ? t('Guess {count}, your best is {best}', { count, best }) : t('Guess {count}', { count })}</span> : t('A country is hidden on this map. Start with any country.')}</p>
              <NameForm key={`${tries.length}-${said}`} countries={countries} pool={pool} onAnswer={answer} skip={t('Give up')} />
              <p aria-live="polite">{said || (last && <TryHint last={last} />)}</p>
            </>
          )}
          <Tries tries={tries} units={units} />
        </div>
      </div>
      <p className="dim challenge-note">{t('Distances run from border to border, and arrows from middle to middle. Faraway overseas parts are left out. This game does not count for statistics or badges.')}</p>
    </Page>
  );
}
