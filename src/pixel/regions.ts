import type { City } from './cities';

export type Region = 'all' | 'europe' | 'asia' | 'americas' | 'africa' | 'oceania';
export const REGIONS: [Region, string][] = [['all', 'All cities'], ['europe', 'Europe'], ['asia', 'Asia'], ['americas', 'Americas'], ['africa', 'Africa'], ['oceania', 'Oceania']];

/** The cities of each part of the world by country, so that the home screen knows them without loading them. */
const EUROPE: Record<string, string> = {
  PT: 'lisbon porto funchal aveiro coimbra', ES: 'madrid barcelona seville bilbao valencia granada malaga cordoba', FR: 'paris marseille nice strasbourg lyon bordeaux toulouse', GB: 'london edinburgh glasgow liverpool belfast york', BE: 'brussels antwerp bruges ghent', NL: 'amsterdam rotterdam utrecht hague',
  DE: 'berlin hamburg frankfurt munich cologne dresden bremen leipzig nuremberg', CH: 'zurich bern lucerne geneva', AT: 'vienna salzburg graz', IT: 'rome venice naples florence palermo bologna milan turin verona genoa matera', CZ: 'prague krumlov brno', SK: 'bratislava', HU: 'budapest',
  PL: 'warsaw krakow gdansk wroclaw poznan', LT: 'vilnius kaunas', LV: 'riga', EE: 'tallinn', BY: 'minsk', UA: 'kyiv frankivsk lviv', RU: 'petersburg moscow',
  DK: 'copenhagen aarhus', SE: 'stockholm gothenburg', NO: 'oslo bergen longyearbyen tromso', FI: 'helsinki rovaniemi turku', RO: 'bucharest sibiu brasov', BG: 'sofia plovdiv', HR: 'zagreb split dubrovnik zadar', BA: 'sarajevo mostar',
  ME: 'podgorica kotor', RS: 'belgrade nis', MK: 'skopje ohrid', AL: 'tirana', GR: 'athens thessaloniki santorini rhodes', TR: 'istanbul ankara',
  CY: 'nicosia', GE: 'tbilisi', AM: 'yerevan', AZ: 'baku', IE: 'dublin galway cork', IS: 'reykjavik', SI: 'ljubljana', LU: 'luxembourg', MT: 'valletta', MD: 'chisinau', XK: 'pristina', FO: 'torshavn', MC: 'monaco', SM: 'sanmarino', AD: 'andorra', LI: 'vaduz',
};
const ASIA: Record<string, string> = {
  JP: 'tokyo osaka kyoto sapporo', KR: 'seoul busan', KP: 'pyongyang', CN: 'beijing shanghai guangzhou shenzhen hongkong xian harbin chengdu', TW: 'taipei',
  TH: 'bangkok chiangmai', VN: 'hanoi saigon hoian', KH: 'phnompenh siemreap', MY: 'kualalumpur penang', SG: 'singapore', ID: 'jakarta yogyakarta', PH: 'manila cebu',
  IN: 'mumbai delhi kolkata jaipur varanasi amritsar kochi', PK: 'karachi lahore', BD: 'dhaka', SA: 'riyadh', AE: 'dubai', JO: 'amman', LB: 'beirut',
  UZ: 'tashkent samarkand bukhara', NP: 'kathmandu', LK: 'colombo', MN: 'ulaanbaatar', OM: 'muscat', MM: 'yangon', LA: 'luangprabang', KZ: 'almaty', IR: 'isfahan', BT: 'thimphu', MO: 'macau', TM: 'ashgabat', MV: 'male', QA: 'doha', KG: 'bishkek',
};
const AMERICAS: Record<string, string> = {
  US: 'vegas newyork sanfrancisco neworleans chicago miami honolulu washington seattle boston nashville', CA: 'toronto montreal vancouver quebec', MX: 'mexicocity oaxaca', CU: 'havana',
  BR: 'rio saopaulo salvador brasilia', AR: 'buenosaires ushuaia', CL: 'santiago valparaiso', PE: 'lima cusco', BO: 'lapaz', CO: 'bogota medellin cartagena', UY: 'montevideo', GL: 'nuuk', EC: 'quito', GT: 'antigua', PA: 'panama', SR: 'paramaribo', CW: 'willemstad', PR: 'sanjuan', JM: 'kingston', BS: 'nassau', CR: 'sanjose',
};
const AFRICA: Record<string, string> = {
  EG: 'cairo luxor', MA: 'marrakesh fes chefchaouen', TN: 'tunis', SN: 'dakar', GH: 'accra', NG: 'lagos', KE: 'nairobi', ET: 'addis', TZ: 'zanzibar',
  ZA: 'capetown johannesburg', MG: 'antananarivo', DZ: 'algiers', UG: 'kampala', NA: 'windhoek', RW: 'kigali', CV: 'mindelo', MZ: 'maputo', MU: 'portlouis',
};
const OCEANIA: Record<string, string> = { AU: 'sydney melbourne', NZ: 'auckland wellington', FJ: 'suva', PF: 'papeete' };

export const PLACES: ReadonlyMap<string, { country: string; region: Region }> = new Map(([['europe', EUROPE], ['asia', ASIA], ['americas', AMERICAS], ['africa', AFRICA], ['oceania', OCEANIA]] as const).flatMap(([region, countries]) =>
  Object.entries(countries).flatMap(([country, ids]) => ids.split(' ').map((id) => [id, { country, region }] as const))));

export const isIn = (city: City, region: Region): boolean => region === 'all' || PLACES.get(city.id)?.region === region;
export const citiesIn = (region: Region): number => [...PLACES.values()].filter((p) => p.region === region).length;
/** The country code of the city with this id. */
export const cityCountry = (id: string): string | undefined => PLACES.get(id)?.country;
/** The country code, for the flag. */
export const countryOf = (city: City): string | undefined => cityCountry(city.id);
