import { useMemo, useState } from 'react';
import { readCharacter } from '../lib/character';
import {
  CATEGORIES, metricsOf, RARITIES, type Achievement, type Category, type Rarity, type World,
} from '../lib/achievements';
import { rich, t } from '../lib/language';
import { SHOWCASE_LIMIT, type Player } from '../lib/player';
import type { Country } from '../types/game';
import { CountrySelect } from './CountrySelect';
import { BadgeArt, BadgeCard } from './Badge';
import { CharacterArt } from './CharacterArt';
import { CountUp } from './Flair';
import { Page } from './Page';

interface Props {
  player: Player;
  achievements: Achievement[];
  world: World;
  /** Numbers of badges that do not follow from the games of the player. */
  extra: Record<string, number>;
  home: string;
  countries: Map<string, Country>;
  /** Guests set their home here. Signed-in players use their profile. */
  onHome?: (code: string) => void;
  onShowcase?: (ids: string[]) => void;
}

const named = (word: string) => { const name = t(word); return name[0].toUpperCase() + name.slice(1); };

/** Brings a card into view and gives it the focus, which also makes it light up. */
function showCard(id: string) {
  const card = document.getElementById(`badge-${id}`);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  card?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
  card?.focus({ preventScroll: true });
}

export function BadgesPage({ player, achievements, world, extra, home, countries, onHome, onShowcase }: Props) {
  const [category, setCategory] = useState<Category | ''>('');
  const [rarity, setRarity] = useState<Rarity | ''>('');
  const [sort, setSort] = useState<'closest' | 'newest' | 'rarity'>('closest');

  const metrics = useMemo(() => ({ ...metricsOf(player.games, world, home), ...extra }), [player.games, world, home, extra]);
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
  // The badge the player is closest to, without spoiling a secret one.
  const next = cards.filter((c) => c.progress < 1 && c.progress > 0 && !(c.achievement.secret && !c.tier))
    .toSorted((a, b) => b.progress - a.progress)[0];
  const nextGoal = next?.achievement.tiers[next.tier].goal;
  const showcase = player.profile?.showcase ?? [];

  const list = (items: typeof cards) => (
    <ul className="badge-grid">
      {items.map((c) => (
        <BadgeCard key={c.achievement.id} {...c}>
          {onShowcase && c.tier > 0 && (showcase.includes(c.achievement.id)
            ? <button className="btn quiet" onClick={() => onShowcase(showcase.filter((id) => id !== c.achievement.id))}>{t('Remove from profile')}</button>
            : showcase.length < SHOWCASE_LIMIT
              && <button className="btn quiet" onClick={() => onShowcase([...showcase, c.achievement.id])}>{t('Show on profile')}</button>)}
        </BadgeCard>
      ))}
    </ul>
  );
  const unlocked = shown.filter((c) => c.tier);
  const locked = shown.filter((c) => !c.tier);

  return (
    <Page title={t('Badges')}>
      <div className="badges-hero">
        <p className="badges-count"><b><CountUp to={earned} /></b><span>{t('of {cards} earned', { cards: cards.length })}</span></p>
        <div className="badges-guide">
          <p className="badges-bubble">
            {next ? (
              <>{rich('{word}: <0>{achievement}</0> {value} of {nextGoal}', { word: next.progress > 0.6 ? t('Almost yours') : t('Next up'), achievement: t(next.achievement.name), value: next.value, nextGoal: nextGoal! }, <button onClick={() => { setCategory(''); setRarity(''); setTimeout(showCard, 50, next.achievement.id); }} />)}</>
            ) : earned === cards.length ? t('You have them all!') : t('Play a street and see what drops.')}
          </p>
          <CharacterArt character={readCharacter(player.profile?.character)} />
        </div>
      </div>
      <ul className="badge-board" aria-label={t('The whole collection')}>
        {cards.toSorted((a, b) => CATEGORIES.indexOf(a.achievement.category) - CATEGORIES.indexOf(b.achievement.category)).map((c) => {
          const off = (category && c.achievement.category !== category) || (rarity && c.rarity !== rarity);
          const title = `${c.achievement.secret && !c.tier ? t('Secret badge') : t(c.achievement.name)}${c.tier ? '' : t(', not earned yet')}`;
          return (
            <li key={c.achievement.id}>
              <button disabled={!!off} title={title} aria-label={title} onClick={() => showCard(c.achievement.id)}>
                <BadgeArt achievement={c.achievement} tier={c.tier} />
              </button>
            </li>
          );
        })}
      </ul>

      <div className="badge-chips" role="group" aria-label={t('Category')}>
        {(['', ...CATEGORIES] as const).map((c) => {
          const group = cards.filter((card) => !c || card.achievement.category === c);
          return (
            <button key={c} className={c ? `chip-${c}` : undefined} aria-pressed={category === c} onClick={() => setCategory(c)}>
              {c ? named(c) : t('All')} <span>{group.filter((card) => card.tier).length}/{group.length}</span>
            </button>
          );
        })}
      </div>
      <div className="filters">
        <label className="field"><span>{t('Rarity')}</span>
          <select value={rarity} onChange={(e) => setRarity(e.target.value as Rarity | '')}>
            <option value="">{t('Any rarity')}</option>
            {RARITIES.map((r) => <option key={r} value={r}>{named(r)}</option>)}
          </select>
        </label>
        <label className="field"><span>{t('Sort by')}</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
            <option value="closest">{t('Closest to done')}</option>
            <option value="newest">{t('Newest')}</option>
            <option value="rarity">{t('Rarity')}</option>
          </select>
        </label>
        {onHome && <CountrySelect label={t('Your home country')} countries={countries} value={home} onChange={onHome} />}
      </div>
      {unlocked.length > 0 && <><h2>{t('Earned')}</h2>{list(unlocked)}</>}
      {locked.length > 0 && <><h2>{t('Still to earn')}</h2>{list(locked)}</>}
      {shown.length === 0 && <p>{t('No badge matches both filters.')}</p>}
    </Page>
  );
}
