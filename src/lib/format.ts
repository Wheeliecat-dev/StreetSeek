import type { Country, GameLocation, Settings } from '../types/game';

export function formatDistance(km: number, units: Settings['units']): string {
  const value = units === 'mi' ? km * 0.621371 : km;
  if (units === 'km' && km < 1) return `${Math.round(km * 1000)} m`;
  return `${value.toLocaleString('en', { maximumFractionDigits: value < 10 ? 1 : 0 })} ${units}`;
}

export function placeName(location: GameLocation, countries: Map<string, Country>): string {
  const country = countries.get(location.country)?.name ?? location.country;
  if (location.videoBy && location.place && location.place !== country) return `${location.place}, ${country}`;
  return location.place && location.place !== country ? `Near ${location.place}, ${country}` : country;
}
