import type { Game, GameConfig, GameData, GameLocation, Guess, Round } from '../types/game';
import type { Unlock } from './achievements';
import {
  addRound, createGame, currentRound, isLastRound, locationsFor, newRound, pickLocation, replaceRound, scoreGuess,
} from './gameEngine';
import { loadRecent, rememberLocation } from './storage';

export interface Submitted {
  game: Game;
  /** What the server awarded. Guests work this out in the browser. */
  reward?: { unlocked: Unlock[]; xp: number };
}

/** Where rounds come from and where guesses are judged. */
export interface GameSession {
  start(config: GameConfig): Promise<Game>;
  /** The panorama is on screen, so the clock starts. */
  ready(game: Game): void;
  submit(game: Game, guess: Guess | null, ms: number): Promise<Submitted>;
  /** null when no further location is available. */
  next(game: Game): Promise<Game | null>;
  /** Swaps a location whose imagery is unavailable. */
  replace(game: Game): Promise<Game | null>;
}

/** Runs entirely in the browser, for guests. */
export class LocalSession implements GameSession {
  private data: GameData;
  private broken = new Set<string>();
  /** The places of a challenge, in order. Other games have none. */
  private fixed: GameLocation[];

  constructor(data: GameData, fixed: GameLocation[] = []) {
    this.data = data;
    this.fixed = fixed;
  }

  private pick(config: GameConfig, used: Round[], fixed?: GameLocation): Round | null {
    const pool = locationsFor(config, this.data).filter((l) => !this.broken.has(l.id) && !this.fixed.includes(l));
    const location: GameLocation | null = fixed ?? pickLocation(pool, used.flatMap((r) => r.location ?? []), loadRecent());
    if (!location) return null;
    rememberLocation(location.id);
    return newRound(location, location);
  }

  async start(config: GameConfig) {
    const first = this.pick(config, [], this.fixed[0]);
    if (!first) throw new Error('There are no playable places for this mode');
    return createGame(config, first);
  }

  ready(): void {}

  async submit(game: Game, guess: Guess | null, ms: number) {
    const round = currentRound(game);
    const result = scoreGuess(game.config.mode, round.location!, guess, this.data.countries);
    const done = replaceRound(game, { ...round, ...result, guess, ms, finished: true });
    return { game: { ...done, finished: isLastRound(done) } };
  }

  async next(game: Game) {
    const round = this.pick(game.config, game.rounds, this.fixed[game.rounds.length]);
    return round && addRound(game, round);
  }

  async replace(game: Game) {
    this.broken.add(currentRound(game).locationId);
    const round = this.pick(game.config, game.rounds);
    return round && replaceRound(game, round);
  }
}
