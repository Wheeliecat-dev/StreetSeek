import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { drawOutlines, nameReader, outlineCountries } from '../lib/outlines';
import { play } from '../lib/sound';
import { loadBestOutlines, saveBestOutlines } from '../lib/storage';
import type { Country } from '../types/game';
import { Confetti } from './Flair';
import { LandShape } from './HomeArt';
import { Page } from './Page';

interface Answer {
  country: Country;
  /** null when the player gave up. */
  guess: Country | null;
}

/** Ten shapes to name. Runs in the browser with the borders that are already loaded. */
export function OutlinePage({ countries }: { countries: Map<string, Country> }) {
  const pool = useMemo(() => outlineCountries(countries.values()), [countries]);
  const read = useMemo(() => nameReader(countries.values()), [countries]);
  const names = useMemo(() => pool.map((c) => c.name).sort((a, b) => a.localeCompare(b)), [pool]);

  const [shapes, setShapes] = useState(() => drawOutlines(pool));
  const [answers, setAnswers] = useState<Answer[]>([]);
  /** The answer to the current shape is on screen. */
  const [shown, setShown] = useState(false);
  const [typed, setTyped] = useState('');
  const [hint, setHint] = useState('');
  const [best, setBest] = useState(loadBestOutlines);
  const [record, setRecord] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const index = answers.length - (shown ? 1 : 0);
  const country = shapes[index];
  const outline = useMemo(() => country && [country], [country]);
  const right = answers.filter((a) => a.guess === a.country).length;
  const last = answers[answers.length - 1];

  useEffect(() => {
    if (!shown) input.current?.focus();
  }, [shown, index]);

  const settle = (guess: Country | null) => {
    const correct = guess === country;
    play(correct ? 'good' : 'miss');
    setAnswers([...answers, { country, guess }]);
    setShown(true);
    setTyped('');
    setHint('');
    if (answers.length + 1 === shapes.length) {
      const score = right + (correct ? 1 : 0);
      setRecord(score > best);
      if (score > best) {
        setBest(score);
        saveBestOutlines(score);
      }
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const guess = read(typed);
    if (guess) settle(guess);
    else setHint(typed.trim() ? 'No country has that name. Check the spelling, or pick one from the list.' : 'Type the name of a country.');
  };

  const again = () => {
    setShapes(drawOutlines(pool));
    setAnswers([]);
    setShown(false);
    setRecord(false);
  };

  if (!country) {
    return (
      <Page title="That’s your ten.">
        {record && <Confetti />}
        <section className="score-card challenge">
          <p className="score">{right}</p>
          <p>of {shapes.length} countries named.</p>
          <p className="mode-name">{record ? <mark>New personal best</mark> : `Your best is ${best}.`}</p>
        </section>
        <button className="btn primary" autoFocus onClick={again}>Play again</button>
        <h2>Your answers</h2>
        <ol className="breakdown challenge">
          {answers.map(({ country: c, guess }) => (
            <li key={c.code}>
              <span>{c.name}</span>
              {guess !== c && guess && <span className="dim">{guess.name}</span>}
              <b>{guess === c ? 'Right' : guess ? 'Wrong' : 'Skipped'}</b>
            </li>
          ))}
        </ol>
      </Page>
    );
  }

  return (
    <Page title="Which country is this?">
      <div className="outline-quiz">
        <div className="outline-shape" role="img" aria-label={shown ? `The outline of ${country.name}` : 'The outline of a country'}>
          <LandShape key={country.code} countries={outline} detail={400} />
        </div>
        <div className="outline-side">
          <p className="dim">Outline {index + 1} of {shapes.length}, {right} right</p>
          {shown ? (
            <div aria-live="polite">
              <h2>{last.guess === country ? 'Right.' : `It’s ${country.name}.`}</h2>
              <p>{last.guess === country ? `This is ${country.name}.` : last.guess ? `You said ${last.guess.name}.` : 'You skipped this one.'}</p>
              <button key={index} className="btn primary" autoFocus onClick={() => setShown(false)}>
                {answers.length === shapes.length ? 'See results' : 'Next outline'}
              </button>
            </div>
          ) : (
            <form className="form" onSubmit={submit}>
              <label className="field"><span>Country</span>
                <input
                  ref={input} list="outline-names" value={typed} autoComplete="off" autoCapitalize="words" spellCheck={false}
                  aria-describedby="outline-hint" onChange={(e) => { setTyped(e.target.value); setHint(''); }}
                />
              </label>
              <datalist id="outline-names">{names.map((n) => <option key={n} value={n} />)}</datalist>
              <p id="outline-hint" className={hint ? 'form-error' : undefined} role="alert">{hint}</p>
              <div className="row">
                <button className="btn primary">Guess</button>
                <button type="button" className="btn" onClick={() => settle(null)}>Skip</button>
              </div>
            </form>
          )}
        </div>
      </div>
      <p className="dim challenge-note">North is up. Faraway islands are left out, and shapes are not to scale. Outlines do not count for statistics or badges.</p>
    </Page>
  );
}
