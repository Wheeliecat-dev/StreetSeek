import { useMemo, useState } from 'react';
import {
  CATEGORIES, metricsOf, RARITIES, type Achievement, type Category, type Rarity, type World,
} from '../lib/achievements';
import type { Player } from '../lib/player';
import type { Country } from '../types/game';
import { CountrySelect } from './CountrySelect';
import { BadgeCard } from './Badge';
import { Page } from './Page';

interface Props {
  player: Player;
  achievements: Achievement[];
  world: World;
  home: string;
  countries: Map<string, Country>;
  /** Guests set their home here. Signed-in players use their profile. */
  onHome?: (code: string) => void;
  onShowcase?: (ids: string[]) => void;
}

export const SHOWCASE_LIMIT = 5;

export function BadgesPage({ player, achievements, world, home, countries, onHome, onShowcase }: Props) {
  const [category, setCategory] = useState<Category | ''>('');
  const [rarity, setRarity] = useState<Rarity | ''>('');
  const [sort, setSort] = useState<'closest' | 'newest' | 'rarity'>('closest');

  const metrics = useMemo(() => metricsOf(player.games, world, home), [player.games, world, home]);
  const cards = useMemo(() => achievements.map((achievement) => {
    const earned = player.unlocks.filter((u) => u.id === achievement.id).sort((a, b) => b.tier - a.tier);
    const tier = earned[0]?.tier ?? 0;
    const value = metrics[achievement.metric] ?? 0;
    const next = achievement.tiers[tier];
    return {
      achievement, tier, value, unlockedAt: earned[0]?.at,
      progress: next ? Math.min(0.999, value / next.goal) : 1,
      rarity: achievement.tiers[Math.max(0, tier - 1)].rarity,
    };
  }), [achievements, player.unlocks, metrics]);

  const shown = cards
    .filter((c) => (!category || c.achievement.category === category) && (!rarity || c.rarity === rarity))
    .sort((a, b) => {
      if (sort === 'newest') return (b.unlockedAt ?? '').localeCompare(a.unlockedAt ?? '');
      if (sort === 'rarity') return RARITIES.indexOf(b.rarity) - RARITIES.indexOf(a.rarity);
      // Secret badges must not give away how close the player is.
      const rank = (c: (typeof cards)[number]) => (c.achievement.secret && !c.tier ? -1 : c.progress);
      return rank(b) - rank(a);
    });
  const earned = cards.filter((c) => c.tier).length;
  const showcase = player.profile?.showcase ?? [];

  const list = (items: typeof cards) => (
    <ul className="badge-grid">
      {items.map((c) => (
        <BadgeCard key={c.achievement.id} {...c}>
          {onShowcase && c.tier > 0 && (showcase.includes(c.achievement.id)
            ? <button className="btn quiet" onClick={() => onShowcase(showcase.filter((id) => id !== c.achievement.id))}>Remove from profile</button>
            : showcase.length < SHOWCASE_LIMIT
              && <button className="btn quiet" onClick={() => onShowcase([...showcase, c.achievement.id])}>Show on profile</button>)}
        </BadgeCard>
      ))}
    </ul>
  );
  const unlocked = shown.filter((c) => c.tier);
  const locked = shown.filter((c) => !c.tier);

  return (
    <Page title="Badges">
      <p className="lede">{earned} of {cards.length} earned. {Math.round((earned / cards.length) * 100)}% of the collection.</p>
      <div className="filters">
        <label className="field"><span>Category</span>
          <select value={category} onChange={(e) => setCategory(e.target.value as Category | '')}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c[0].toUpperCase() + c.slice(1)}</option>)}
          </select>
        </label>
        <label className="field"><span>Rarity</span>
          <select value={rarity} onChange={(e) => setRarity(e.target.value as Rarity | '')}>
            <option value="">Any rarity</option>
            {RARITIES.map((r) => <option key={r} value={r}>{r[0].toUpperCase() + r.slice(1)}</option>)}
          </select>
        </label>
        <label className="field"><span>Sort by</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
            <option value="closest">Closest to done</option>
            <option value="newest">Newest</option>
            <option value="rarity">Rarity</option>
          </select>
        </label>
        {onHome && <CountrySelect label="Your home country" countries={countries} value={home} onChange={onHome} />}
      </div>
      {unlocked.length > 0 && <><h2>Earned</h2>{list(unlocked)}</>}
      {locked.length > 0 && <><h2>Still to earn</h2>{list(locked)}</>}
      {shown.length === 0 && <p>No badge matches both filters.</p>}
    </Page>
  );
}
