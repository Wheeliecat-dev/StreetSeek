import type { GameRecord } from '../types/game';
import type { Unlock } from './achievements';
import type { PixelProgress } from './pixelProgress';

export type Visibility = 'public' | 'private';

/** How many badges a player shows off. The database allows a few more, from when this was five. */
export const SHOWCASE_LIMIT = 3;

export interface Profile {
  username: string;
  bio: string;
  country: string | null;
  avatarColor: string;
  bannerColor: string;
  favouriteMode: string | null;
  visibility: Visibility;
  showcase: string[];
  /** See lib/character. Null until the player makes one. */
  character: string | null;
  createdAt: string;
}

/** Whoever is playing. Guests have no profile, but the same history and badges. */
export interface Player {
  games: GameRecord[];
  unlocks: Unlock[];
  xp: number;
  /** The part of Pixel Cities that is in the account. Guests have theirs in the browser. */
  pixel?: PixelProgress;
  profile: Profile | null;
}
