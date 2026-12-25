import { useMemo } from 'react';
import { t } from '../lib/language';
import { outlineCountries } from '../lib/outlines';
import type { Country } from '../types/game';
import { LandShape } from './HomeArt';
import { NameQuiz } from './NameQuiz';

export function Outline({ country, shown }: { country: Country; shown: boolean }) {
  const countries = useMemo(() => [country], [country]);
  return (
    <div className="quiz-shape" role="img" aria-label={shown ? t('The outline of {country}', { country: country.name }) : t('The outline of a country')}>
      <LandShape key={country.code} countries={countries} detail={400} />
    </div>
  );
}

/** Ten shapes to name, from the borders that are already loaded. */
export function OutlinePage({ countries }: { countries: Map<string, Country> }) {
  const pool = useMemo(() => outlineCountries(countries.values()), [countries]);
  return (
    <NameQuiz
      quiz="outlines" thing={t('Outline')} title={t('Which country is this?')} countries={countries} pool={pool}
      note={t('North is up. Faraway islands are left out, and shapes are not to scale.')}
    >
      {(country, shown) => <Outline country={country} shown={shown} />}
    </NameQuiz>
  );
}
