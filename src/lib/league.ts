import type { Outcome } from './duel';

export interface League {
  name: string;
  /** Rank points where the league starts. */
  from: number;
  colour: string;
}

export const LEAGUES: League[] = [
  { name: 'Bronze', from: 0, colour: '#cf8a5b' },
  { name: 'Silver', from: 250, colour: '#d9d3ea' },
  { name: 'Gold', from: 500, colour: '#ffc145' },
  { name: 'Platinum', from: 750, colour: '#8fe3cb' },
  { name: 'Diamond', from: 1000, colour: '#8fc7ff' },
];

export const leagueOf = (rating: number): League => LEAGUES.findLast((l) => rating >= l.from) ?? LEAGUES[0];

export const signed = (change: number) => (change > 0 ? `+${change}` : String(change));

export interface RankedRecord {
  rating: number;
  won: number;
  lost: number;
  drawn: number;
  /** A match that is still going. */
  active: string | null;
  recent: {
    id: string;
    at: string;
    result: Outcome;
    ended: 'played' | 'forfeit' | 'abandoned' | null;
    change: number;
    opponent: string | null;
  }[];
}
