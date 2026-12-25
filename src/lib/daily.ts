import type { GameData } from '../types/game';
import type { Board } from '../components/Ranking';
import { loadVideoPlaces } from './data';
import { LANGUAGE, t } from './language';
import { rpc } from './supabase';

/** Today's challenge, as the server sees it. Days start at midnight UTC. */
export interface Daily {
  /** Such as "2026-12-23". */
  day: string;
  /** The five places, only for guests: they play in the browser. */
  places: string[] | null;
  /** The signed-in player's own game. */
  mine: { finished: boolean; score: number; streets: number } | null;
  board: Board;
}

export const loadDaily = (): Promise<Daily> => rpc<Daily>('daily_challenge');

/** The video places, with those of the challenge apart and in order. */
export async function dailyPlaces(ids: string[], data: GameData) {
  const locations = await loadVideoPlaces();
  const places = ids.map((id) => locations.find((l) => l.id === id)).filter((l) => l !== undefined);
  if (places.length !== ids.length) throw new Error(t('The challenge has changed. Reload the page.'));
  return { from: { ...data, locations }, places };
}

/** "2026-12-23" gives "23 December". */
export const dayName = (day: string): string =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString(LANGUAGE === 'en' ? 'en-GB' : LANGUAGE, { day: 'numeric', month: 'long', timeZone: 'UTC' });

export const dailyLink = (): string => `${location.origin}${import.meta.env.BASE_URL}#/daily`;
