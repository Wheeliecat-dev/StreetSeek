import type {
  Country, Game, GameConfig, GameData, GameLocation, GameRecord, Guess, ModeId, Round,
} from '../types/game';
import { distanceKm } from './geo';
import { t } from './language';
import { pointsFor } from './scoring';

export const ROUNDS_PER_GAME = 5;
export const STREAK_DISTANCE_KM = 500;

export interface ModeInfo {
  id: ModeId;
  name: string;
  description: string;
  canMove: boolean;
  canPan: boolean;
  /** What must be right to keep a streak going. Absent for five-round games. */
  streak?: 'country' | 'continent' | 'distance';
  /** Only streets in this continent. */
  continent?: string;
  /** Shows videos, from their own list of places. */
  video?: boolean;
  /** Shows the surroundings from above. */
  satellite?: boolean;
}

const free = { canMove: true, canPan: true };
export const MODES: ModeInfo[] = [
  { id: 'world', name: t('World'), description: t('Anywhere on Earth'), ...free },
  { id: 'europe', name: t('Europe'), description: t('One continent, many road signs'), ...free, continent: 'Europe' },
  { id: 'africa', name: t('Africa'), description: t('One continent'), ...free, continent: 'Africa' },
  { id: 'asia', name: t('Asia'), description: t('One continent'), ...free, continent: 'Asia' },
  { id: 'north-america', name: t('North America'), description: t('One continent'), ...free, continent: 'North America' },
  { id: 'oceania', name: t('Oceania'), description: t('One continent'), ...free, continent: 'Oceania' },
  { id: 'south-america', name: t('South America'), description: t('One continent'), ...free, continent: 'South America' },
  { id: 'country', name: t('One country'), description: t('Pick a country and know it well'), ...free },
  { id: 'no-move', name: t('No moving'), description: t('Look around from one spot'), canMove: false, canPan: true },
  { id: 'nmpz', name: t('Frozen view'), description: t('No move, no pan, no zoom'), canMove: false, canPan: false },
  { id: 'streak', name: t('Country streak'), description: t('Name the country'), ...free, streak: 'country' },
  { id: 'streak-europe', name: t('Europe streak'), description: t('Name the country, Europe only'), ...free, streak: 'country', continent: 'Europe' },
  { id: 'streak-continent', name: t('Continent streak'), description: t('Name the continent'), ...free, streak: 'continent' },
  { id: 'streak-distance', name: t('Distance streak'), description: t('Land within {streakDistanceKm} km', { streakDistanceKm: STREAK_DISTANCE_KM }), ...free, streak: 'distance' },
  { id: 'video', name: t('Video walks'), description: t('Watch somebody walk through a city'), canMove: false, canPan: false, video: true },
  { id: 'satellite', name: t('Satellite view'), description: t('See the place from above'), canMove: false, canPan: true, satellite: true },
];

export const modeInfo = (id: ModeId): ModeInfo => MODES.find((m) => m.id === id) ?? MODES[0];

/** Europe drops overseas territories and the Asian part of Russia. Mirrored in the database. */
const inContinent = (l: GameLocation, continent: string, countries: Map<string, Country>) =>
  countries.get(l.country)?.continent === continent &&
  (continent !== 'Europe' || (l.latitude > 34 && l.longitude > -32 && l.longitude < 60));

export function locationsFor(config: GameConfig, data: GameData): GameLocation[] {
  if (config.mode === 'country') return data.locations.filter((l) => l.country === config.country);
  const { continent } = modeInfo(config.mode);
  return continent ? data.locations.filter((l) => inContinent(l, continent, data.countries)) : data.locations;
}

/** Countries with enough streets for a full game. */
export function playableCountries(locations: GameLocation[]): string[] {
  return [...Map.groupBy(locations, (l) => l.country)]
    .filter(([, places]) => places.length >= ROUNDS_PER_GAME)
    .map(([code]) => code);
}

/**
 * A random country that was not suggested before. Once all have had a turn, one
 * of those seen longest ago. `seen` runs from oldest to newest.
 */
export function suggestCountry(locations: GameLocation[], seen: string[]): string | undefined {
  const playable = playableCountries(locations);
  const fresh = playable.filter((code) => !seen.includes(code));
  const options = fresh.length ? fresh
    : seen.filter((code) => playable.includes(code)).slice(0, Math.ceil(playable.length / 2));
  return options[Math.floor(Math.random() * options.length)];
}

