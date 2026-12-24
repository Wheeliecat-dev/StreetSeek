import { useMemo, useState } from 'react';
import { neighboursOf } from '../lib/borders';
import { formatDistance } from '../lib/format';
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
  [0, '#ff4d3d', 'Next to it'], [1000, '#ff8a3d', 'Hot'], [2500, '#ffc145', 'Warm'],
  [5000, '#e6d9a8', 'Lukewarm'], [9000, '#7fb2ea', 'Cold'], [Infinity, '#5674d8', 'Freezing'],
];

interface Try { country: Country; km: number; direction: ReturnType<typeof directionTo> }

/** One hidden country to close in on. */
export function WarmerPage({ countries, units }: { countries: Map<string, Country>; units: Settings['units'] }) {
  const pool = useMemo(() => states(countries.values()), [countries]);
  const [secret, setSecret] = useState(() => draw(pool, 1)[0]);
  const [tries, setTries] = useState<Try[]>([]);
  const [said, setSaid] = useState('');
  const [end, setEnd] = useState<'found' | 'given up' | null>(null);
  const { best, record, start, finish } = useBest('warmer', true);

  const heat = (km: number) => HEAT.find(([upTo]) => km <= upTo)!;
  const away = (t: Try) => (t.km ? formatDistance(t.km, units) : 'Next to it');
  const marks = useMemo(() => {
    const found = new Map<string, Mark>(tries.map((t) => [t.country.code, { color: heat(t.km)[1], label: `${t.country.name}: ${t.km ? formatDistance(t.km, units) : 'next to it'}` }]));
    if (end) found.set(secret.code, { color: FOUND, label: secret.name });
    return found;
  }, [tries, end, secret, units]);
  const view = useMemo(() => (end ? cornersOf([secret, ...countries.values()].filter((c) => c === secret || neighboursOf(secret.code).has(c.code))) : null), [end, secret, countries]);
  const nearest = [...tries].sort((a, b) => a.km - b.km);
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
    if (tries.some((t) => t.country === guess)) return setSaid(`You already tried ${guess.name}.`);
    play('pin');
    setSaid('');
    // The borders are a little rough, so countries that touch are listed apart.
    const km = neighboursOf(guess.code).has(secret.code) ? 0 : Math.max(1, gapKm(guess, secret));
    setTries([...tries, { country: guess, km, direction: directionTo(guess, secret) }]);
  };

  const again = () => {
    setSecret(draw(pool.filter((c) => c !== secret), 1)[0]);
    setTries([]);
    setSaid('');
    setEnd(null);
  };

  const count = tries.length + 1;
  return (
    <Page title="Warmer or colder?">
      {end === 'found' && record && <Confetti />}
      <div className="quiz">
        <div>
          <QuizMap countries={countries} marks={marks} view={view} label="Map of the world, coloured by how close your guesses are" />
          <ul className="heat-key">{HEAT.map(([km, color, name]) => <li key={km}><i style={{ background: color }} />{name}</li>)}</ul>
        </div>
        <div className="quiz-side">
          {end ? (
            <div aria-live="polite">
              <h2>{end === 'found' ? `Yes, ${secret.name}.` : `It’s ${secret.name}.`}</h2>
              <p>{end === 'given up' ? `You gave up after ${tries.length} ${tries.length === 1 ? 'guess' : 'guesses'}.` : count === 1 ? 'You found it at the first guess.' : `You found it in ${count} guesses.`}</p>
              {end === 'found' && (record ? <p className="mode-name"><mark>New personal best</mark></p> : <p>Your best is {best}.</p>)}
              <button className="btn primary" autoFocus onClick={again}>Play again</button>
            </div>
          ) : (
            <>
              <p>{tries.length ? <span className="dim">Guess {count}{best > 0 && `, your best is ${best}`}</span> : 'A country is hidden on this map. Start with any country.'}</p>
              <NameForm key={`${tries.length}-${said}`} countries={countries} pool={pool} onAnswer={answer} skip="Give up" />
              <p aria-live="polite">{said || (last && <><b>{heat(last.km)[2]}.</b> From {last.country.name}, go {last.direction.name}.</>)}</p>
            </>
          )}
          {nearest.length > 0 && (
            <ol className="breakdown tries">
              {nearest.map((t) => (
                <li key={t.country.code}>
                  <span><i style={{ background: heat(t.km)[1] }} />{t.country.name}</span>
                  <span className="dim">{away(t)}</span>
                  <b><svg viewBox="0 0 24 24" role="img" aria-label={t.direction.name} style={{ rotate: `${t.direction.degrees}deg` }}><path d="M12 3l7 9h-4.500v9h-5v-9H5Z" /></svg></b>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
      <p className="dim challenge-note">Distances run from border to border, and arrows from middle to middle. Faraway overseas parts are left out. This game does not count for statistics or badges.</p>
    </Page>
  );
}
