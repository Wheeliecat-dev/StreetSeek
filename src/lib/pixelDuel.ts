import { bonusOf } from '../pixel/bonus';
import type { Duel } from './duel';
import { loadPixel, read, savePixelGame, saveSeen, saveVisit, write } from './pixelProgress';
import { earnedGarments } from './wardrobe';

/** What a city in a duel gave, apart from the points of the duel. */
export interface Award {
  /** The first time that the player got this city right. */
  stamp: boolean;
  /** The names of the clothes that this guess earned. */
  garments: string[];
  /** The clues found before the guess, and the detective bonus for them. */
  found: number;
  of: number;
  bonus: number;
}
/** A city that this browser walked through in a duel. */
interface Walk {
  city: string;
  /** The ids of the clues, in the order in which they were found. */
  seen: string[];
  of: number;
  /** How many of them were found when the guess went out. Later ones only count for the collection. */
  atGuess?: number;
  award?: Award;
}
interface Walks {
  duel: string;
  rounds: Record<number, Walk>;
  /** The match has been counted as a game. */
  counted?: boolean;
}

/**
 * Only the latest duel. It survives a reload, so that a city never counts
 * twice, and a duel from the history that was not walked here counts for nothing.
 */
const KEY = 'streetseek.pixel.duel';
const load = (duel: string): Walks => {
  const saved = read<Walks>(KEY);
  return saved?.duel === duel ? saved : { duel, rounds: {} };
};

/** The clues already found in this round, for after a reload. */
export function cluesIn(duel: string, n: number, city: string): string[] {
  const walk = load(duel).rounds[n];
  return walk?.city === city ? walk.seen : [];
}
/** Remembers the clues of a round, also when there are none yet. */
export function saveWalk(duel: string, n: number, city: string, seen: string[], of: number): void {
  const walks = load(duel);
  const old = walks.rounds[n];
  if (old?.award) return;
  walks.rounds[n] = { ...(old?.city === city ? old : {}), city, seen, of };
  write(KEY, walks);
}
export function saveGuessed(duel: string, n: number): void {
  const walks = load(duel);
  const walk = walks.rounds[n];
  if (!walk || walk.award) return;
  walk.atGuess = walk.seen.length;
  write(KEY, walks);
}

/**
 * Puts the cities that are over in the collection, and a match that was played
 * to the end in the number of games. Everything counts once, however often this
 * is called. Returns what each round gave, and whether anything was new.
 */
export function awardDuel({ id, mode, rounds, status, ended, me }: Pick<Duel, 'id' | 'mode' | 'rounds' | 'status' | 'ended' | 'me'>): { awards: Record<number, Award>; fresh: boolean } {
  const awards: Record<number, Award> = {};
  if (mode !== 'pixel') return { awards, fresh: false };
  const walks = load(id);
  let fresh = false;
  for (const { n, location, locationId, mine } of rounds) {
    const walk = walks.rounds[n];
    if (!location || walk?.city !== locationId) continue;
    if (!walk.award) {
      const found = walk.seen.slice(0, walk.atGuess);
      const before = earnedGarments(loadPixel());
      // Without a guess the city was missed, as in a duel for points.
      const stamp = saveVisit(walk.city, { right: Boolean(mine?.correct), near: mine?.guess?.country === location.country ? 'same' : 'none' }, found, walk.of);
      if (walk.seen.length > found.length) saveSeen(walk.city, walk.seen, walk.of);
      const garments = [...earnedGarments(loadPixel())].filter((g) => !before.has(g)).map((g) => g.name);
      walk.award = { stamp, garments, found: found.length, of: walk.of, bonus: bonusOf(found.length, walk.of) };
      fresh = true;
    }
    awards[n] = walk.award;
  }
  const given = Object.values(awards);
  if (status === 'finished' && ended === 'played' && given.length && !walks.counted) {
    savePixelGame(me.total, given.reduce((sum, a) => sum + a.bonus, 0));
    walks.counted = true;
    fresh = true;
  }
  if (fresh) write(KEY, walks);
  return { awards, fresh };
}
