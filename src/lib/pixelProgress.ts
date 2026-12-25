import type { Region } from '../pixel/regions';
import type { Judged } from '../pixel/score.mjs';
import type { Unlock } from './achievements';

/** What this browser remembers of one city. */
export interface Visit {
  /** Guessed right at least once. */
  right: boolean;
  /** The most clues found in one visit. */
  clues: number;
  of: number;
  /** When the player was last there, in milliseconds. */
  last: number;
}
/** Pixel Cities is played in the browser, so its results stay there too. */
export interface PixelProgress {
  /** By the id of the city. */
  cities: Record<string, Visit>;
  /** Finished games, and the best score of one. */
  games: number;
  best: number;
  /** Right cities in a row until now, and the most ever. They go on from game to game. */
  run: number;
  bestRun: number;
  /** Right guesses without a single clue, and wrong cities in the right country. */
  blind: number;
  near: number;
  badges: Unlock[];
  region: Region;
}

const KEY = 'streetseek.pixel';
const EMPTY: PixelProgress = { cities: {}, games: 0, best: 0, run: 0, bestRun: 0, blind: 0, near: 0, badges: [], region: 'all' };

export function loadPixel(): PixelProgress {
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return EMPTY;
  }
}

/** Reads again first, because another tab may have saved something. */
function change(step: (old: PixelProgress) => Partial<PixelProgress>): void {
  const old = loadPixel();
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...old, ...step(old) }));
  } catch {
    // Storage may be full or blocked. The game still works without it.
  }
}

/** Saves a guess. Returns whether this is the first time the city was right. */
export function saveVisit(id: string, { right, near }: Judged, clues: number, of: number): boolean {
  const before = loadPixel().cities[id];
  change(({ cities, run, bestRun, ...old }) => ({
    cities: { ...cities, [id]: { right: right || Boolean(before?.right), clues: Math.max(clues, before?.clues ?? 0), of, last: Date.now() } },
    run: right ? run + 1 : 0,
    bestRun: right ? Math.max(bestRun, run + 1) : bestRun,
    blind: old.blind + Number(right && clues === 0),
    near: old.near + Number(!right && near === 'same'),
  }));
  return right && !before?.right;
}
export const savePixelGame = (score: number): void => change(({ games, best }) => ({ games: games + 1, best: Math.max(best, score) }));
export const savePixelBadges = (fresh: Unlock[]): void => change(({ badges }) => ({ badges: [...badges, ...fresh] }));
export const savePixelRegion = (region: Region): void => change(() => ({ region }));

export function clearPixel(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Blocked storage has nothing to erase.
  }
}

/** How many of the longest unseen cities to choose from when none are new. */
const OLDEST = 12;

/** Cities to pick from: new ones first, then those the player has not seen for the longest time. */
export function freshest<T extends { id: string }>(cities: T[]): T[] {
  const { cities: seen } = loadPixel();
  const unseen = cities.filter((c) => !seen[c.id]);
  return unseen.length ? unseen : cities.toSorted((a, b) => seen[a.id].last - seen[b.id].last).slice(0, OLDEST);
}
