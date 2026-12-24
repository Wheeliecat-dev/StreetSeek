import type { Country } from '../types/game';

/** Other names people use, next to the game's own and the browser's. */
const ALIASES: Record<string, string[]> = {
  AE: ['UAE', 'Emirates'], BA: ['Bosnia'], BY: ['Belorussia'], CD: ['DR Congo', 'DRC', 'Congo Kinshasa', 'Zaire'], CF: ['CAR'],
  CG: ['Congo', 'Congo Brazzaville'], CI: ['Ivory Coast'], CN: ["People's Republic of China", 'PRC'], CV: ['Cape Verde'],
  CZ: ['Czechia', 'Czech Republic'], FM: ['Micronesia'], GB: ['UK', 'Great Britain', 'Britain', 'England'],
  KP: ['North Korea', "Democratic People's Republic of Korea", 'DPRK'], KR: ['South Korea', 'ROK'], LA: ['Laos'], LK: ['Ceylon'],
  MK: ['Macedonia'], MM: ['Burma'], MO: ['Macau'], NL: ['Holland'], SZ: ['Swaziland', 'Eswatini'], TL: ['East Timor'], TR: ['Turkiye'],
  TW: ['Republic of China'], US: ['USA', 'US', 'America', 'United States of America'], VA: ['Holy See', 'Vatican City'], VN: ['Viet Nam'],
};

/** Ignores capitals, accents, punctuation and small words, and writes common abbreviations in full. */
const plain = (name: string): string =>
  name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[.'’](?=\S)/g, (m, i: number, all: string) => (m === '.' && /[a-z]{2}$/.test(all.slice(0, i)) ? ' ' : ''))
    .replace(/[^a-z]+/g, ' ').replace(/\b(the|of|and)\b/g, ' ')
    .replace(/\bst\b/g, 'saint').replace(/\bdem\b/g, 'democratic').replace(/\brep\b/g, 'republic').replace(/\bis\b/g, 'islands')
    .replace(/\s+/g, ' ').trim();

/** "Republic of", "Kingdom of" and so on, which only a few countries need. */
const TITLE = /^((islamic|federal|democratic|peoples|socialist|bolivarian|arab|plurinational|grand) )*(republic|kingdom|state|commonwealth|federation|duchy|principality|sultanate) /;

/** How many letters may be wrong in a name of this length. */
const slack = (length: number) => (length < 4 ? 0 : length < 8 ? 1 : 2);

/** Doubled letters, and y for i, are too easy to get wrong to count as typos. */
const rough = (name: string) => name.replace(/(.)\1+/g, '$1').replace(/y/g, 'i');

/** Letters to add, drop, change or swap to get from one name to the other. */
function typos(a: string, b: string): number {
  let before: number[] = [];
  let above = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(above[j] + 1, row[j - 1] + 1, above[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    [before, above] = [above, row];
  }
  return above[b.length];
}

/**
 * Finds the countries a player may mean. One country is a clear answer. More than one
 * is a tie, which only the player can settle. Names a little off are looked up in the pool.
 */
export function nameReader(countries: Iterable<Country>, pool: Iterable<Country>, languages: readonly string[] = []): (typed: string) => Country[] {
  const all = [...countries];
  const inPool = new Set(pool);
  const english = new Map<string, Country>();
  const other = new Map<string, Country>();
  const add = (names: Map<string, Country>, name: string | undefined, country: Country) => {
    const key = name && plain(name);
    if (key && !names.has(key)) names.set(key, country);
  };
  const named = (language: string) => new Intl.DisplayNames(language, { type: 'region', fallback: 'none' });
  const common = named('en');
  for (const c of all) add(english, c.name, c);
  for (const c of all) for (const alias of ALIASES[c.code] ?? []) add(english, alias, c);
  for (const c of all) add(english, common.of(c.code), c);
  // Names in the player's own languages count too, when spelled right.
  for (const language of languages) {
    const own = named(language);
    for (const c of all) add(other, own.of(c.code), c);
  }
  const likely = [...english].filter(([, c]) => inPool.has(c)).map(([name, country]) => ({ name, sound: rough(name), country }));

  return (typed) => {
    const text = plain(typed);
    if (!text) return [];
    const exact = english.get(text) ?? other.get(text) ?? english.get(text.replace(TITLE, ''));
    if (exact) return [exact];
    if (text.length < 4) return [];

    const found = new Set(likely.filter((l) => ` ${l.name}`.includes(` ${text}`)).map((l) => l.country));
    const sound = rough(text);
    let fewest = slack(text.length);
    let near: Country[] = [];
    for (const l of likely) {
      if (l.name.length < 4 || Math.abs(l.name.length - text.length) > fewest + 2) continue;
      const wrong = Math.min(typos(text, l.name), typos(sound, l.sound));
      if (wrong < fewest) near = [];
      if (wrong <= fewest) {
        fewest = wrong;
        near.push(l.country);
      }
    }
    return [...new Set([...near, ...found])];
  };
}
