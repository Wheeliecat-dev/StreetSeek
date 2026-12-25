import type { Round } from '../types/game';

interface Props {
  rounds: Pick<Round, 'locationId' | 'countryCorrect'>[];
  /** What had to be right. */
  goal?: string;
}

/** One mark per street: mint with the dot inside when the country was right. */
export function RoundRings({ rounds, goal = 'country' }: Props) {
  return (
    <ul className="rings">
      {rounds.map(({ locationId, countryCorrect }, i) => (
        <li key={locationId}>
          <svg viewBox="0 0 48 48" role="img" aria-label={`Street ${i + 1}: ${`${countryCorrect ? 'right' : 'wrong'} ${goal}`}`}>
            <circle className={countryCorrect ? 'ring-hit' : 'ring-miss'} cx="21" cy="21" r="16" />
            <circle className="ring-dot" cx={countryCorrect ? 27 : 40} cy={countryCorrect ? 25 : 40} r="5" />
          </svg>
        </li>
      ))}
    </ul>
  );
}
