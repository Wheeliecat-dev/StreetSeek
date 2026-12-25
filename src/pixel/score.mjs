// Points of Pixel Cities. You guess a whole city, so the right city always gives everything, wherever it was clicked.
// Otherwise: points for the right country, or fewer for a neighbour of it, and points for being close.
import { neighboursOf } from '../lib/borders.ts';
import { distanceKm } from '../lib/geo.ts';

export const MAX = 5000, COUNTRY = 2000, NEIGHBOUR = 1000, CLOSE = 2000, SCALE_KM = 1000;
/** Neighbours with a bridge or tunnel instead of a border on land. */
const LINKS = ['DK SE', 'FR GB', 'BH SA', 'MY SG'];
const neighbours = (a, b) => neighboursOf(a).has(b) || LINKS.includes([a, b].sort().join(' '));

/**
 * guess and answer are cities of cities.json; no guess is null. km is from the middle of one to the middle of the other.
 * near says how the countries relate, and land gives the points for that.
 */
export function judge(guess, answer) {
  if (!guess) return { right: false, near: 'none', km: null, close: 0, land: 0, total: 0 };
  if (guess === answer) return { right: true, near: 'same', km: 0, close: 0, land: 0, total: MAX };
  const spot = ({ at: [lat, lng] }) => ({ lat, lng }), km = distanceKm(spot(guess), spot(answer));
  const near = guess.c === answer.c ? 'same' : neighbours(guess.c, answer.c) ? 'neighbour' : 'none';
  const land = { same: COUNTRY, neighbour: NEIGHBOUR, none: 0 }[near], close = Math.round(CLOSE * Math.exp(-km / SCALE_KM));
  return { right: false, near, km, close, land, total: land + close };
}
