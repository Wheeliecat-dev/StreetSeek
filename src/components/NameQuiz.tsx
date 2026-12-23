import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { nameReader } from '../lib/outlines';
import { draw } from '../lib/quizzes';
import { play } from '../lib/sound';
import { loadBest, saveBest, type Quiz } from '../lib/storage';
import type { Country } from '../types/game';
import { Confetti } from './Flair';
import { Page } from './Page';

interface Answer {
  country: Country;
  /** null when the player gave up. */
  guess: Country | null;
}

interface Props {
  quiz: Quiz;
  /** What one question shows, such as "outline". */
  thing: string;
  title: string;
  /** All countries, so that any of them is understood as an answer. */
  countries: Map<string, Country>;
  /** The countries that can come up. */
  pool: Country[];
  /** Also accepts the countries that share the answer's flag or melody. */
  accepts?: (guess: Country, answer: Country) => boolean;
  /** The question itself. `shown` means the answer is on screen. */
  children: (country: Country, shown: boolean) => ReactNode;
  /** Extra facts for next to the answer. */
  about?: (country: Country) => ReactNode;
  note: string;
}

const same = (guess: Country, answer: Country) => guess === answer;

/** Ten countries to name. Runs in the browser, without a server. */
export function NameQuiz({ quiz, thing, title, countries, pool, accepts = same, children, about, note }: Props) {
  const read = useMemo(() => nameReader(countries.values()), [countries]);
  const names = useMemo(() => pool.map((c) => c.name).sort((a, b) => a.localeCompare(b)), [pool]);

  const [asked, setAsked] = useState(() => draw(pool));
  const [answers, setAnswers] = useState<Answer[]>([]);
  /** The answer to the current question is on screen. */
  const [shown, setShown] = useState(false);
  const [typed, setTyped] = useState('');
  const [hint, setHint] = useState('');
  const [best, setBest] = useState(() => loadBest(quiz));
  const [record, setRecord] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const index = answers.length - (shown ? 1 : 0);
  const country = asked[index];
  const isRight = (a: Answer) => a.guess !== null && accepts(a.guess, a.country);
  const right = answers.filter(isRight).length;
  const last = answers[answers.length - 1];

  useEffect(() => {
    if (!shown) input.current?.focus();
  }, [shown, index]);

  const settle = (guess: Country | null) => {
    const correct = isRight({ country, guess });
    play(correct ? 'good' : 'miss');
    setAnswers([...answers, { country, guess }]);
    setShown(true);
    setTyped('');
    setHint('');
    if (answers.length + 1 === asked.length) {
      const score = right + (correct ? 1 : 0);
      setRecord(score > best);
      if (score > best) {
        setBest(score);
        saveBest(quiz, score);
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
    setAsked(draw(pool));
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
          <p>of {asked.length} countries named.</p>
          <p className="mode-name">{record ? <mark>New personal best</mark> : `Your best is ${best}.`}</p>
        </section>
        <button className="btn primary" autoFocus onClick={again}>Play again</button>
        <h2>Your answers</h2>
        <ol className="breakdown challenge">
          {answers.map((a) => (
            <li key={a.country.code}>
              <span>{a.country.name}</span>
              {a.guess && a.guess !== a.country && <span className="dim">{a.guess.name}</span>}
              <b>{isRight(a) ? 'Right' : a.guess ? 'Wrong' : 'Skipped'}</b>
            </li>
          ))}
        </ol>
      </Page>
    );
  }

  return (
    <Page title={title}>
      <div className="quiz">
        {children(country, shown)}
        <div className="quiz-side">
          <p className="dim">{thing[0].toUpperCase() + thing.slice(1)} {index + 1} of {asked.length}, {right} right</p>
          {shown ? (
            <div aria-live="polite">
              <h2>{isRight(last) ? 'Right.' : `It’s ${country.name}.`}</h2>
              <p>{!last.guess ? 'You skipped this one.' : !isRight(last) ? `You said ${last.guess.name}.` : last.guess === country ? `This is ${country.name}.` : `This is ${country.name}. ${last.guess.name} has the same ${thing}, so that counts.`}</p>
              {about?.(country)}
              <button key={index} className="btn primary" autoFocus onClick={() => setShown(false)}>
                {answers.length === asked.length ? 'See results' : `Next ${thing}`}
              </button>
            </div>
          ) : (
            <form className="form" onSubmit={submit}>
              <label className="field"><span>Country</span>
                <input
                  ref={input} list="quiz-names" value={typed} autoComplete="off" autoCapitalize="words" spellCheck={false}
                  aria-describedby="quiz-hint" onChange={(e) => { setTyped(e.target.value); setHint(''); }}
                />
              </label>
              <datalist id="quiz-names">{names.map((n) => <option key={n} value={n} />)}</datalist>
              <p id="quiz-hint" className={hint ? 'form-error' : undefined} role="alert">{hint}</p>
              <div className="row">
                <button className="btn primary">Guess</button>
                <button type="button" className="btn" onClick={() => settle(null)}>Skip</button>
              </div>
            </form>
          )}
        </div>
      </div>
      <p className="dim challenge-note">{note} This quiz does not count for statistics or badges.</p>
    </Page>
  );
}
