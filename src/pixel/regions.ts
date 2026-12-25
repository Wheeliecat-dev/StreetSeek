import type { City } from './cities';

export type Region = 'all' | 'europe' | 'asia';
export const REGIONS: [Region, string][] = [['all', 'All cities'], ['europe', 'Europe'], ['asia', 'Asia']];

/** The cities of each part of the world by country, so that the home screen knows them without loading them. */
const EUROPE: Record<string, string> = {
  PT: 'lisbon porto', ES: 'madrid barcelona', FR: 'paris', GB: 'london', BE: 'brussels antwerp', NL: 'amsterdam rotterdam',
  DE: 'berlin frankfurt munich', CH: 'zurich bern', AT: 'vienna', IT: 'rome', CZ: 'prague', SK: 'bratislava', HU: 'budapest',
  PL: 'warsaw', LT: 'vilnius', LV: 'riga', EE: 'tallinn', BY: 'minsk', UA: 'kyiv frankivsk', RU: 'petersburg moscow',
  DK: 'copenhagen', SE: 'stockholm', NO: 'oslo', FI: 'helsinki', RO: 'bucharest', BG: 'sofia', HR: 'zagreb', BA: 'sarajevo',
  ME: 'podgorica kotor', RS: 'belgrade nis', MK: 'skopje', AL: 'tirana', GR: 'athens thessaloniki', TR: 'istanbul ankara',
  CY: 'nicosia', GE: 'tbilisi',
};
const ASIA: Record<string, string> = {
  JP: 'tokyo osaka', KR: 'seoul busan', KP: 'pyongyang', CN: 'beijing shanghai guangzhou shenzhen hongkong', TW: 'taipei',
  TH: 'bangkok', VN: 'hanoi saigon', KH: 'phnompenh', MY: 'kualalumpur', SG: 'singapore', ID: 'jakarta', PH: 'manila cebu',
  IN: 'mumbai delhi kolkata', PK: 'karachi', BD: 'dhaka', SA: 'riyadh',
};
/** Too few for a choice of their own. */
const ELSEWHERE: Record<string, string> = { US: 'vegas' };

export const PLACES: ReadonlyMap<string, { country: string; region: Region }> = new Map(([['europe', EUROPE], ['asia', ASIA], ['all', ELSEWHERE]] as const).flatMap(([region, countries]) =>
  Object.entries(countries).flatMap(([country, ids]) => ids.split(' ').map((id) => [id, { country, region }] as const))));

export const isIn = (city: City, region: Region): boolean => region === 'all' || PLACES.get(city.id)?.region === region;
export const citiesIn = (region: Region): number => [...PLACES.values()].filter((p) => p.region === region).length;
/** The country code of the city with this id. */
export const cityCountry = (id: string): string | undefined => PLACES.get(id)?.country;
/** The country code, for the flag. */
export const countryOf = (city: City): string | undefined => cityCountry(city.id);