/**
 * Picks a country first and a location second, so well-covered countries do not
 * dominate. `used` is never repeated; `recent` and used countries are avoided
 * while alternatives exist.
 */
export function pickLocation(
  pool: GameLocation[],
  used: GameLocation[],
  recent: ReadonlySet<string>,
): GameLocation | null {
  const usedIds = new Set(used.map((l) => l.id));
  const usedCountries = new Set(used.map((l) => l.country));
  let options = pool.filter((l) => !usedIds.has(l.id));
  for (const prefer of [
    (l: GameLocation) => !recent.has(l.id),
    (l: GameLocation) => !usedCountries.has(l.country),
  ]) {
    const preferred = options.filter(prefer);
    if (preferred.length) options = preferred;
  }
  if (!options.length) return null;

  const byCountry = Map.groupBy(options, (l) => l.country);
  const groups = [...byCountry.values()];
  let ticket = Math.random() * groups.reduce((sum, g) => sum + Math.sqrt(g.length), 0);
  const group = groups.find((g) => (ticket -= Math.sqrt(g.length)) <= 0) ?? groups[groups.length - 1];
  return group[Math.floor(Math.random() * group.length)];
}

export const newRound = (at: { id: string; heading: number }, location: GameLocation | null, serverId?: string): Round => ({
  serverId, locationId: at.id, heading: at.heading, location, guess: null, finished: false,
  distanceKm: null, score: null, countryCorrect: false, correct: false, ms: 0,
});

export const currentRound = (game: Game): Round => game.rounds[game.rounds.length - 1];

export function createGame(config: GameConfig, first: Round, id: string = crypto.randomUUID()): Game {
  return { id, config, rounds: [first], finished: false, startedAt: new Date().toISOString() };
}

export const addRound = (game: Game, round: Round): Game => ({ ...game, rounds: [...game.rounds, round] });

/** Swaps the last round, to finish it or because its imagery is gone. */
export const replaceRound = (game: Game, round: Round): Game => ({
  ...game, rounds: [...game.rounds.slice(0, -1), round],
});

export function scoreGuess(
  mode: ModeId, location: GameLocation, guess: Guess | null, countries: Map<string, Country>,
): Pick<Round, 'distanceKm' | 'score' | 'countryCorrect' | 'correct'> {
  const { streak } = modeInfo(mode);
  const countryCorrect = guess?.country === location.country;
  if (streak === 'country' || streak === 'continent') {
    const guessed = guess?.country && countries.get(guess.country)?.continent;
    const correct = streak === 'country'
      ? countryCorrect
      : Boolean(guessed) && guessed === countries.get(location.country)?.continent;
    return { distanceKm: null, score: null, countryCorrect, correct };
  }
  const km = guess && distanceKm(guess, { lat: location.latitude, lng: location.longitude });
  return {
    distanceKm: km,
    score: km === null ? 0 : pointsFor(mode, location.country, km),
    countryCorrect,
    correct: streak ? km !== null && km <= STREAK_DISTANCE_KM : countryCorrect,
  };
}

export function isLastRound(game: Game): boolean {
  if (modeInfo(game.config.mode).streak) return !currentRound(game).correct;
  return game.rounds.length >= ROUNDS_PER_GAME;
}

export const streakLength = (rounds: { correct: boolean }[]): number => rounds.filter((r) => r.correct).length;

/** Points for a five-round game, rounds survived for a streak. */
export function totalScore({ mode, rounds }: { mode: ModeId; rounds: { score: number | null; correct: boolean }[] }): number {
  return modeInfo(mode).streak ? streakLength(rounds) : rounds.reduce((sum, r) => sum + (r.score ?? 0), 0);
}

export const gameScore = (game: Game): number => totalScore({ mode: game.config.mode, rounds: game.rounds });

export function toRecord(game: Game): GameRecord {
  return {
    id: game.id, mode: game.config.mode, country: game.config.country ?? null,
    at: game.startedAt, finished: currentRound(game).finished && isLastRound(game),
    rounds: game.rounds.filter((r) => r.finished && r.location).map((r) => ({
      country: r.location!.country, guessCountry: r.guess?.country ?? null,
      km: r.distanceKm, score: r.score, correct: r.correct, ms: r.ms,
    })),
  };
}
