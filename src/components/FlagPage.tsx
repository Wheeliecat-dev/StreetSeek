import { useMemo, useState } from 'react';
import { rich, t } from '../lib/language';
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
        ? <p role="alert">{rich('This flag did not load. <0>Try again</0>', {}, <button type="button" className="btn" onClick={() => setFailed(false)} />)}</p>
        : <img src={flagUrl(country.code)} alt={shown ? t('The flag of {country}', { country: country.name }) : t('The flag of a country')} draggable={false} onLoad={onLoad} onError={onError ?? (() => setFailed(true))} />}
    </div>
  );
}

/** Ten flags to name. */
export function FlagPage({ countries }: { countries: Map<string, Country> }) {
  const pool = useMemo(() => states(countries.values()), [countries]);
  return (
    <NameQuiz
      quiz="flags" thing={t('Flag')} title={t('Whose flag is this?')} countries={countries} pool={pool} accepts={sameFlag}
      note={t('Where two flags look the same, both countries count.')}
    >
      {(country, shown) => <Flag key={country.code} country={country} shown={shown} />}
    </NameQuiz>
  );
}
