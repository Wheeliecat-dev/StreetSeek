import type { Region } from '../pixel/regions';
import type { Judged } from '../pixel/score.mjs';
import type { Unlock } from './achievements';

/** What is remembered of one city. */
export interface Visit {
  /** Guessed right at least once. */
  right: boolean;
  /** The clues found, in all visits together. */
  clues: number;
  of: number;
  /** Which ones, by id. Visits from before this was kept only have a number, the most in one visit. */
  seen?: string[];
  /** When the player was last there, in milliseconds. */
  last: number;
}
export interface PixelProgress {
  /** By the id of the city. */
  cities: Record<string, Visit>;
  /** Finished games, and the best score of one. */
  games: number;
  best: number;
  /** The best detective bonus of one game. */
  bonus?: number;
  /** Right cities in a row until now, and the most ever. They go on from game to game. */
  run: number;
  bestRun: number;
  /** Right guesses without a single clue, and wrong cities in the right country. */
  blind: number;
  near: number;
  badges: Unlock[];
}
/**
 * Progress that can be added to earlier progress. `lead` is the number of right
 * cities before the first miss, which lengthen the run that was going on.
 */
interface Part extends PixelProgress {
  lead: number;
  missed: boolean;
}
/** Progress on its way to the account. The id keeps the server from counting it twice. */
export interface Batch {
  id: string;
  progress: Part;
}

/**
 * Pixel Cities is played in the browser. For guests this key holds everything.
 * For signed-in players it holds only what is not in their account yet.
 */
const KEY = 'streetseek.pixel';
const BATCH = 'streetseek.pixel.batch';
const REGION = 'streetseek.pixel.region';
const EMPTY: Part = { cities: {}, games: 0, best: 0, bonus: 0, run: 0, bestRun: 0, blind: 0, near: 0, badges: [], lead: 0, missed: false };

/** The progress in the account, or null for guests and until it has loaded. */
let account: PixelProgress | null = null;
export const setPixelAccount = (progress: PixelProgress | null): void => {
  account = progress;
};

/** Puts later progress on top of earlier progress. The database function save_pixel does the same. */
export function merge(a: Part, b: Part): Part {
  const cities = { ...a.cities };
  for (const [id, visit] of Object.entries(b.cities)) {
    const old = cities[id];
    const seen = [...new Set([...old?.seen ?? [], ...visit.seen ?? []])].sort();
    cities[id] = {
      right: visit.right || Boolean(old?.right), clues: Math.max(old?.clues ?? 0, visit.clues, seen.length),
      of: old && visit.last < old.last ? old.of : visit.of, last: Math.max(old?.last ?? 0, visit.last), seen,
    };
  }
  const have = new Set(a.badges.map((u) => `${u.id}:${u.tier}`));
  return {
    cities,
    games: a.games + b.games,
    best: Math.max(a.best, b.best),
    bonus: Math.max(a.bonus ?? 0, b.bonus ?? 0),
    run: b.missed ? b.run : a.run + b.run,
    bestRun: Math.max(a.bestRun, b.bestRun, a.run + b.lead),
    lead: a.missed ? a.lead : a.lead + b.lead,
    missed: a.missed || b.missed,
    blind: a.blind + b.blind,
    near: a.near + b.near,
    badges: [...a.badges, ...b.badges.filter((u) => !have.has(`${u.id}:${u.tier}`))],
  };
}

export function read<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}
/** Returns whether it was saved. Storage may be full or blocked, and the game still works without it. */
export function write(key: string, value: unknown): boolean {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function loadPart(): Part {
  const saved = read<Partial<Part>>(KEY);
  // Saved before runs could be added up: that run stands on its own.
  return { ...EMPTY, missed: Object.keys(saved?.cities ?? {}).length > 0, ...saved };
}
const isEmpty = (p: Part) => !Object.keys(p.cities).length && !p.games && !p.badges.length;

/** Everything the player has, in the account and in this browser. */
export function loadPixel(): PixelProgress {
  return [account && { ...account, lead: 0, missed: true }, read<Batch>(BATCH)?.progress, loadPart()]
    .filter((p) => !!p).reduce(merge, EMPTY);
}

/** Reads again first, because another tab may have saved something. */
const add = (part: Partial<Part>): boolean => write(KEY, merge(loadPart(), { ...EMPTY, ...part }));

/** Saves a guess, with the ids of the clues that were found. Returns whether this is the first time the city was right. */
export function saveVisit(id: string, { right, near }: Pick<Judged, 'right' | 'near'>, seen: string[], of: number): boolean {
  const before = loadPixel().cities[id];
  const step = Number(right);
  add({
    cities: { [id]: { right, clues: seen.length, of, last: Date.now(), seen } },
    run: step, bestRun: step, lead: step, missed: !right,
    blind: Number(right && seen.length === 0), near: Number(!right && near === 'same'),
  });
  return right && !before?.right;
}
/** Saves clues that were found on a walk through a city from the collection. It is no guess, so the run goes on. */
export const saveSeen = (id: string, seen: string[], of: number): boolean =>
  add({ cities: { [id]: { right: false, clues: seen.length, of, last: Date.now(), seen } } });
export const savePixelGame = (score: number, bonus: number): boolean => add({ games: 1, best: score, bonus });
export const savePixelBadges = (badges: Unlock[]): boolean => add({ badges });

/** What to send to the account: first what may not have arrived, then what came after it. Null when there is nothing. */
export function takeBatch(): Batch | null {
  const waiting = read<Batch>(BATCH);
  if (waiting) return waiting;
  const progress = loadPart();
  if (isEmpty(progress)) return null;
  const batch = { id: crypto.randomUUID(), progress };
  if (!write(BATCH, batch)) return null;
  write(KEY, null);
  return batch;
}
/** The account has this batch now. */
export function dropBatch(id: string): void {
  if (read<Batch>(BATCH)?.id === id) write(BATCH, null);
}

export function clearPixel(): void {
  write(KEY, null);
  write(BATCH, null);
  write('streetseek.pixel.duel', null);
}

export const loadRegion = (): Region => read<Region>(REGION) ?? 'all';
export const saveRegion = (region: Region): boolean => write(REGION, region);
// The region used to be part of the progress.
const oldRegion = read<{ region?: Region }>(KEY)?.region;
if (oldRegion && !read(REGION)) saveRegion(oldRegion);

/** How many of the longest unseen cities to choose from when none are new. */
const OLDEST = 12;

/** Cities to pick from: new ones first, then those the player has not seen for the longest time. */
export function freshest<T extends { id: string }>(cities: T[]): T[] {
  const { cities: seen } = loadPixel();
  const unseen = cities.filter((c) => !seen[c.id]);
  return unseen.length ? unseen : cities.toSorted((a, b) => seen[a.id].last - seen[b.id].last).slice(0, OLDEST);
}
