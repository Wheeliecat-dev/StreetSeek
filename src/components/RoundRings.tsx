import { t } from '../lib/language';
import type { Round } from '../types/game';

interface Props {
  rounds: Pick<Round, 'locationId' | 'countryCorrect'>[];
}

/** One mark per street: mint with the dot inside when the country was right. */
export function RoundRings({ rounds }: Props) {
  return (
    <ul className="rings">
      {rounds.map(({ locationId, countryCorrect }, i) => (
        <li key={locationId}>
          <svg viewBox="0 0 48 48" role="img" aria-label={`${i + 1}: ${countryCorrect ? t('right') : t('wrong')}`}>
            <circle className={countryCorrect ? 'ring-hit' : 'ring-miss'} cx="21" cy="21" r="16" />
            <circle className="ring-dot" cx={countryCorrect ? 27 : 40} cy={countryCorrect ? 25 : 40} r="5" />
          </svg>
        </li>
      ))}
    </ul>
  );
}
