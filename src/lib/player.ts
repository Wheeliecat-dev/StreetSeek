import type { GameRecord } from '../types/game';
import type { Unlock } from './achievements';

export type Visibility = 'public' | 'private';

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
  profile: Profile | null;
}
