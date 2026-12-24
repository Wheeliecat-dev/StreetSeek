import { useMemo, useState } from 'react';
import { cluesAbout } from '../lib/clues';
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

/** The clues so far, and the shape of the country once it is known. */
export function Clues({ clues, country }: { clues: string[]; country?: Country }) {
  const shape = useMemo(() => country && [country], [country]);
  return (
    <div className="clues">
      <ol aria-live="polite">{clues.map((c) => <li key={c}>{c}</li>)}</ol>
      {shape && <LandShape key={shape[0].code} countries={shape} detail={300} />}
    </div>
  );
}

/** Ten countries to name from facts, with fewer points for every fact needed. */
export function WhoPage({ countries }: { countries: Map<string, Country> }) {
  const pool = useMemo(() => states(countries.values()), [countries]);
  const [asked, setAsked] = useState(() => draw(pool));
  const [results, setResults] = useState<Result[]>([]);
  const [given, setGiven] = useState(1);
  const [said, setSaid] = useState('');
  const [shown, setShown] = useState(false);
  const { best, record, start, finish } = useBest('whoami');

  const index = results.length - (shown ? 1 : 0);
  const country: Country | undefined = asked[index];
  const total = results.reduce((sum, r) => sum + r.points, 0);
  const clues = useMemo(() => (country ? cluesAbout(country) : []), [country]);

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
        <Clues clues={shown ? clues : clues.slice(0, given)} country={shown ? country : undefined} />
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
