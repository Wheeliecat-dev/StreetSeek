import type { GameRecord } from '../types/game';
import type { Achievement, Rarity, Unlock } from './achievements';
import { modeInfo } from './gameEngine';

/** Mirrored by the database function `player_xp`. */
const BADGE_XP: Record<Rarity, number> = { common: 20, uncommon: 50, rare: 100, epic: 250, legendary: 500 };

export function xpOf(games: GameRecord[], unlocks: Unlock[], all: Achievement[]): number {
  const rounds = games.flatMap((g) => g.rounds);
  const byId = new Map(all.map((a) => [a.id, a]));
  return (
    rounds.reduce((sum, { score }) => sum + 10 + (score === null || score < 4000 ? 0 : score < 4900 ? 10 : 20), 0) +
    games.filter((g) => g.finished && !modeInfo(g.mode).streak).length * 25 +
    new Set(rounds.map((r) => r.country)).size * 15 +
    unlocks.reduce((sum, u) => {
      const tier = byId.get(u.id)?.tiers[u.tier - 1];
      return sum + (tier ? BADGE_XP[tier.rarity] : 0);
    }, 0)
  );
}

/** Total XP needed to reach a level: 0, 100, 300, 600, 1000 and so on. */
const xpForLevel = (level: number) => 50 * level * (level - 1);

export function levelOf(xp: number): { level: number; into: number; needed: number } {
  const level = Math.floor((1 + Math.sqrt(1 + xp / 12.5)) / 2);
  return { level, into: xp - xpForLevel(level), needed: 100 * level };
}
