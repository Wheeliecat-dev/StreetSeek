import { useMemo, useState } from 'react';
import { useBackGuard } from '../lib/backGuard';
import { cluesAbout } from '../lib/clues';
import { t } from '../lib/language';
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
  useBackGuard((results.length > 0 || given > 1) && results.length < asked.length);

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
    setSaid(guess ? t('It’s not {guess}. Here is another clue.', { guess: guess.name }) : '');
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
        title={t('Now you know them.')} score={total} text={t('of {max} points.', { max: asked.length * MAX_POINTS })} best={t('Your best is {best}.', { best })} record={record}
        onAgain={() => { setAsked(draw(pool)); setResults([]); next(); }}
      >
        {results.map((r) => <li key={r.country.code}><span>{r.country.name}</span><b>{r.points}</b></li>)}
      </QuizResult>
    );
  }

  const last = results[results.length - 1];
  return (
    <Page title={t('Which country am I?')}>
      <div className="quiz">
        <Clues clues={shown ? clues : clues.slice(0, given)} country={shown ? country : undefined} />
        <div className="quiz-side">
          <p className="dim">{t('Country {index} of {asked}, {total} points', { index: index + 1, asked: asked.length, total })}</p>
          {shown ? (
            <div aria-live="polite">
              <h2>{last.points ? t('Right, {country}.', { country: country.name }) : t('It’s {country}.', { country: country.name })}</h2>
              <p>{last.points ? t('{points} {points|point|points} for you.', { points: last.points }) : t('No points for this one.')}</p>
              <button key={index} className="btn primary" autoFocus onClick={next}>{results.length === asked.length ? t('See results') : t('Next country')}</button>
            </div>
          ) : (
            <>
              <p>{t('Worth {points} {points|point|points} now.', { points: MAX_POINTS + 1 - given })}</p>
              <NameForm key={`${index}-${given}`} countries={countries} pool={pool} onAnswer={answer} skip={given < clues.length ? t('Next clue') : t('Give up')} />
              <p aria-live="polite">{said}</p>
            </>
          )}
        </div>
      </div>
      <p className="dim challenge-note">{t('A right answer at the first clue is worth {maxPoints} points. Every further clue costs one, and so does a wrong answer. This game does not count for statistics or badges.', { maxPoints: MAX_POINTS })}</p>
    </Page>
  );
}
