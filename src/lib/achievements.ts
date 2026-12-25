import definitions from '../data/achievements.json';
import type { GameData, GameRecord, ModeId } from '../types/game';
import { modeInfo, ROUNDS_PER_GAME, streakLength, totalScore } from './gameEngine';
import { LANGUAGE, t } from './language';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
export type Category = 'explorer' | 'accuracy' | 'speed' | 'streak' | 'mastery' | 'unusual' | 'cities';
export type Icon = 'globe' | 'target' | 'bolt' | 'flame' | 'peak' | 'star';

interface Definition {
  id: string;
  name: string;
  description: string;
  category: Category;
  icon: Icon;
  metric: string;
  tiers: { goal: number | 'all' | 'allEurope'; rarity: Rarity }[];
  secret?: boolean;
}

export interface Achievement extends Omit<Definition, 'tiers'> {
  tiers: { goal: number; rarity: Rarity }[];
}

/** One earned tier. Tiers count from 1. */
export interface Unlock {
  id: string;
  tier: number;
  at: string;
}

export const RARITIES: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
export const CATEGORIES: Category[] = ['explorer', 'accuracy', 'speed', 'streak', 'mastery', 'unusual', 'cities'];
export const TIER_NAMES = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond'];

/** Facts about the location database that some achievements depend on. */
export interface World {
  continentOf: Map<string, string>;
  placesIn: Map<string, number>;
}

export function worldOf(data: GameData): World {
  const placesIn = new Map<string, number>();
  for (const l of data.locations) placesIn.set(l.country, (placesIn.get(l.country) ?? 0) + 1);
  return { placesIn, continentOf: new Map([...data.countries].map(([code, c]) => [code, c.continent])) };
}

export function achievementsFor(world: World): Achievement[] {
  const codes = [...world.placesIn.keys()];
  const goals = {
    all: codes.length,
    allEurope: codes.filter((c) => world.continentOf.get(c) === 'Europe').length,
  };
  return (definitions as Definition[]).map((d) => ({
    ...d, tiers: d.tiers.map((t) => ({ ...t, goal: typeof t.goal === 'number' ? t.goal : goals[t.goal] })),
  }));
}

export function describe(a: Achievement, tier: number): string {
  const { goal } = a.tiers[Math.min(tier, a.tiers.length) - 1];
  // Translations bring their own plurals. English leaves the number out when it is one.
  if (goal > 1 || LANGUAGE !== 'en') return t(a.description, { goal });
  return a.description
    .replace(', {goal} times', '').replace('{goal} rounds', 'a round').replace('{goal} countries', 'one country')
    .replace('{goal} cities', 'a city').replace('{goal} games', 'a game').replace('one country that have', 'one country that has');
}

const DAY = 86_400_000;

/** Longest and current run of consecutive UTC days on which a game was finished. */
export function dayStreaks(games: GameRecord[], today = Date.now()): { best: number; current: number } {
  const days = [...new Set(games.filter((g) => g.finished).map((g) => Math.floor(Date.parse(g.at) / DAY)))]
    .sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  days.forEach((day, i) => {
    run = i && day === days[i - 1] + 1 ? run + 1 : 1;
    best = Math.max(best, run);
  });
  const age = Math.floor(today / DAY) - (days.at(-1) ?? -Infinity);
  return { best, current: age <= 1 ? run : 0 };
}

/**
 * Everything achievements are measured by. The database function
 * `player_metrics` computes the same numbers for signed-in players, and
 * scripts/test-database.mjs checks that both agree.
 */
