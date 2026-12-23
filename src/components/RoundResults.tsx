import { useEffect, useMemo } from 'react';
import { formatDistance, placeName } from '../lib/format';
import { STREAK_DISTANCE_KM, type ModeInfo } from '../lib/gameEngine';
import { MAX_ROUND_SCORE } from '../lib/scoring';
import { play } from '../lib/sound';
import type { Country, Round, Settings } from '../types/game';
import { Confetti, CountUp } from './Flair';
import { ResultMap } from './ResultMap';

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
  const actual = countries.get(round.location!.country);
  const guessedCountry = round.guess?.country ? countries.get(round.guess.country) : undefined;
  const guessed = streak === 'continent' ? guessedCountry?.continent : guessedCountry?.name;
  const highlight = useMemo(() => {
    if (!actual) return undefined;
    if (streak === 'country') return [actual];
    if (streak === 'continent') return [...countries.values()].filter((c) => c.continent === actual.continent);
    return undefined;
  }, [actual, streak, countries]);

  useEffect(() => {
    const share = (round.score ?? 0) / MAX_ROUND_SCORE;
    if (streak) play(round.correct ? 'good' : 'miss');
    else play(share >= 0.9 ? 'great' : round.countryCorrect || share >= 0.5 ? 'good' : 'miss');
  }, [round, streak]);

  const place = placeName(round.location!, countries);
  const distance = round.distanceKm === null ? null : formatDistance(round.distanceKm, units);

  let headline: string;
  if (streak) headline = round.correct ? 'Caught it.' : round.guess ? 'Not this time.' : 'Time’s up.';
  else if (round.distanceKm === null) headline = 'Time’s up.';
  else if (round.distanceKm < 25) headline = 'Right there.';
  else headline = round.countryCorrect ? 'Right country.' : `${distance} off.`;

  return (
    <div className="results">
      <ResultMap rounds={rounds} highlight={highlight} besidePanel />
      {(streak ? round.correct : round.countryCorrect) && <Confetti />}
      <section className="reveal" aria-live="polite">
        <div className="reveal-score">
          <h2>{headline}</h2>
          {!streak && <p className="score"><CountUp to={round.score ?? 0} /></p>}
          {streak
            ? <p>
                {streak === 'distance' && distance && `${distance} away, ${round.correct ? 'inside' : 'outside'} the ${STREAK_DISTANCE_KM} km limit. `}
                {round.correct ? 'The streak goes on.' : 'The streak ends here.'}
              </p>
            : distance === null
              ? <p>No mark on the map, no points.</p>
              : !headline.includes(distance) && <p>Your guess was {distance} away.</p>}
        </div>
        <div className="reveal-body">
          <dl>
            <div><dt><i className="key key-actual" />{round.location!.video ? 'The city' : 'The street'}</dt><dd>{place}{streak === 'continent' && ` (${actual?.continent})`}</dd></div>
            {round.guess && <div><dt><i className="key key-guess" />Your guess</dt><dd>{guessed ?? 'Out at sea'}</dd></div>}
            {round.location!.video && (
              <div>
                <dt>Video by</dt>
                <dd><a href={`https://www.youtube.com/watch?v=${round.location!.id}`} target="_blank" rel="noreferrer">{round.location!.video.channel}</a></dd>
              </div>
            )}
          </dl>
          <button className="btn primary" autoFocus onClick={onNext}>{last ? 'See results' : 'Next street'}</button>
        </div>
      </section>
    </div>
  );
}
