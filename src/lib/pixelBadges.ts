import { cityCountry, citiesIn, PLACES } from '../pixel/regions';
import { newUnlocks, type Achievement, type Icon, type Rarity, type Unlock } from './achievements';
import { loadPixel, savePixelBadges, type PixelProgress } from './pixelProgress';
import { earnedGarments, GARMENTS } from './wardrobe';

const COUNTRIES = new Set([...PLACES.keys()].map(cityCountry)).size;

/** The cities of every country that has more than one, by country. */
const FAMILIES = [...Map.groupBy(PLACES.keys(), (id) => cityCountry(id)!).values()].filter((ids) => ids.length > 1);

/** Cities that once were the capital of their country, or of what stood there before it. */
const OLD_CAPITALS = ['kyoto', 'krakow', 'florence', 'yangon', 'antigua', 'samarkand', 'rio', 'salvador', 'petersburg', 'istanbul', 'lagos', 'karachi', 'kolkata', 'cusco', 'marrakesh', 'auckland', 'newyork', 'palermo', 'luangprabang', 'granada', 'xian', 'isfahan', 'lahore', 'almaty', 'yogyakarta', 'fes', 'luxor',
  'turin', 'coimbra', 'cordoba', 'kaunas', 'turku', 'ohrid', 'bukhara', 'chiangmai', 'siemreap', 'chengdu'];

/** Cities in the smallest countries of the game. */
const TINY = ['monaco', 'sanmarino', 'vaduz', 'andorra', 'male'];

/** Cities on warm islands. */
const ISLANDS = ['santorini', 'rhodes', 'palermo', 'valletta', 'nicosia', 'funchal', 'mindelo', 'zanzibar', 'portlouis', 'male', 'honolulu', 'papeete', 'suva',
  'havana', 'willemstad', 'nassau', 'sanjuan', 'kingston'];

const badge = (
  id: string, name: string, description: string, icon: Icon, metric: string, tiers: [goal: number, rarity: Rarity][], secret = false,
): Achievement => ({
  id: `pixel-${id}`, name, description, category: 'cities', icon, metric: `pixel_${metric}`, secret,
  tiers: tiers.map(([goal, rarity]) => ({ goal, rarity })),
});

/**
 * The badges of Pixel Cities. The browser awards them, because the game runs
 * there, and the account only stores them. Nobody can verify them, so they give
 * no XP. They are not in achievements.json, because their goals follow the
 * cities. After a change here, load the database seed again (see README).
 */
export const PIXEL_BADGES: Achievement[] = [
  badge('stamps', 'Stamp Collector', 'Guess {goal} cities right in Pixel Cities', 'globe', 'cities',
    [[1, 'common'], [10, 'uncommon'], [25, 'rare'], [50, 'epic'], [PLACES.size, 'legendary']]),
  badge('europe', 'Grand Tour', 'Guess {goal} pixel cities in Europe right', 'globe', 'europe',
    [[5, 'common'], [20, 'rare'], [citiesIn('europe'), 'epic']]),
  badge('asia', 'Silk Road', 'Guess {goal} pixel cities in Asia right', 'globe', 'asia',
    [[5, 'common'], [12, 'rare'], [citiesIn('asia'), 'epic']]),
  badge('americas', 'New World', 'Guess {goal} pixel cities in the Americas right', 'globe', 'americas',
    [[4, 'common'], [10, 'rare'], [citiesIn('americas'), 'epic']]),
  badge('africa', 'Cape to Cairo', 'Guess {goal} pixel cities in Africa right', 'globe', 'africa',
    [[3, 'common'], [7, 'rare'], [citiesIn('africa'), 'epic']]),
  badge('oceania', 'Down Under', 'Guess all {goal} pixel cities in Oceania right', 'globe', 'oceania', [[citiesIn('oceania'), 'rare']]),
  badge('countries', 'Passport Stamps', 'Guess pixel cities right in {goal} different countries', 'globe', 'countries',
    [[5, 'common'], [20, 'uncommon'], [45, 'rare'], [COUNTRIES, 'legendary']]),
  badge('old-capitals', 'Crown Jewels', 'Guess {goal} pixel cities right that once were a capital', 'peak', 'old_capitals',
    [[3, 'uncommon'], [8, 'rare'], [OLD_CAPITALS.length, 'epic']]),
  badge('tiny', 'Small World', 'Guess {goal} pixel cities in the smallest countries right', 'globe', 'tiny',
    [[1, 'common'], [3, 'uncommon'], [TINY.length, 'rare']]),
  badge('islands', 'Island Hopper', 'Guess {goal} pixel cities on warm islands right', 'globe', 'islands',
    [[2, 'common'], [7, 'uncommon'], [ISLANDS.length, 'rare']]),
  badge('wardrobe', 'Dressed for the Trip', 'Earn {goal} clothes and hats in Pixel Cities', 'star', 'wardrobe',
    [[3, 'common'], [12, 'uncommon'], [30, 'rare'], [GARMENTS.length, 'legendary']]),
  badge('twins', 'Twin Cities', 'Get every city right in {goal} countries that have two or more pixel cities', 'peak', 'families',
    [[1, 'uncommon'], [6, 'rare'], [FAMILIES.length, 'epic']]),
  badge('clues', 'Sharp Eyes', 'Find {goal} different clues in Pixel Cities', 'star', 'clues',
    [[10, 'common'], [100, 'uncommon'], [300, 'rare'], [600, 'epic']]),
  badge('every-clue', 'No Stone Unturned', 'Find every clue in {goal} cities, in one visit or more', 'star', 'complete',
    [[1, 'uncommon'], [10, 'rare'], [30, 'epic']]),
  badge('games', 'Pixel Pedestrian', 'Finish {goal} games of Pixel Cities', 'globe', 'games',
    [[1, 'common'], [10, 'uncommon'], [50, 'rare']]),
  badge('score', 'City Slicker', 'Score {goal} in a game of Pixel Cities', 'target', 'best',
    [[10_000, 'common'], [15_000, 'uncommon'], [20_000, 'rare']]),
  badge('perfect', 'Local Guide', 'Get all five cities right in a game of Pixel Cities', 'target', 'best', [[25_000, 'legendary']]),
  badge('run', 'Street Smart', 'Guess {goal} pixel cities right in a row', 'flame', 'run',
    [[2, 'common'], [4, 'uncommon'], [8, 'rare'], [15, 'epic']]),
  badge('gut', 'Gut Feeling', 'Guess a pixel city right without finding a clue, {goal} times', 'bolt', 'blind',
    [[1, 'uncommon'], [5, 'rare'], [20, 'epic']]),
  badge('near', 'Wrong Stop', 'Pick the wrong city in the right country, {goal} times', 'star', 'near',
    [[1, 'common'], [10, 'uncommon']]),
  badge('vegas', 'Jackpot', 'Guess the pixel city of Las Vegas right', 'star', 'vegas', [[1, 'rare']], true),
  badge('rovaniemi', 'On the Nice List', 'Guess the pixel city of Rovaniemi right', 'star', 'rovaniemi', [[1, 'rare']], true),
  badge('honolulu', 'Hang Loose', 'Guess the pixel city of Honolulu right', 'star', 'honolulu', [[1, 'rare']], true),
  badge('salzburg', 'Rock Me Amadeus', 'Guess the pixel city of Salzburg right', 'star', 'salzburg', [[1, 'rare']], true),
  badge('panama', 'Shortcut', 'Guess the pixel city of Panama City right', 'star', 'panama', [[1, 'rare']], true),
  badge('ushuaia', 'End of the World', 'Guess the pixel city of Ushuaia right', 'star', 'ushuaia', [[1, 'rare']], true),
  badge('longyearbyen', 'Polar Bear Country', 'Guess the pixel city of Longyearbyen right', 'star', 'longyearbyen', [[1, 'rare']], true),
  badge('glasgow', 'Conehead', 'Guess the pixel city of Glasgow right', 'star', 'glasgow', [[1, 'rare']], true),
  badge('brasov', 'Fang Club', 'Guess the pixel city of Brașov right', 'star', 'brasov', [[1, 'rare']], true),
  badge('verona', 'Star-Crossed', 'Guess the pixel city of Verona right', 'star', 'verona', [[1, 'rare']], true),
  badge('chengdu', 'Pandamonium', 'Guess the pixel city of Chengdu right', 'star', 'chengdu', [[1, 'rare']], true),
  badge('harbin', 'Ice Breaker', 'Guess the pixel city of Harbin right', 'star', 'harbin', [[1, 'rare']], true),
];

