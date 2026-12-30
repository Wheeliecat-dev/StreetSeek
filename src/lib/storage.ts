import type { GameRecord, Settings } from '../types/game';
import type { Unlock } from './achievements';
import { rescored } from './scoring';

const KEYS = {
  games: 'streetseek.games', unlocks: 'streetseek.unlocks',
  settings: 'streetseek.settings', recent: 'streetseek.recent',
  suggested: 'streetseek.suggested',
  daily: 'streetseek.daily', outlines: 'streetseek.outlines', flags: 'streetseek.flags', anthems: 'streetseek.anthems',
  route: 'streetseek.route', warmer: 'streetseek.warmer', whoami: 'streetseek.whoami',
  same: 'streetseek.same', capitals: 'streetseek.capitals', neighbours: 'streetseek.neighbours', landmarks: 'streetseek.landmarks',
};
const RECENT_LIMIT = 300;
const GAME_LIMIT = 5000;

export const DEFAULT_SETTINGS: Settings = { timer: 0, units: 'km', music: false, home: '' };

function readList<T>(key: string): T[] {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage may be full or blocked. The game still works without it.
  }
}

export function loadSettings(): Settings {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(KEYS.settings) ?? '{}') };
  } catch {
    return DEFAULT_SETTINGS;
  }
}
export const saveSettings = (settings: Settings): void => write(KEYS.settings, settings);

export const loadRecent = (): Set<string> => new Set(readList<string>(KEYS.recent));
export function rememberLocation(id: string): void {
  const ids = readList<string>(KEYS.recent).filter((x) => x !== id);
  write(KEYS.recent, [...ids, id].slice(-RECENT_LIMIT));
}

/** Countries the menu suggested on earlier visits, oldest first. */
export const loadSuggested = (): string[] => readList<string>(KEYS.suggested);
export const rememberSuggested = (code: string): void =>
  write(KEYS.suggested, [...loadSuggested().filter((x) => x !== code), code]);

/** A guest's result in the daily challenge of `day`. */
export function loadGuestDaily(day: string): number | null {
  const [saved] = readList<{ day: string; score: number }>(KEYS.daily);
  return saved?.day === day ? saved.score : null;
}
export const saveGuestDaily = (day: string, score: number): void => write(KEYS.daily, [{ day, score }]);

export type Quiz = 'outlines' | 'flags' | 'anthems';
/** These are pages of their own, without streets or a server. */
export const MINI_GAMES = ['outlines', 'flags', 'anthems', 'route', 'warmer', 'whoami', 'same', 'capitals', 'neighbours', 'landmarks'] as const;
export type MiniGame = (typeof MINI_GAMES)[number];
export const isMiniGame = (name: string): name is MiniGame => (MINI_GAMES as readonly string[]).includes(name);
/** The best result of a mini-game on this device, or 0 when there is none. */
export const loadBest = (quiz: MiniGame): number => readList<number>(KEYS[quiz])[0] ?? 0;
export const saveBest = (quiz: MiniGame, score: number): void => write(KEYS[quiz], [score]);

/** Games and badges of a guest. Signed-in players keep theirs on the server. */
export const loadGuest = (): { games: GameRecord[]; unlocks: Unlock[] } => ({
  games: readList<GameRecord>(KEYS.games).map(rescored), unlocks: readList<Unlock>(KEYS.unlocks),
});
export function saveGuest(games: GameRecord[], unlocks: Unlock[]): void {
  write(KEYS.games, games.slice(-GAME_LIMIT));
  write(KEYS.unlocks, unlocks);
}
export const clearGuest = (): void => saveGuest([], []);