export function metricsOf(games: GameRecord[], world: World, home: string): Record<string, number> {
  const ordered = games.toSorted((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id));
  const rounds = ordered.flatMap((g) => g.rounds.map((r) => ({ ...r, mode: g.mode })));
  const count = (test: (r: (typeof rounds)[number]) => boolean) => rounds.filter(test).length;
  const within = (km: number) => count((r) => r.km !== null && r.km <= km);
  const quick = (score: number, ms: number) => count((r) => r.score !== null && r.score >= score && r.ms <= ms);
  const continent = (code: string | null) => (code ? world.continentOf.get(code) : undefined);

  const full = ordered.filter((g) => g.finished && !modeInfo(g.mode).streak);
  const totals = full.map(totalScore);
  let rolling = 0;
  for (let i = 20; i <= totals.length; i++) {
    const sum = totals.slice(i - 20, i).reduce((a, b) => a + b, 0);
    rolling = Math.max(rolling, Math.floor(sum / (20 * ROUNDS_PER_GAME)));
  }
  let run = 0;
  let perfectRun = 0;
  for (const r of rounds) {
    if (r.score === null) continue;
    run = r.score >= 4900 ? run + 1 : 0;
    perfectRun = Math.max(perfectRun, run);
  }
  const longest = (...modes: ModeId[]) =>
    Math.max(0, ...ordered.filter((g) => modes.includes(g.mode)).map((g) => streakLength(g.rounds)));

  const scored = rounds.filter((r) => r.score !== null);
  const masters = (group: typeof scored, size: number, average: number) =>
    group.length >= size && group.reduce((sum, r) => sum + r.score!, 0) / group.length >= average;
  const mastery = (...continents: string[]) =>
    Number(masters(scored.filter((r) => continents.includes(continent(r.country) ?? '')), 20, 4000));

  return {
    rounds: rounds.length,
    countries: new Set(rounds.map((r) => r.country)).size,
    continents: new Set(rounds.map((r) => continent(r.country))).size,
    europe_countries: new Set(rounds.map((r) => r.country).filter((c) => continent(c) === 'Europe')).size,
    hidden_gem: count((r) => (world.placesIn.get(r.country) ?? Infinity) <= 10),
    within_1000m: within(1),
    within_100m: within(0.1),
    within_10m: within(0.01),
    almost: count((r) => r.km !== null && r.km > 0.1 && r.km < 0.15),
    perfect_rounds: count((r) => r.score === 5000),
    best_game: Math.max(0, ...totals),
    rolling_20: rolling,
    frozen_4500: count((r) => r.mode === 'nmpz' && (r.score ?? 0) >= 4500),
    fast_30: count((r) => (r.km !== null || r.guessCountry !== null) && r.ms <= 30_000),
    panic: count((r) => (r.km !== null || r.guessCountry !== null) && r.ms <= 2000),
    quick_4000_15: quick(4000, 15_000),
    quick_4500_10: quick(4500, 10_000),
    quick_4000_5: quick(4000, 5000),
    quick_4500_5: quick(4500, 4999),
    speed_games: full.filter((g) => g.rounds.every((r) => r.km !== null)
      && g.rounds.reduce((sum, r) => sum + r.ms, 0) < 15_000 * g.rounds.length).length,
    best_streak: longest('streak', 'streak-europe'),
    best_continent_streak: longest('streak-continent'),
    best_distance_streak: longest('streak-distance'),
    perfect_run: perfectRun,
    day_streak: dayStreaks(ordered).best,
    lost: count((r) => r.km !== null && r.km > 5000),
    wrong_continent: count((r) => r.guessCountry !== null && continent(r.guessCountry) !== continent(r.country)),
    home_perfect: count((r) => r.country === home && r.score === 5000),
    mastery_europe: mastery('Europe'),
    mastery_asia: mastery('Asia'),
    mastery_americas: mastery('North America', 'South America'),
    mastery_africa: mastery('Africa'),
    mastery_oceania: mastery('Oceania'),
    country_master: [...Map.groupBy(scored, (r) => r.country).values()].filter((g) => masters(g, 10, 4500)).length,
  };
}

/** Tiers whose goal is met but that are not in `owned` yet. */
export function newUnlocks(all: Achievement[], metrics: Record<string, number>, owned: Unlock[]): Unlock[] {
  const have = new Set(owned.map((u) => `${u.id}:${u.tier}`));
  const at = new Date().toISOString();
  return all.flatMap((a) =>
    a.tiers.flatMap(({ goal }, i) =>
      metrics[a.metric] >= goal && !have.has(`${a.id}:${i + 1}`) ? [{ id: a.id, tier: i + 1, at }] : []));
}