export function pixelMetrics({ cities, games, best, bestRun, blind, near }: PixelProgress): Record<string, number> {
  const visits = Object.entries(cities).filter(([id]) => PLACES.has(id));
  const right = new Set(visits.filter(([, v]) => v.right).map(([id]) => id));
  const inRegion = (region: string) => [...right].filter((id) => PLACES.get(id)!.region === region).length;
  return {
    pixel_cities: right.size,
    pixel_europe: inRegion('europe'),
    pixel_asia: inRegion('asia'),
    pixel_americas: inRegion('americas'),
    pixel_africa: inRegion('africa'),
    pixel_oceania: inRegion('oceania'),
    pixel_countries: new Set([...right].map(cityCountry)).size,
    pixel_old_capitals: OLD_CAPITALS.filter((id) => right.has(id)).length,
    pixel_tiny: TINY.filter((id) => right.has(id)).length,
    pixel_islands: ISLANDS.filter((id) => right.has(id)).length,
    pixel_wardrobe: earnedGarments({ cities }).size,
    pixel_families: FAMILIES.filter((ids) => ids.every((id) => right.has(id))).length,
    pixel_clues: visits.reduce((sum, [, v]) => sum + v.clues, 0),
    pixel_complete: visits.filter(([, v]) => v.of > 0 && v.clues >= v.of).length,
    pixel_games: games,
    pixel_best: best,
    pixel_run: bestRun,
    pixel_blind: blind,
    pixel_near: near,
    pixel_vegas: Number(right.has('vegas')),
    pixel_rovaniemi: Number(right.has('rovaniemi')),
    pixel_honolulu: Number(right.has('honolulu')),
    pixel_salzburg: Number(right.has('salzburg')),
    pixel_panama: Number(right.has('panama')),
    pixel_ushuaia: Number(right.has('ushuaia')),
    pixel_longyearbyen: Number(right.has('longyearbyen')),
    pixel_glasgow: Number(right.has('glasgow')),
    pixel_brasov: Number(right.has('brasov')),
    pixel_verona: Number(right.has('verona')),
    pixel_chengdu: Number(right.has('chengdu')),
    pixel_harbin: Number(right.has('harbin')),
  };
}

/** Saves the badges that the progress has earned by now, and returns the new ones. */
export function awardPixel(): Unlock[] {
  const progress = loadPixel();
  const fresh = newUnlocks(PIXEL_BADGES, pixelMetrics(progress), progress.badges);
  if (fresh.length) savePixelBadges(fresh);
  return fresh;
}
