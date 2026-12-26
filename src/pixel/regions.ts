import type { City } from './cities';

export type Region = 'all' | 'europe' | 'asia' | 'americas' | 'africa' | 'oceania';
export const REGIONS: [Region, string][] = [['all', 'All cities'], ['europe', 'Europe'], ['asia', 'Asia'], ['americas', 'Americas'], ['africa', 'Africa'], ['oceania', 'Oceania']];

/** The cities of each part of the world by country, so that the home screen knows them without loading them. */
const EUROPE: Record<string, string> = {
  PT: 'lisbon porto funchal', ES: 'madrid barcelona seville bilbao', FR: 'paris marseille nice strasbourg', GB: 'london edinburgh', BE: 'brussels antwerp bruges', NL: 'amsterdam rotterdam',
  DE: 'berlin hamburg frankfurt munich cologne', CH: 'zurich bern', AT: 'vienna salzburg', IT: 'rome venice naples florence palermo', CZ: 'prague', SK: 'bratislava', HU: 'budapest',
  PL: 'warsaw krakow gdansk', LT: 'vilnius', LV: 'riga', EE: 'tallinn', BY: 'minsk', UA: 'kyiv frankivsk', RU: 'petersburg moscow',
  DK: 'copenhagen', SE: 'stockholm gothenburg', NO: 'oslo', FI: 'helsinki rovaniemi', RO: 'bucharest sibiu', BG: 'sofia plovdiv', HR: 'zagreb split', BA: 'sarajevo',
  ME: 'podgorica kotor', RS: 'belgrade nis', MK: 'skopje', AL: 'tirana', GR: 'athens thessaloniki', TR: 'istanbul ankara',
  CY: 'nicosia', GE: 'tbilisi', AM: 'yerevan', AZ: 'baku', IE: 'dublin galway', IS: 'reykjavik', SI: 'ljubljana', LU: 'luxembourg', MT: 'valletta', MD: 'chisinau', XK: 'pristina',
};
const ASIA: Record<string, string> = {
  JP: 'tokyo osaka kyoto', KR: 'seoul busan', KP: 'pyongyang', CN: 'beijing shanghai guangzhou shenzhen hongkong', TW: 'taipei',
  TH: 'bangkok', VN: 'hanoi saigon', KH: 'phnompenh', MY: 'kualalumpur', SG: 'singapore', ID: 'jakarta', PH: 'manila cebu',
  IN: 'mumbai delhi kolkata jaipur', PK: 'karachi', BD: 'dhaka', SA: 'riyadh', AE: 'dubai', JO: 'amman', LB: 'beirut',
  UZ: 'tashkent samarkand', NP: 'kathmandu', LK: 'colombo', MN: 'ulaanbaatar', OM: 'muscat', MM: 'yangon', LA: 'luangprabang',
};
const AMERICAS: Record<string, string> = {
  US: 'vegas newyork sanfrancisco neworleans chicago miami honolulu', CA: 'toronto montreal vancouver', MX: 'mexicocity', CU: 'havana',
  BR: 'rio saopaulo salvador', AR: 'buenosaires', CL: 'santiago', PE: 'lima cusco', BO: 'lapaz', CO: 'bogota medellin', UY: 'montevideo', GL: 'nuuk', EC: 'quito', GT: 'antigua', PA: 'panama',
};
const AFRICA: Record<string, string> = {
  EG: 'cairo', MA: 'marrakesh', TN: 'tunis', SN: 'dakar', GH: 'accra', NG: 'lagos', KE: 'nairobi', ET: 'addis', TZ: 'zanzibar',
  ZA: 'capetown johannesburg', MG: 'antananarivo', DZ: 'algiers', UG: 'kampala', NA: 'windhoek',
};
const OCEANIA: Record<string, string> = { AU: 'sydney melbourne', NZ: 'auckland wellington' };

export const PLACES: ReadonlyMap<string, { country: string; region: Region }> = new Map(([['europe', EUROPE], ['asia', ASIA], ['americas', AMERICAS], ['africa', AFRICA], ['oceania', OCEANIA]] as const).flatMap(([region, countries]) =>
  Object.entries(countries).flatMap(([country, ids]) => ids.split(' ').map((id) => [id, { country, region }] as const))));

export const isIn = (city: City, region: Region): boolean => region === 'all' || PLACES.get(city.id)?.region === region;
export const citiesIn = (region: Region): number => [...PLACES.values()].filter((p) => p.region === region).length;
/** The country code of the city with this id. */
export const cityCountry = (id: string): string | undefined => PLACES.get(id)?.country;
/** The country code, for the flag. */
export const countryOf = (city: City): string | undefined => cityCountry(city.id);
