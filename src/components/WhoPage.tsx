import { useMemo, useState } from 'react';
import { neighboursOf } from '../lib/borders';
import { capitalsOf } from '../lib/capitals';
import { factsAbout } from '../lib/hints';
import { draw, states } from '../lib/quizzes';
import { play } from '../lib/sound';
import type { Country } from '../types/game';
import { LandShape } from './HomeArt';
import { NameForm } from './NameForm';
import { Page } from './Page';
import { QuizResult, useBest } from './QuizResult';

/** For a right answer at the first clue. Every further clue costs one. */
const MAX_POINTS = 4;

interface Result { country: Country; points: number }

function whereabouts({ code, region }: Country): string {
  const place = region.startsWith('Seven seas') ? 'an ocean, far from any continent'
    : region === 'Australia and New Zealand' ? 'Oceania' : region === 'Caribbean' ? 'the Caribbean' : region;
  const count = neighboursOf(code).size;
  return `It lies in ${place} and ${count ? `has ${count} ${count === 1 ? 'neighbour' : 'neighbours'} on land` : 'has no neighbours on land'}.`;
}

/** Ten countries to name from facts, with fewer points for every fact needed. */
export function WhoPage({ countries }: { countries: Map<string, Country> }) {
  const pool = useMemo(() => states(countries.values()), [countries]);
  const capitals = useMemo(() => new Map(capitalsOf(countries).map((c) => [c.country.code, c.city])), [countries]);
  const [asked, setAsked] = useState(() => draw(pool));
  const [results, setResults] = useState<Result[]>([]);
  const [given, setGiven] = useState(1);
  const [said, setSaid] = useState('');
  const [shown, setShown] = useState(false);
  const { best, record, start, finish } = useBest('whoami');

  const index = results.length - (shown ? 1 : 0);
  const country: Country | undefined = asked[index];
  const total = results.reduce((sum, r) => sum + r.points, 0);
  const clues = useMemo(() => {
    if (!country) return [];
    const capital = capitals.get(country.code);
    return [...factsAbout(country.code), whereabouts(country), ...(capital ? [`Its capital is ${capital}.`] : [])];
  }, [country, capitals]);

  const settle = (points: number) => {
    play(points ? 'good' : 'miss');
    setResults([...results, { country: country!, points }]);
    setShown(true);
    if (results.length + 1 === asked.length) finish(total + points);
  };

  const answer = (guess: Country | null) => {
    if (!results.length && given === 1) start();
    if (guess && guess === country) return settle(MAX_POINTS + 1 - given);
    if (given === clues.length) return settle(0);
    if (guess) play('pin');
    setSaid(guess ? `It’s not ${guess.name}. Here is another clue.` : '');
    setGiven(given + 1);
  };

  const next = () => {
    setGiven(1);
    setSaid('');
    setShown(false);
  };

  if (!country) {
    return (
      <QuizResult
        title="Now you know them." score={total} text={`of ${asked.length * MAX_POINTS} points.`} best={`Your best is ${best}.`} record={record}
        onAgain={() => { setAsked(draw(pool)); setResults([]); next(); }}
      >
        {results.map((r) => <li key={r.country.code}><span>{r.country.name}</span><b>{r.points}</b></li>)}
      </QuizResult>
    );
  }

  const last = results[results.length - 1];
  return (
    <Page title="Which country am I?">
      <div className="quiz">
        <div className="clues">
          <ol aria-live="polite">{clues.slice(0, shown ? clues.length : given).map((c) => <li key={c}>{c}</li>)}</ol>
          {shown && <LandShape key={country.code} countries={[country]} detail={300} />}
        </div>
        <div className="quiz-side">
          <p className="dim">Country {index + 1} of {asked.length}, {total} points</p>
          {shown ? (
            <div aria-live="polite">
              <h2>{last.points ? `Right, ${country.name}.` : `It’s ${country.name}.`}</h2>
              <p>{last.points ? `${last.points} ${last.points === 1 ? 'point' : 'points'} for you.` : 'No points for this one.'}</p>
              <button key={index} className="btn primary" autoFocus onClick={next}>{results.length === asked.length ? 'See results' : 'Next country'}</button>
            </div>
          ) : (
            <>
              <p>Worth {MAX_POINTS + 1 - given} {given === MAX_POINTS ? 'point' : 'points'} now.</p>
              <NameForm key={`${index}-${given}`} countries={countries} pool={pool} onAnswer={answer} skip={given < clues.length ? 'Next clue' : 'Give up'} />
              <p aria-live="polite">{said}</p>
            </>
          )}
        </div>
      </div>
      <p className="dim challenge-note">A right answer at the first clue is worth {MAX_POINTS} points. Every further clue costs one, and so does a wrong answer. This game does not count for statistics or badges.</p>
    </Page>
  );
}
