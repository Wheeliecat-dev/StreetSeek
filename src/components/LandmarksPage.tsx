import { useMemo, useState } from 'react';
import { LANDMARKS, type Landmark } from '../landmarks/models.mjs';
import { useBackGuard } from '../lib/backGuard';
import { ANSWER_NAMES, answersOf, landmarkScore, type Answer } from '../lib/landmarks';
import { LANGUAGE, listed, rich, t } from '../lib/language';
import { COLORS } from '../lib/leaflet';
import { cornersOf } from '../lib/mainland';
import { draw } from '../lib/quizzes';
import { MAX_ROUND_SCORE } from '../lib/scoring';
import type { Country } from '../types/game';
import { LandmarkAnswers, LandmarkForm, LandmarkModel } from './LandmarkRound';
import { Page } from './Page';
import { QuizMap } from './QuizMap';
import { QuizResult, useBest } from './QuizResult';

const ROUNDS = 5;
const number = (n: number) => n.toLocaleString(LANGUAGE);

/** `lost` when three mistakes ended the round. What was found before that still counts. */
interface Result { landmark: Landmark; found: Answer[]; lost: boolean }

/** Five wireframe models. One field takes the name, the city and the country, one by one or all at once. */
export function LandmarksPage({ countries }: { countries: Map<string, Country> }) {
  const [asked, setAsked] = useState(() => draw(LANDMARKS, ROUNDS));
  const [results, setResults] = useState<Result[]>([]);
  const [found, setFound] = useState<Answer[]>([]);
  const [shown, setShown] = useState(false);
  const { best, record, start, finish } = useBest('landmarks');
  useBackGuard(results.length + found.length > 0 && results.length < asked.length);

  const index = results.length - (shown ? 1 : 0);
  const landmark: Landmark | undefined = asked[index];
  const country = landmark && countries.get(landmark.codes[0]);
  const done = results.reduce((sum, r) => sum + landmarkScore(r.landmark, r.found), 0);
  const total = done + (landmark && !shown ? landmarkScore(landmark, found) : 0);
  const marks = useMemo(() => new Map(country ? [[country.code, { color: COLORS.caught, label: country.name }]] : []), [country]);
  const view = useMemo(() => (country ? cornersOf([country]) : null), [country]);

  const end = (all: Answer[], lost: boolean) => {
    if (!landmark) return;
    if (!results.length) start();
    setResults([...results, { landmark, found: all, lost }]);
    setShown(true);
    if (results.length + 1 === asked.length) finish(done + landmarkScore(landmark, all));
  };
  const next = () => { setShown(false); setFound([]); };

  if (!landmark) {
    return (
      <QuizResult
        title={t('That was the last landmark.')} score={number(done)} text={t('of {max} points.', { max: asked.length * MAX_ROUND_SCORE })} best={t('Your best is {best}.', { best: number(best) })} record={record}
        onAgain={() => { setAsked(draw(LANDMARKS, ROUNDS)); setResults([]); next(); }}
      >
        {results.map((r) => (
          <li key={r.landmark.id}>
            <span>{t(r.landmark.name)}</span>
            <span className="dim">{r.found.length ? listed(answersOf(r.landmark).filter((a) => r.found.includes(a)).map((a) => ANSWER_NAMES[a])) : t('Nothing found')}</span>
            <b>{number(landmarkScore(r.landmark, r.found))}</b>
          </li>
        ))}
      </QuizResult>
    );
  }

  return (
    <Page title={t('Which landmark is this?')}>
      <div className="quiz landmark-quiz">
        <LandmarkModel landmark={landmark} />
        <div className="quiz-side">
          <p className="quiz-count">{t('Landmark {index} of {asked}, {total} {total|point|points}', { index: index + 1, asked: asked.length, total })}</p>
          <LandmarkAnswers landmark={landmark} found={found} shown={shown} countries={countries} />
          {shown ? (
            <>
              {results[index].lost && <p className="form-error" role="status">{t('Three mistakes. This round is over.')}</p>}
              <QuizMap countries={countries} marks={marks} view={view} answer={landmark.at} label={t('Map with {landmark}', { landmark: t(landmark.name) })} />
              <button key={index} className="btn primary" autoFocus onClick={next}>{results.length === asked.length ? t('See results') : t('Next landmark')}</button>
            </>
          ) : <LandmarkForm key={index} landmark={landmark} countries={countries} found={found} onFound={setFound} onEnd={end} />}
        </div>
      </div>
      <p className="dim challenge-note">{rich('{note} This quiz does not count for statistics or badges.', { note: t('Drag the model to turn it, and scroll or pinch to zoom. Small typos and other names are fine, and hints are free.') })}</p>
    </Page>
  );
}
