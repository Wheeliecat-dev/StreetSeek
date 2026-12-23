import type { Country } from '../types/game';
import { outerRings } from './globe';

export const OUTLINES_PER_GAME = 10;

/** Smaller shapes are too rough in the border data to recognise. */
const MIN_POINTS = 20;
/** Not countries that anybody would name. */
const LEFT_OUT = new Set(['AQ', 'GS', 'TF', 'FK']);

/** Other names people use, next to the game's own and the browser's. */
const ALIASES: Record<string, string[]> = {
  BA: ['Bosnia'], CD: ['DR Congo', 'DRC', 'Congo Kinshasa', 'Zaire'], CG: ['Congo', 'Congo Brazzaville'],
  CI: ['Ivory Coast'], CZ: ['Czechia', 'Czech Republic'], GB: ['UK', 'Great Britain', 'Britain'], KP: ['North Korea'],
  KR: ['South Korea'], LA: ['Laos'], MK: ['Macedonia'], MM: ['Burma'], NL: ['Holland'], SZ: ['Swaziland'],
  TR: ['Turkiye'], AE: ['UAE', 'Emirates'], US: ['USA', 'US', 'America', 'United States of America'],
  CF: ['CAR'], VN: ['Viet Nam'],
};

/** Ignores capitals, accents, punctuation and "the". */
const plain = (name: string): string =>
  name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/&/g, ' and ')
    .replace(/[^a-z]+/g, ' ').replace(/\bthe\b/g, ' ').replace(/\s+/g, ' ').trim();

export const outlineCountries = (countries: Iterable<Country>): Country[] =>
  [...countries].filter((c) => !LEFT_OUT.has(c.code) && Math.max(...outerRings(c).map((r) => r.length)) >= MIN_POINTS);

/** Finds the country a player typed, among all countries. */
export function nameReader(countries: Iterable<Country>): (typed: string) => Country | undefined {
  const common = new Intl.DisplayNames('en', { type: 'region', fallback: 'none' });
  const all = [...countries];
  const byName = new Map<string, Country>();
  const add = (name: string | undefined, country: Country) => {
    const key = name && plain(name);
    if (key && !byName.has(key)) byName.set(key, country);
  };
  for (const c of all) add(c.name, c);
  for (const c of all) for (const alias of ALIASES[c.code] ?? []) add(alias, c);
  for (const c of all) add(common.of(c.code), c);
  return (typed) => byName.get(plain(typed));
}

export function drawOutlines(pool: Country[]): Country[] {
  const left = [...pool];
  return Array.from({ length: Math.min(OUTLINES_PER_GAME, left.length) }, () =>
    left.splice(Math.floor(Math.random() * left.length), 1)[0]);
}
