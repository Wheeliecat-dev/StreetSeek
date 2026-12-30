import type { Game, GameConfig, GameData, GameLocation } from '../types/game';
import { MODES, ROUNDS_PER_GAME, gameScore, locationsFor, modeInfo, type ModeInfo } from './gameEngine';
import { dayName } from './daily';
import { LANGUAGE, t } from './language';
import { MAX_ROUND_SCORE } from './scoring';

/** The start of an id is enough to find a place, and keeps links short. */
const CODE_LENGTH = 8;
/** Keeps the link of a very long streak usable. Later places are picked at random. */
const MAX_PLACES = 50;
export const MAX_SCORE = ROUNDS_PER_GAME * MAX_ROUND_SCORE;

/** Somebody else's finished game, to play again on the same places. */
export interface Challenge {
  config: GameConfig;
  places: GameLocation[];
  score: number;
}

/** "#/play/world/0026af34.005bbd67.../18432" */
export function challengeLink(game: Game): string {
  const places = game.rounds.slice(0, MAX_PLACES).map((r) => r.locationId.slice(0, CODE_LENGTH)).join('.');
  return `${location.origin}${import.meta.env.BASE_URL}#/play/${game.config.mode}/${places}/${gameScore(game)}`;
}

/** null when the link is damaged, or a place is no longer in the game. `data` holds the places of the mode. */
export function readChallenge([mode, codes = '', points]: string[], data: GameData): Challenge | null {
  const info = MODES.find((m) => m.id === mode);
  const wanted = codes.split('.');
  const score = Number(points);
  if (!info || !/^\d+$/.test(points ?? '')) return null;
  if (info.streak ? wanted.length > MAX_PLACES : wanted.length !== ROUNDS_PER_GAME || score > MAX_SCORE) return null;

  const byCode = new Map(data.locations.map((l) => [l.id.slice(0, CODE_LENGTH), l]));
  const places = wanted.flatMap((code) => byCode.get(code) ?? []);
  if (places.length !== wanted.length || new Set(places).size !== places.length) return null;
  const config: GameConfig = info.id === 'country' ? { mode: info.id, country: places[0].country } : { mode: info.id };
  const allowed = new Set(locationsFor(config, data));
  return places.every((p) => allowed.has(p)) ? { config, places, score } : null;
}

export const square = (score: number) => {
  const share = score / MAX_ROUND_SCORE;
  return share >= 0.8 ? '🟩' : share >= 0.5 ? '🟨' : share >= 0.2 ? '🟧' : '🟥';
};

/** What a streak counts, to go after its number. */
export const inARow = (streak: NonNullable<ModeInfo['streak']>, n: number): string => ({
  country: t('{n|country|countries} in a row', { n }),
  continent: t('{n|continent|continents} in a row', { n }),
  distance: t('{n|street|streets} in a row', { n }),
})[streak];

/** The result without the answers, so it is safe to post. The link is separate. */
export function shareText(game: Game, modeName: string): string {
  const score = gameScore(game);
  const { streak } = modeInfo(game.config.mode);
  const result = streak
    ? `${score.toLocaleString(LANGUAGE)} ${inARow(streak, score)}`
    : `${t('{value} of {goal}', { value: score, goal: MAX_SCORE })}\n${game.rounds.map((r) => square(r.score ?? 0)).join('')}`;
  const title = game.daily ? t('daily challenge, {daily}', { daily: dayName(game.daily) }) : modeName;
  return t('StreetSeek: {title}\n{result}\nCan you beat me on the same places?', { title, result });
}
