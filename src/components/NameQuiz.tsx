import { useState, type ReactNode } from 'react';
import { useBackGuard } from '../lib/backGuard';
import { hintsFor } from '../lib/hints';
import { lower, t } from '../lib/language';
import { draw, flagUrl } from '../lib/quizzes';
import { play } from '../lib/sound';
import { loadBest, saveBest, type Quiz } from '../lib/storage';
import { tally } from '../lib/tally';
import type { Country } from '../types/game';
import { Confetti } from './Flair';
import { NameForm } from './NameForm';
import { Page } from './Page';
import { QuizMark } from './QuizMark';
import '../quiz.css';

interface Answer {
  country: Country;
  /** null when the player gave up. */
  guess: Country | null;
}

interface Props {
  quiz: Quiz;
  /** What one question shows, such as "Outline". */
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
  const [asked, setAsked] = useState(() => draw(pool));
  const [answers, setAnswers] = useState<Answer[]>([]);
  /** The answer to the current question is on screen. */
  const [shown, setShown] = useState(false);
  const [best, setBest] = useState(() => loadBest(quiz));
  const [record, setRecord] = useState(false);
  useBackGuard(answers.length > 0 && answers.length < asked.length);

  const index = answers.length - (shown ? 1 : 0);
  const country = asked[index];
  const isRight = (a: Answer) => a.guess !== null && accepts(a.guess, a.country);
  const right = answers.filter(isRight).length;
  const last = answers[answers.length - 1];

  const settle = (guess: Country | null) => {
    const correct = isRight({ country, guess });
    play(correct ? 'good' : 'miss');
    setAnswers([...answers, { country, guess }]);
    setShown(true);
    // Opening the page is not playing yet.
    if (!answers.length) tally('start', quiz);
    if (answers.length + 1 === asked.length) {
      tally('finish', quiz);
      const score = right + (correct ? 1 : 0);
      setRecord(score > best);
      if (score > best) {
        setBest(score);
        saveBest(quiz, score);
      }
    }
  };

  const again = () => {
    setAsked(draw(pool));
    setAnswers([]);
    setShown(false);
    setRecord(false);
  };

  if (!country) {
    return (
      <Page title={t('That’s your ten.')}>
        {record && <Confetti />}
        <section className="score-card challenge">
          <p className="score">{right}</p>
          <p>{t('of {asked} countries named.', { asked: asked.length })}</p>
          <p className="mode-name">{record ? <mark>{t('New personal best')}</mark> : t('Your best is {best}.', { best })}</p>
        </section>
        <button className="btn primary" autoFocus onClick={again}>{t('Play again')}</button>
        <h2>{t('Your answers')}</h2>
        <ol className="breakdown challenge">
          {answers.map((a) => (
            <li key={a.country.code}>
              <span><img className="stat-flag" src={flagUrl(a.country.code)} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />{a.country.name}</span>
              {a.guess && a.guess !== a.country && <span className="dim">{a.guess.name}</span>}
              <b>{isRight(a) ? t('Right') : a.guess ? t('Wrong') : t('Skipped')}</b>
              <QuizMark right={isRight(a)} />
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
          <ol className="quiz-dots" aria-hidden="true">
            {asked.map((c, i) => {
              const a = answers[i];
              return <li key={c.code} className={a ? `${isRight(a) ? 'right' : 'wrong'}${a === last ? ' latest' : ''}` : i === index ? 'now' : undefined} />;
            })}
          </ol>
          <p className="quiz-count">{t('{thing} {index} of {asked}, {right} right', { thing, index: index + 1, asked: asked.length, right })}</p>
          {shown ? (
            <div aria-live="polite">
              <h2 className="quiz-verdict"><QuizMark right={isRight(last)} />{isRight(last) ? t('Right.') : t('It’s {country}.', { country: country.name })}</h2>
              <p>{!last.guess ? t('You skipped this one.') : !isRight(last) ? t('You said {guess}.', { guess: last.guess.name }) : last.guess === country ? t('This is {country}.', { country: country.name }) : t('This is {country}. {guess} has the same {thing}, so that counts.', { country: country.name, guess: last.guess.name, thing: lower(thing) })}</p>
              {about?.(country)}
              <button key={index} className="btn primary" autoFocus onClick={() => setShown(false)}>
                {answers.length === asked.length ? t('See results') : t('Next {thing}', { thing: lower(thing) })}
              </button>
            </div>
          ) : (
            <NameForm key={index} countries={countries} pool={pool} hints={hintsFor(quiz, country.code)} onAnswer={settle} />
          )}
        </div>
      </div>
      <p className="dim challenge-note">{t('{note} This quiz does not count for statistics or badges.', { note })}</p>
    </Page>
  );
}
