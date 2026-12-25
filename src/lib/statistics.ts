import type { Country, GameRecord, RoundRecord } from '../types/game';
import { dayStreaks } from './achievements';
import { modeInfo, streakLength, totalScore } from './gameEngine';
import { t } from './language';

/** Rounds needed before a country or region counts as strong or weak. */
export const MIN_SAMPLE = 10;

const mean = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : null);
const median = (values: number[]) => {
  if (!values.length) return null;
  const sorted = values.toSorted((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};
const least = (values: number[]) => (values.length ? Math.min(...values) : null);
const most = (values: number[]) => (values.length ? Math.max(...values) : null);

export const PERIODS = [
  { days: 7, name: t('Last 7 days') }, { days: 30, name: t('Last 30 days') }, { days: 90, name: t('Last 90 days') },
  { days: 365, name: t('Last 12 months') }, { days: 0, name: t('All time') },
];

export function inPeriod(games: GameRecord[], days: number): GameRecord[] {
  const from = Date.now() - days * 86_400_000;
  return days ? games.filter((g) => Date.parse(g.at) >= from) : games;
}

export interface AreaStats {
  key: string;
  rounds: number;
  /** Rounds with a score, which is what averages are based on. */
  scored: number;
  average: number | null;
  best: number | null;
  worst: number | null;
  km: number | null;
  ms: number | null;
  /** Share of rounds in which the right country was named, 0 to 1. */
  accuracy: number;
}

export function byArea(games: GameRecord[], keyOf: (country: string) => string | undefined): AreaStats[] {
  const groups = Map.groupBy(games.flatMap((g) => g.rounds), (r) => keyOf(r.country));
  return [...groups].flatMap(([key, rounds]) => {
    if (!key) return [];
    const scores = rounds.flatMap((r) => r.score ?? []);
    return [{
      key,
      rounds: rounds.length,
      scored: scores.length,
      average: mean(scores), best: most(scores), worst: least(scores),
      km: mean(rounds.flatMap((r) => r.km ?? [])),
      ms: mean(rounds.map((r) => r.ms)),
      accuracy: rounds.filter((r) => r.guessCountry === r.country).length / rounds.length,
    }];
  }).sort((a, b) => b.rounds - a.rounds);
}

/** Best and worst area with enough rounds to mean something. */
export function strongestAndWeakest(areas: AreaStats[]): { strongest: AreaStats; weakest: AreaStats } | null {
  const solid = areas.filter((a) => a.scored >= MIN_SAMPLE).sort((a, b) => b.average! - a.average!);
  return solid.length >= 2 ? { strongest: solid[0], weakest: solid[solid.length - 1] } : null;
}

export function mostMissed(games: GameRecord[]): { country: string; missed: number }[] {
  const missed = games.flatMap((g) => g.rounds).filter((r) => r.guessCountry !== r.country);
  return [...Map.groupBy(missed, (r) => r.country)]
    .map(([country, rounds]) => ({ country, missed: rounds.length }))
    .sort((a, b) => b.missed - a.missed);
}

export function summarize(games: GameRecord[]) {
  const rounds = games.flatMap((g) => g.rounds);
  const full = games.filter((g) => g.finished && !modeInfo(g.mode).streak);
  const totals = full.map(totalScore);
  const guessed = rounds.filter((r) => r.km !== null || r.guessCountry !== null);
  const scores = rounds.flatMap((r) => r.score ?? []);
  const kms = rounds.flatMap((r) => r.km ?? []);
  const under = (seconds: number) => guessed.filter((r) => r.ms < seconds * 1000).length;
  const fastest = (test: (r: RoundRecord) => boolean) => least(guessed.filter(test).map((r) => r.ms));
  const streaks = games.filter((g) => modeInfo(g.mode).streak).map((g) => streakLength(g.rounds));
  const scoredSeconds = rounds.reduce((sum, r) => sum + (r.score === null ? 0 : r.ms / 1000), 0);
  return {
    games: games.length,
    completed: games.filter((g) => g.finished).length,
    abandoned: games.filter((g) => !g.finished).length,
    rounds: rounds.length,
    averageGame: mean(totals), medianGame: median(totals), bestGame: most(totals), worstGame: least(totals),
    averageRound: mean(scores), bestRound: most(scores), perfectRounds: scores.filter((s) => s === 5000).length,
    totalKm: kms.reduce((a, b) => a + b, 0), averageKm: mean(kms), closestKm: least(kms),
    averageMs: mean(guessed.map((r) => r.ms)), totalMs: rounds.reduce((sum, r) => sum + r.ms, 0),
    fastest: fastest(() => true), fastestCorrect: fastest((r) => r.guessCountry === r.country),
    fastestGood: fastest((r) => (r.score ?? 0) >= 4000),
    under5: under(5), under10: under(10), under30: under(30),
    pointsPerSecond: scoredSeconds ? scores.reduce((a, b) => a + b, 0) / scoredSeconds : null,
    bestStreak: most(streaks), averageStreak: mean(streaks),
    streakHits: streaks.reduce((a, b) => a + b, 0),
    days: dayStreaks(games),
    countryAccuracy: rounds.length ? rounds.filter((r) => r.guessCountry === r.country).length / rounds.length : null,
  };
}

export const nameOfCountry = (countries: Map<string, Country>, code: string): string => countries.get(code)?.name ?? code;
