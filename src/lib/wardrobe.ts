import { cityCountry } from '../pixel/regions';
import { PARTS, type Character } from './character';
import type { Country } from '../types/game';
import { t } from './language';
import type { PixelProgress } from './pixelProgress';

/** Something to wear that is earned by guessing right in Pixel Cities. */
export interface Garment {
  part: 'clothes' | 'hat';
  /** Its place in the list of that part. */
  option: number;
  name: string;
  country: string;
  /** Set when it takes this very city instead of any in the country. */
  city?: { id: string; name: string };
  region: string;
}

type Place = string | [city: string, name: string];
const from = (place: Place) => (typeof place === 'string' ? { country: place } : { country: cityCountry(place[0])!, city: { id: place[0], name: place[1] } });
const clothes = (name: (typeof PARTS.clothes)[number], place: Place) => ({ part: 'clothes' as const, option: PARTS.clothes.indexOf(name), name, ...from(place) });
const hat = (name: (typeof PARTS.hat)[number], place: Place) => ({ part: 'hat' as const, option: PARTS.hat.indexOf(name), name, ...from(place) });

/** Every region has one to three pieces, from a whole country or from one city. */
const REGIONS: Record<string, Omit<Garment, 'region'>[]> = {
  'Eastern Europe': [clothes('Vyshyvanka', 'UA'), hat('Ushanka', 'RU'), clothes('Cojoc', 'RO')],
  'Central Europe': [clothes('Kalocsa vest', 'HU')],
  'Poland': [hat('Kraków cap', 'PL'), hat('Lajkonik hat', ['krakow', 'Krakow']), clothes('Kashubian vest', ['gdansk', 'Gdansk'])],
  'Silesia': [hat('Dwarf cap', ['wroclaw', 'Wrocław'])],
  'The Baltics': [hat('Oak leaf crown', 'LV')],
  'Scandinavia': [clothes('Setesdal sweater', 'NO'), hat('Midsummer crown', 'SE'), hat('Sou’wester', ['gothenburg', 'Gothenburg'])],
  'Finland': [hat('Elf hat', ['rovaniemi', 'Rovaniemi'])],
  'The Arctic': [clothes('Faroese sweater', 'FO'), hat('Polar hood', ['longyearbyen', 'Longyearbyen'])],
  'Britain': [clothes('Guard’s tunic', ['london', 'London']), hat('Bearskin', ['london', 'London'])],
  'Scotland': [clothes('Kilt', ['edinburgh', 'Edinburgh']), hat('Traffic cone', ['glasgow', 'Glasgow'])],
  'Ireland': [clothes('Aran sweater', ['galway', 'Galway'])],
  'France': [hat('Beret', 'FR'), hat('Capeline', ['nice', 'Nice']), hat('Alsatian bow', ['strasbourg', 'Strasbourg'])],
  'The Low Countries': [hat('Volendam bonnet', 'NL'), clothes('Lace collar', ['bruges', 'Bruges'])],
  'Germany': [clothes('Lederhosen', 'DE'), hat('Jester’s cap', ['cologne', 'Cologne']), hat('Nutcracker hat', ['dresden', 'Dresden'])],
  'The Alps': [clothes('Edelweiss shirt', 'CH'), hat('Tyrolean hat', 'AT'), clothes('Dirndl', ['salzburg', 'Salzburg'])],
  'The Smallest Countries': [clothes('Carabinier’s tunic', 'MC'), hat('Guard’s kepi', 'SM'), hat('Barretina', 'AD')],
  'Spain': [clothes('Flamenco dress', 'ES'), hat('Cordobés hat', ['seville', 'Seville']), hat('Txapela', ['bilbao', 'Bilbao'])],
  'Valencia': [clothes('Fallera dress', ['valencia', 'Valencia'])],
  'Portugal': [hat('Campino cap', 'PT'), hat('Carapuça', ['funchal', 'Funchal'])],
  'Italy': [hat('Laurel wreath', ['rome', 'Rome']), hat('Florentine straw hat', ['florence', 'Florence']), hat('Coppola', ['palermo', 'Palermo'])],
  'Bologna': [hat('Goliard hat', ['bologna', 'Bologna'])],
  'Venice': [clothes('Gondolier shirt', ['venice', 'Venice']), hat('Gondolier hat', ['venice', 'Venice'])],
  'Croatia': [clothes('Cravat', 'HR'), hat('Dalmatian cap', ['split', 'Split'])],
  'The Balkans': [hat('Šajkača', 'RS'), hat('Qeleshe', 'AL'), hat('Kukeri mask', ['plovdiv', 'Plovdiv'])],
  'Greece and the Caucasus': [clothes('Fustanella', 'GR'), clothes('Chokha', 'GE')],
  'The Middle East': [clothes('Thobe', 'SA'), hat('Ghutra', 'SA'), hat('Kumma', 'OM')],
  'Central Asia': [clothes('Ikat chapan', 'UZ'), hat('Doppi', 'UZ'), clothes('Suzani coat', ['samarkand', 'Samarkand'])],
  'The Steppe and Iran': [hat('Kalpak', 'KZ'), hat('Telpek', 'TM'), hat('Felt hat', 'IR')],
  'India': [clothes('Sari', 'IN'), hat('Pagri', ['jaipur', 'Jaipur'])],
  'South Asia': [hat('Sindhi cap', 'PK'), hat('Dhaka topi', 'NP'), clothes('Gho', 'BT')],
  'The Maldives': [clothes('Libaas', 'MV')],
  'Mainland Southeast Asia': [clothes('Longyi', 'MM'), clothes('Sinh', 'LA'), clothes('Kebaya', ['penang', 'George Town'])],
  'Vietnam': [hat('Nón lá', 'VN'), clothes('Áo dài', ['hoian', 'Hội An'])],
  'Island Southeast Asia': [clothes('Batik shirt', 'ID'), clothes('Barong', 'PH'), hat('Blangkon', ['yogyakarta', 'Yogyakarta'])],
  'Japan': [clothes('Yukata', 'JP'), clothes('Shinsengumi haori', ['kyoto', 'Kyoto'])],
  'China and Korea': [clothes('Hanbok', 'KR'), clothes('Tang jacket', 'CN'), clothes('Terracotta armour', ['xian', 'Xi’an'])],
  'The United States': [hat('Cowboy hat', 'US'), clothes('Show jumpsuit', ['vegas', 'Las Vegas']), clothes('Aloha shirt', ['honolulu', 'Honolulu'])],
  'The American East Coast': [hat('Stovepipe hat', ['washington', 'Washington'])],
  'Canada': [clothes('Lumberjack shirt', 'CA'), hat('Red tuque', ['quebec', 'Quebec City'])],
  'Mexico and Central America': [hat('Sombrero', 'MX'), clothes('Huipil', 'GT'), clothes('Pollera', 'PA')],
  'The Caribbean': [clothes('Guayabera', 'CU'), clothes('Koto', 'SR')],
  'Colombia': [clothes('Palenquera dress', ['cartagena', 'Cartagena']), hat('Sombrero vueltiao', 'CO')],
  'The Andes': [clothes('Poncho', 'PE'), hat('Chullo', 'PE'), hat('Chola bowler', 'BO')],
  'Brazil and Chile': [clothes('Baiana dress', ['salvador', 'Salvador']), hat('Huaso hat', 'CL')],
  'Patagonia': [clothes('Prison stripes', ['ushuaia', 'Ushuaia'])],
  'North Africa': [clothes('Djellaba', 'MA'), hat('Fez', 'MA'), clothes('Karakou', 'DZ')],
  'Egypt': [hat('Nemes', ['luxor', 'Luxor'])],
  'West Africa': [clothes('Kente cloth', 'GH'), hat('Fila cap', 'NG'), hat('Carnival plumes', 'CV')],
  'East Africa': [clothes('Maasai shuka', 'KE'), hat('Kofia', 'TZ'), clothes('Gomesi', 'UG')],
  'Rwanda': [clothes('Umushanana', 'RW')],
  'Ethiopia': [clothes('Habesha kemis', 'ET')],
  'Southern Africa': [clothes('Shweshwe dress', 'ZA'), hat('Herero hat', 'NA')],
  'Oceania': [hat('Cork hat', 'AU'), clothes('Shearer’s singlet', 'NZ'), clothes('Zigzag sulu', 'FJ')],
};
export const WARDROBE: [region: string, garments: Garment[]][] = Object.entries(REGIONS).map(([region, list]) => [region, list.map((g) => ({ ...g, region }))]);
export const GARMENTS: Garment[] = WARDROBE.flatMap(([, list]) => list);

/** The garment behind an option of a part. Ordinary options have none, and are free for everybody. */
export const garmentOf = (part: string, option: number): Garment | undefined => GARMENTS.find((g) => g.part === part && g.option === option);

/** What a player has earned follows from the cities guessed right, so earlier progress counts too. */
export function earnedGarments({ cities }: Pick<PixelProgress, 'cities'>): Set<Garment> {
  const right = Object.keys(cities).filter((id) => cities[id].right);
  return new Set(GARMENTS.filter((g) => right.some((id) => (g.city ? id === g.city.id : cityCountry(id) === g.country))));
}

/** What it takes, as in "Guess Venice right". */
export const placeOf = (g: Garment, countries: Map<string, Country>): string => g.city?.name ?? countries.get(g.country)?.name ?? g.country;
export const howToEarn = (g: Garment, countries: Map<string, Country>): string => g.city
  ? t('guess {place} right in Pixel Cities', { place: placeOf(g, countries) })
  : t('guess a city in {place} right in Pixel Cities', { place: placeOf(g, countries) });

/** A model for showing a garment: the player's own character, or a plain one. */
export const wearing = (character: Character, { part, option }: Garment): Character => ({ ...character, [part]: option });
