import type { MapCity } from './map.mjs';

export interface Judged {
  right: boolean;
  /** How the country of the guess relates to the right one. */
  near: 'same' | 'neighbour' | 'none';
  km: number | null;
  /** Points for being close, points for the country, and both together. */
  close: number;
  land: number;
  total: number;
}
export function judge(guess: MapCity | null, answer: MapCity): Judged;
