import type { Country } from '../types/game';
import { neighboursOf } from './borders';
import { capitalsOf } from './capitals';
import { factsAbout } from './hints';

function whereabouts({ code, region }: Country): string {
  const place = region.startsWith('Seven seas') ? 'an ocean, far from any continent'
    : region === 'Australia and New Zealand' ? 'Oceania' : region === 'Caribbean' ? 'the Caribbean' : region;
  const count = neighboursOf(code).size;
  return `It lies in ${place} and ${count ? `has ${count} ${count === 1 ? 'neighbour' : 'neighbours'} on land` : 'has no neighbours on land'}.`;
}

/** What gives a country away, from hard to easy. */
export function cluesAbout(country: Country): string[] {
  const [capital] = capitalsOf(new Map([[country.code, country]]));
  return [...factsAbout(country.code), whereabouts(country), ...(capital ? [`Its capital is ${capital.city}.`] : [])];
}
