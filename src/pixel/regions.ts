import type { City } from './cities';

export type Region = 'all' | 'europe' | 'asia' | 'americas' | 'africa' | 'oceania';
export const REGIONS: [Region, string][] = [['all', 'All cities'], ['europe', 'Europe'], ['asia', 'Asia'], ['americas', 'Americas'], ['africa', 'Africa'], ['oceania', 'Oceania']];

/** The cities of each part of the world by country, so that the home screen knows them without loading them. */
const EUROPE: Record<string, string> = {
  PT: 'lisbon porto funchal aveiro', ES: 'madrid barcelona seville bilbao valencia granada', FR: 'paris marseille nice strasbourg', GB: 'london edinburgh glasgow liverpool belfast', BE: 'brussels antwerp bruges', NL: 'amsterdam rotterdam utrecht',
  DE: 'berlin hamburg frankfurt munich cologne dresden bremen', CH: 'zurich bern lucerne', AT: 'vienna salzburg', IT: 'rome venice naples florence palermo bologna milan', CZ: 'prague krumlov', SK: 'bratislava', HU: 'budapest',
  PL: 'warsaw krakow gdansk wroclaw', LT: 'vilnius', LV: 'riga', EE: 'tallinn', BY: 'minsk', UA: 'kyiv frankivsk lviv', RU: 'petersburg moscow',
  DK: 'copenhagen', SE: 'stockholm gothenburg', NO: 'oslo bergen longyearbyen', FI: 'helsinki rovaniemi', RO: 'bucharest sibiu', BG: 'sofia plovdiv', HR: 'zagreb split dubrovnik', BA: 'sarajevo mostar',
  ME: 'podgorica kotor', RS: 'belgrade nis', MK: 'skopje', AL: 'tirana', GR: 'athens thessaloniki santorini', TR: 'istanbul ankara',
  CY: 'nicosia', GE: 'tbilisi', AM: 'yerevan', AZ: 'baku', IE: 'dublin galway', IS: 'reykjavik', SI: 'ljubljana', LU: 'luxembourg', MT: 'valletta', MD: 'chisinau', XK: 'pristina', FO: 'torshavn', MC: 'monaco', SM: 'sanmarino', AD: 'andorra', LI: 'vaduz',
};
const ASIA: Record<string, string> = {
  JP: 'tokyo osaka kyoto', KR: 'seoul busan', KP: 'pyongyang', CN: 'beijing shanghai guangzhou shenzhen hongkong xian', TW: 'taipei',
  TH: 'bangkok', VN: 'hanoi saigon hoian', KH: 'phnompenh', MY: 'kualalumpur penang', SG: 'singapore', ID: 'jakarta yogyakarta', PH: 'manila cebu',
  IN: 'mumbai delhi kolkata jaipur varanasi', PK: 'karachi lahore', BD: 'dhaka', SA: 'riyadh', AE: 'dubai', JO: 'amman', LB: 'beirut',
  UZ: 'tashkent samarkand', NP: 'kathmandu', LK: 'colombo', MN: 'ulaanbaatar', OM: 'muscat', MM: 'yangon', LA: 'luangprabang', KZ: 'almaty', IR: 'isfahan', BT: 'thimphu', MO: 'macau', TM: 'ashgabat', MV: 'male',
};
const AMERICAS: Record<string, string> = {
  US: 'vegas newyork sanfrancisco neworleans chicago miami honolulu washington seattle', CA: 'toronto montreal vancouver quebec', MX: 'mexicocity', CU: 'havana',
  BR: 'rio saopaulo salvador', AR: 'buenosaires ushuaia', CL: 'santiago valparaiso', PE: 'lima cusco', BO: 'lapaz', CO: 'bogota medellin cartagena', UY: 'montevideo', GL: 'nuuk', EC: 'quito', GT: 'antigua', PA: 'panama', SR: 'paramaribo', CW: 'willemstad',
};
const AFRICA: Record<string, string> = {
  EG: 'cairo luxor', MA: 'marrakesh fes', TN: 'tunis', SN: 'dakar', GH: 'accra', NG: 'lagos', KE: 'nairobi', ET: 'addis', TZ: 'zanzibar',
  ZA: 'capetown johannesburg', MG: 'antananarivo', DZ: 'algiers', UG: 'kampala', NA: 'windhoek', RW: 'kigali', CV: 'mindelo',
};
const OCEANIA: Record<string, string> = { AU: 'sydney melbourne', NZ: 'auckland wellington', FJ: 'suva' };

export const PLACES: ReadonlyMap<string, { country: string; region: Region }> = new Map(([['europe', EUROPE], ['asia', ASIA], ['americas', AMERICAS], ['africa', AFRICA], ['oceania', OCEANIA]] as const).flatMap(([region, countries]) =>
  Object.entries(countries).flatMap(([country, ids]) => ids.split(' ').map((id) => [id, { country, region }] as const))));

export const isIn = (city: City, region: Region): boolean => region === 'all' || PLACES.get(city.id)?.region === region;
export const citiesIn = (region: Region): number => [...PLACES.values()].filter((p) => p.region === region).length;
/** The country code of the city with this id. */
export const cityCountry = (id: string): string | undefined => PLACES.get(id)?.country;
/** The country code, for the flag. */
export const countryOf = (city: City): string | undefined => cityCountry(city.id);
