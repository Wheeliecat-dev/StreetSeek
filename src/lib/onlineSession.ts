import type { Country, Game, GameConfig, GameLocation, Guess, Round } from '../types/game';
import type { Unlock } from './achievements';
import { addRound, createGame, currentRound, isLastRound, newRound, replaceRound } from './gameEngine';
import type { GameSession } from './session';
import { rpc } from './supabase';

interface Issued {
  id: string;
  locationId: string;
  heading: number;
}

interface Verdict {
  location: GameLocation;
  guessCountry: string | null;
  km: number | null;
  score: number | null;
  correct: boolean;
  countryCorrect: boolean;
  ms: number;
  unlocked: Unlock[];
  xp: number;
}

/** A street of today's challenge that was guessed on an earlier visit. */
interface Done extends Omit<Verdict, 'unlocked' | 'xp'> {
  id: string;
  latitude: number | null;
  longitude: number | null;
}

const toRound = (r: Issued): Round => newRound({ id: r.locationId, heading: r.heading }, null, r.id);

/** Rounds are issued, timed and judged by the server. Used by signed-in players. */
export class OnlineSession implements GameSession {
  private countries: Map<string, Country>;

  constructor(countries: Map<string, Country>) {
    this.countries = countries;
  }

  async start(config: GameConfig): Promise<Game> {
    const { gameId, startedAt, round } = await rpc<{ gameId: string; startedAt: string; round: Issued }>(
      'start_game', { p_mode: config.mode, p_country: config.country ?? null });
    return { ...createGame(config, toRound(round), gameId), startedAt };
  }

  /** Today's challenge, from the first street or from where the player left. */
  async startDaily(): Promise<Game> {
    const { gameId, startedAt, day, round, done } = await rpc<{
      gameId: string; startedAt: string; day: string; round: Issued; done: Done[];
    }>('start_daily');
    const earlier = done.map(({ id, location, latitude, longitude, guessCountry, km, ...result }): Round => ({
      ...newRound(location, location, id), ...result, distanceKm: km, finished: true,
      guess: latitude === null || longitude === null ? null
        : { lat: latitude, lng: longitude, country: guessCountry && this.countries.has(guessCountry) ? guessCountry : null },
    }));
    const game = createGame({ mode: 'video' }, toRound(round), gameId);
    return { ...game, rounds: [...earlier, ...game.rounds], startedAt, daily: day };
  }

  ready(game: Game) {
    // Without this call the server uses the time it issued the street, plus a grace period.
    rpc('round_ready', { p_round: currentRound(game).serverId }).catch(() => {});
  }

  async submit(game: Game, guess: Guess | null) {
    const round = currentRound(game);
    const { location, guessCountry, km, unlocked, xp, ...result } = await rpc<Verdict>('submit_guess', {
      p_round: round.serverId, p_latitude: guess?.lat ?? null, p_longitude: guess?.lng ?? null,
    });
    const country = guessCountry && this.countries.has(guessCountry) ? guessCountry : null;
    const done = replaceRound(game, {
      ...round, ...result, location, distanceKm: km, guess: guess && { ...guess, country }, finished: true,
    });
    return { game: { ...done, finished: isLastRound(done) }, reward: { unlocked, xp } };
  }

  peek(game: Game) {
    return rpc<string | null>('peek_round', { p_game: game.id });
  }

  async next(game: Game) {
    const round = await rpc<Issued | null>('next_round', { p_game: game.id });
    return round && addRound(game, toRound(round));
  }

  async replace(game: Game) {
    const round = await rpc<Issued | null>('replace_round', { p_round: currentRound(game).serverId });
    return round && replaceRound(game, toRound(round));
  }
}
