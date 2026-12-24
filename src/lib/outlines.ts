import type { Country } from '../types/game';
import { outerRings } from './globe';

/** Smaller shapes are too rough in the border data to recognise. */
const MIN_POINTS = 20;
/** Not countries that anybody would name. */
const LEFT_OUT = new Set(['AQ', 'GS', 'TF', 'FK']);

export const outlineCountries = (countries: Iterable<Country>): Country[] =>
  [...countries].filter((c) => !LEFT_OUT.has(c.code) && Math.max(...outerRings(c).map((r) => r.length)) >= MIN_POINTS);
