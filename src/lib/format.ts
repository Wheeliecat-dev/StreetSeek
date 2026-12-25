import type { Country, GameLocation, Settings } from '../types/game';
import { LANGUAGE, t } from './language';

export function formatDistance(km: number, units: Settings['units']): string {
  const value = units === 'mi' ? km * 0.621371 : km;
  if (units === 'km' && km < 1) return t('{n} m', { n: Math.round(km * 1000) });
  const n = value.toLocaleString(LANGUAGE, { maximumFractionDigits: value < 10 ? 1 : 0 });
  return units === 'mi' ? t('{n} mi', { n }) : t('{n} km', { n });
}

export function placeName(location: GameLocation, countries: Map<string, Country>): string {
  const country = countries.get(location.country)?.name ?? location.country;
  if (location.videoBy && location.place && location.place !== country) return `${location.place}, ${country}`;
  return location.place && location.place !== country ? t('Near {place}, {country}', { place: location.place, country }) : country;
}

/** Text on a player's own colour stays readable on light and dark choices alike. */
export function inkOn(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 > 140 ? 'var(--night)' : 'var(--mist)';
}
