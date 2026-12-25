import { t } from './language';
export const MAX_ROUND_SCORE = 5000;
const SCALE_KM = 2000;

export function scoreFor(distanceKm: number): number {
  return Math.round(MAX_ROUND_SCORE * Math.exp(-distanceKm / SCALE_KM));
}

export function rating(score: number, max: number): string {
  const share = score / max;
  if (share >= 0.95) return t('Basically a local');
  if (share >= 0.8) return t('Seasoned navigator');
  if (share >= 0.6) return t('Confident traveller');
  if (share >= 0.35) return t('Getting your bearings');
  return t('Happily lost');
}
