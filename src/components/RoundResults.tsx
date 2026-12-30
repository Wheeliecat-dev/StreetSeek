import { useEffect, useMemo } from 'react';
import { focusAtTop } from '../lib/focus';
import { formatDistance, placeName } from '../lib/format';
import { STREAK_DISTANCE_KM, type ModeInfo } from '../lib/gameEngine';
import { rich, t } from '../lib/language';
import { MAX_ROUND_SCORE } from '../lib/scoring';
import { play } from '../lib/sound';
import type { Country, Round, Settings } from '../types/game';
import { Confetti, CountUp } from './Flair';
import { ResultMap } from './ResultMap';
import { VideoCredit } from './VideoViewer';

interface Props {
  round: Round;
  mode: ModeInfo;
  last: boolean;
  countries: Map<string, Country>;
  units: Settings['units'];
  onNext: () => void;
}

export function RoundResults({ round, mode, last, countries, units, onNext }: Props) {
  const rounds = useMemo(() => [round], [round]);
  const { streak } = mode;
  /** In One country the country is always right, so only the distance says something. */
  const known = mode.id === 'country';
  const share = (round.score ?? 0) / MAX_ROUND_SCORE;
  const good = known ? share >= 0.5 : round.countryCorrect;
  const actual = countries.get(round.location!.country);
  const guessedCountry = round.guess?.country ? countries.get(round.guess.country) : undefined;
  const guessed = streak === 'continent' ? guessedCountry && t(guessedCountry.continent) : guessedCountry?.name;
  const highlight = useMemo(() => {
    if (!actual) return undefined;
    if (streak === 'country') return [actual];
    if (streak === 'continent') return [...countries.values()].filter((c) => c.continent === actual.continent);
    return undefined;
  }, [actual, streak, countries]);

  useEffect(() => {
    if (streak) play(round.correct ? 'good' : 'miss');
    else play(share >= 0.9 ? 'great' : good || share >= 0.5 ? 'good' : 'miss');
  }, [round, streak, share, good]);

  const place = placeName(round.location!, countries);
  const distance = round.distanceKm === null ? null : formatDistance(round.distanceKm, units);

  let headline: string;
  if (streak) headline = round.correct ? t('Caught it.') : round.guess ? t('Not this time.') : t('Time’s up.');
  else if (round.distanceKm === null) headline = t('Time’s up.');
  else if (known ? share >= 0.8 : round.distanceKm < 25) headline = t('Right there.');
  else headline = round.countryCorrect && !known ? t('Right country.') : t('{distance} off.', { distance });

  return (
    <div className="results">
      <ResultMap rounds={rounds} highlight={highlight} besidePanel />
      {(streak ? round.correct : good) && <Confetti />}
      <section className="reveal" aria-live="polite">
        <div className="reveal-score">
          <h2>{headline}</h2>
          {!streak && <p className="score"><CountUp to={round.score ?? 0} /></p>}
          {streak
            ? <p>
                {streak === 'distance' && distance && (round.correct
                  ? t('{distance} away, inside the {limit} km limit. ', { distance, limit: STREAK_DISTANCE_KM })
                  : t('{distance} away, outside the {limit} km limit. ', { distance, limit: STREAK_DISTANCE_KM }))}
                {round.correct ? t('The streak goes on.') : t('The streak ends here.')}
              </p>
            : distance === null
              ? <p>{t('No mark on the map, no points.')}</p>
              : !headline.includes(distance) && <p>{t('Your guess was {distance} away.', { distance })}</p>}
        </div>
        <div className="reveal-body">
          <dl>
            <div><dt><i className="key key-actual" />{mode.video ? t('The city') : mode.satellite ? t('The place') : t('The street')}</dt><dd>{place}{streak === 'continent' && actual && ` (${t(actual.continent)})`}</dd></div>
            {round.guess && !(known && round.countryCorrect) && <div><dt>{rich('<0/>Your guess', {}, <i className="key key-guess" />)}</dt><dd>{guessed ?? t('Out at sea')}</dd></div>}
            {mode.video && <div><dt>{t('Video by')}</dt><dd><VideoCredit place={round.location!} /></dd></div>}
          </dl>
          <button className="btn primary" ref={focusAtTop} onClick={onNext}>{last ? t('See results') : t('Next street')}</button>
        </div>
      </section>
    </div>
  );
}
