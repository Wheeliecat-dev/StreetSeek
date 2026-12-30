import { CITIES, type City } from '../pixel/cities';
import { MAX_SCORE, square } from './challenge';
import { ROUNDS_PER_GAME } from './gameEngine';
import { LANGUAGE, t } from './language';

/** Somebody else's finished game of Pixel Cities, to play again in the same cities. */
export interface PixelChallenge {
  cities: City[];
  score: number;
}

/**
 * Stands for a city in a link, because its id would give the answer away. Made from the id (FNV-1a),
 * so links keep working when cities are added or change places, but not when an id changes.
 */
function codeOf({ id }: City): string {
  let hash = 0x811c9dc5;
  for (const letter of id) hash = Math.imul(hash ^ letter.charCodeAt(0), 0x01000193);
  return (hash >>> 0).toString(36);
}

/** "/pixel-cities#/pixel-cities/1k2j3h.x81ab2.../18432". Chats read the part before the hash for their preview. */
export const pixelChallengeLink = (cities: City[], score: number): string =>
  `${location.origin}${import.meta.env.BASE_URL}pixel-cities#/pixel-cities/${cities.map(codeOf).join('.')}/${score}`;

/** null when the link is damaged, or a city is no longer in the game. */
export function readPixelChallenge([codes = '', points = '']: string[]): PixelChallenge | null {
  const score = Number(points);
  if (!/^\d+$/.test(points) || score > MAX_SCORE) return null;
  const wanted = codes.split('.');
  if (wanted.length !== ROUNDS_PER_GAME || new Set(wanted).size !== wanted.length) return null;
  const byCode = new Map(CITIES.map((c) => [codeOf(c), c]));
  const cities = wanted.flatMap((code) => byCode.get(code) ?? []);
  return cities.length === wanted.length ? { cities, score } : null;
}

/** The result without the cities, so it is safe to post. The link is separate. */
export function pixelShareText(points: number[], found: number, clues: number): string {
  const value = points.reduce((sum, p) => sum + p, 0);
  const result = `${t('{value} of {goal}', { value, goal: MAX_SCORE })}\n${points.map(square).join('')}\n🔍 ${found.toLocaleString(LANGUAGE)}/${clues.toLocaleString(LANGUAGE)}`;
  return t('StreetSeek: {title}\n{result}\nCan you beat me on the same places?', { title: t('Pixel Cities'), result });
}
