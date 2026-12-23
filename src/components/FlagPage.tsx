import { useMemo, useState } from 'react';
import { flagUrl, sameFlag, states } from '../lib/quizzes';
import type { Country } from '../types/game';
import { NameQuiz } from './NameQuiz';

interface FlagProps {
  country: Country;
  shown: boolean;
  onLoad?: () => void;
  /** Takes over from the button to try again. */
  onError?: () => void;
}

export function Flag({ country, shown, onLoad, onError }: FlagProps) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="quiz-shape">
      {failed
        ? <p role="alert">This flag did not load. <button type="button" className="btn" onClick={() => setFailed(false)}>Try again</button></p>
        : <img src={flagUrl(country.code)} alt={shown ? `The flag of ${country.name}` : 'The flag of a country'} draggable={false} onLoad={onLoad} onError={onError ?? (() => setFailed(true))} />}
    </div>
  );
}

/** Ten flags to name. */
export function FlagPage({ countries }: { countries: Map<string, Country> }) {
  const pool = useMemo(() => states(countries.values()), [countries]);
  return (
    <NameQuiz
      quiz="flags" thing="flag" title="Whose flag is this?" countries={countries} pool={pool} accepts={sameFlag}
      note="Where two flags look the same, both countries count."
    >
      {(country, shown) => <Flag key={country.code} country={country} shown={shown} />}
    </NameQuiz>
  );
}
