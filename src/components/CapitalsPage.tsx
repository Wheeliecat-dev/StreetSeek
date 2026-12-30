import { useMemo, useState } from 'react';
import { useBackGuard } from '../lib/backGuard';
import { capitalsOf, type Capital } from '../lib/capitals';
import { formatDistance } from '../lib/format';
import { distanceKm } from '../lib/geo';
import { LANGUAGE, rich, t } from '../lib/language';
import { COLORS } from '../lib/leaflet';
import { cornersOf } from '../lib/mainland';
import { draw } from '../lib/quizzes';
import { MAX_ROUND_SCORE, scoreFor } from '../lib/scoring';
import { play } from '../lib/sound';
import type { Country, LatLng, Settings } from '../types/game';
import { Page } from './Page';
import { QuizMap } from './QuizMap';
import { QuizResult, useBest } from './QuizResult';

const ROUNDS = 5;

interface Result { capital: Capital; pin: LatLng; km: number }

/** Five capitals to find on a map without names. */
export function CapitalsPage({ countries, units }: { countries: Map<string, Country>; units: Settings['units'] }) {
  const capitals = useMemo(() => capitalsOf(countries), [countries]);
  const [asked, setAsked] = useState(() => draw(capitals, ROUNDS));
  const [results, setResults] = useState<Result[]>([]);
  const [pin, setPin] = useState<LatLng | null>(null);
  const [shown, setShown] = useState(false);
  const { best, record, start, finish } = useBest('capitals');
  useBackGuard(results.length > 0 && results.length < asked.length);

  const index = results.length - (shown ? 1 : 0);
  const capital: Capital | undefined = asked[index];
  const total = results.reduce((sum, r) => sum + scoreFor(r.km), 0);
  const marks = useMemo(
    () => new Map(shown && capital ? [[capital.country.code, { color: COLORS.caught, label: capital.country.name }]] : []),
    [shown, capital],
  );
  const view = useMemo(() => (shown && capital && pin ? [pin, ...cornersOf([capital.country])] : null), [shown, capital, pin]);
  const number = (n: number) => n.toLocaleString(LANGUAGE);

  const place = (at: LatLng) => {
    play('pin');
    setPin(at);
  };
  const lock = () => {
    if (!pin || !capital) return;
    const km = distanceKm(pin, capital.at);
    if (!results.length) start();
    play(scoreFor(km) >= MAX_ROUND_SCORE / 2 ? 'good' : 'miss');
    setResults([...results, { capital, pin, km }]);
    setShown(true);
    if (results.length + 1 === asked.length) finish(total + scoreFor(km));
  };
  const next = () => {
    setPin(null);
    setShown(false);
  };

  if (!capital) {
    return (
      <QuizResult
        title={t('All five pinned.')} score={number(total)} text={t('of {max} points.', { max: ROUNDS * MAX_ROUND_SCORE })} best={t('Your best is {best}.', { best: number(best) })} record={record}
        onAgain={() => { setAsked(draw(capitals, ROUNDS)); setResults([]); next(); }}
      >
        {results.map((r) => (
          <li key={r.capital.country.code}>
            <span>{t(r.capital.city)}, {r.capital.country.name}</span>
            <span className="dim">{formatDistance(r.km, units)}</span>
            <b>{number(scoreFor(r.km))}</b>
          </li>
        ))}
      </QuizResult>
    );
  }

  const last = results[results.length - 1];
  return (
    <Page title={t('Where is this capital?')}>
      <div className="quiz">
        <QuizMap
          countries={countries} marks={marks} view={view} pin={pin} answer={shown ? capital.at : null} onPin={shown ? undefined : place}
          label={t('Map of the world without names. Click to place your pin.')}
        />
        <div className="quiz-side">
          <p className="dim">{t('Capital {index} of {asked}, {total} points', { index: index + 1, asked: asked.length, total: number(total) })}</p>
          <h2>{t(capital.city)}</h2>
          {shown ? (
            <div aria-live="polite">
              <p>{rich('The capital of {country}. Your pin is {km} away, for <0>{km2} points</0>.', { country: capital.country.name, km: formatDistance(last.km, units), km2: number(scoreFor(last.km)) }, <b />)}</p>
              <button key={index} className="btn primary" autoFocus onClick={next}>{results.length === asked.length ? t('See results') : t('Next capital')}</button>
            </div>
          ) : (
            <>
              <p>{pin ? t('You can still move your pin.') : t('Click the map to place your pin. Zoom in to be more exact.')}</p>
              <button className="btn primary" data-sound="lock" disabled={!pin} onClick={lock}>{pin ? t('Lock in guess') : t('Mark the map')}</button>
            </>
          )}
        </div>
      </div>
      <p className="dim challenge-note">{t('The closer your pin, the more points, up to {maxRoundScore} per capital. This game does not count for statistics or badges.', { maxRoundScore: number(MAX_ROUND_SCORE) })}</p>
    </Page>
  );
}
