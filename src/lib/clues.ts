import type { Country } from '../types/game';
import { neighboursOf } from './borders';
import { capitalsOf } from './capitals';
import { factsAbout } from './hints';
import { t } from './language';

function whereabouts({ code, region }: Country): string {
  const place = region.startsWith('Seven seas') ? 'an ocean, far from any continent'
    : region === 'Australia and New Zealand' ? 'Oceania' : region === 'Caribbean' ? 'the Caribbean' : region;
  const count = neighboursOf(code).size;
  // One sentence per place, because many languages change the name after "in".
  const lies = t(`It lies in ${place}`);
  return count
    ? t('{lies} and has {count} {count|neighbour|neighbours} on land.', { lies, count })
    : t('{lies} and has no neighbours on land.', { lies });
}

/** What gives a country away, from hard to easy. */
export function cluesAbout(country: Country): string[] {
  const [capital] = capitalsOf(new Map([[country.code, country]]));
  return [...factsAbout(country.code), whereabouts(country), ...(capital ? [t('Its capital is {city}.', { city: t(capital.city) })] : [])];
}
