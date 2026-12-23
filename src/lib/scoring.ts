export const MAX_ROUND_SCORE = 5000;
const SCALE_KM = 2000;

export function scoreFor(distanceKm: number): number {
  return Math.round(MAX_ROUND_SCORE * Math.exp(-distanceKm / SCALE_KM));
}

export function rating(score: number, max: number): string {
  const share = score / max;
  if (share >= 0.95) return 'Basically a local';
  if (share >= 0.8) return 'Seasoned navigator';
  if (share >= 0.6) return 'Confident traveller';
  if (share >= 0.35) return 'Getting your bearings';
  return 'Happily lost';
}
