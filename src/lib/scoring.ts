import countryScales from '../data/countryScales.json';
import type { GameRecord, ModeId } from '../types/game';
import { t } from './language';

export const MAX_ROUND_SCORE = 5000;
const SCALE_KM = 2000;
/** The most for one country, however large. */
const COUNTRY_SCALE_KM = 500;
/** By the size of the continent. */
const CONTINENT_SCALES: Partial<Record<ModeId, number>> = {
  europe: 500, 'south-america': 700, 'north-america': 800, africa: 900, asia: 1000, oceania: 1000,
};
/** On a small map, this part of the points is only for the last kilometres. */
const PRECISION_SCORE = 1000;
const PRECISION_KM = 25;
/** Nobody can mark the exact spot, so this close is perfect. The same as in the world game. */
const PERFECT_KM = 0.2;

export function scoreFor(distanceKm: number): number {
  return Math.round(MAX_ROUND_SCORE * Math.exp(-distanceKm / SCALE_KM));
}

/**
 * Points for a street. In One continent and One country everybody is close by the world's
 * standards, so there the points drop faster: the smaller the map, the faster.
 * Mirrored by the database function `points`.
 */
export function pointsFor(mode: ModeId, country: string, distanceKm: number): number {
  const scale = mode === 'country' ? (countryScales as Record<string, number>)[country] ?? COUNTRY_SCALE_KM : CONTINENT_SCALES[mode];
  if (!scale) return scoreFor(distanceKm);
  if (distanceKm <= PERFECT_KM) return MAX_ROUND_SCORE;
  return Math.round(
    (MAX_ROUND_SCORE - PRECISION_SCORE) * Math.exp(-distanceKm / scale)
    + PRECISION_SCORE * Math.exp(-distanceKm / Math.min(PRECISION_KM, scale)));
}

/** Gives games from before the points of a mode changed the points of today. */
export const rescored = (game: GameRecord): GameRecord => (game.mode !== 'europe' && game.mode !== 'country' ? game : {
  ...game, rounds: game.rounds.map((r) => ({ ...r, score: r.km === null ? 0 : pointsFor(game.mode, r.country, r.km) })),
});

export function rating(score: number, max: number): string {
  const share = score / max;
  if (share >= 0.95) return t('Basically a local');
  if (share >= 0.8) return t('Seasoned navigator');
  if (share >= 0.6) return t('Confident traveller');
  if (share >= 0.35) return t('Getting your bearings');
  return t('Happily lost');
}
