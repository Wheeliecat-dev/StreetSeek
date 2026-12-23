import { describe, TIER_NAMES, type Achievement, type Icon } from '../lib/achievements';

const GLYPHS: Record<Icon, React.ReactNode> = {
  globe: <><circle cx="32" cy="32" r="13" /><path d="M19 32h26M32 19c-9 8-9 18 0 26M32 19c9 8 9 18 0 26" /></>,
  target: <><circle cx="32" cy="32" r="13" /><circle cx="32" cy="32" r="6" /><circle className="glyph-dot" cx="32" cy="32" r="2" /></>,
  bolt: <path d="M35 17 22 35h9l-2 12 13-18h-9Z" />,
  flame: <path d="M32 17c2 7 11 10 11 19a11 11 0 0 1-22 0c0-5 3-7 4-11 3 2 4 4 4 7 3-3 4-9 3-15Z" />,
  peak: <path d="m16 44 11-19 6 9 4-6 11 16ZM27 25v-8l7 3-7 3" />,
  star: <path d="m32 17 4.5 9.8 10.5 1.2-7.8 7.2 2.1 10.500L32 40.500l-9.3 5.2 2.1-10.500L17 28l10.5-1.200Z" />,
};

/** Rarity shows in the shape's colour and in the number of notches around it. */
export function BadgeArt({ achievement, tier }: { achievement: Achievement; tier: number }) {
  const rarity = achievement.tiers[Math.max(0, tier - 1)].rarity;
  return (
    <svg className={`badge-art ${tier ? `rarity-${rarity}` : 'locked'}`} viewBox="0 0 64 64" aria-hidden="true">
      <circle className="badge-face" cx="32" cy="32" r="25" />
      <circle className="badge-rim" cx="32" cy="32" r="28" />
      <g className="badge-glyph">
        {achievement.secret && !tier ? <path d="M26 27a6 6 0 1 1 8.5 5.500c-2 1-2.5 2-2.5 4.500M32 43v.5" /> : GLYPHS[achievement.icon]}
      </g>
    </svg>
  );
}

interface CardProps {
  achievement: Achievement;
  /** Highest tier earned, 0 when locked. */
  tier: number;
  value: number;
  unlockedAt?: string;
  children?: React.ReactNode;
}

export function BadgeCard({ achievement: a, tier, value, unlockedAt, children }: CardProps) {
  const hidden = a.secret && !tier;
  const done = tier >= a.tiers.length;
  const next = a.tiers[Math.min(tier, a.tiers.length - 1)];
  const rarity = a.tiers[Math.max(0, tier - 1)].rarity;
  return (
    <li className={`badge-card ${tier ? '' : 'is-locked'}`}>
      <BadgeArt achievement={a} tier={tier} />
      <div>
        <h3>{hidden ? 'Secret badge' : a.name}</h3>
        <p className="badge-meta">
          {hidden ? 'Hidden until you earn it' : `${rarity}${a.tiers.length > 1 && tier ? `, ${TIER_NAMES[tier - 1]}` : ''}`}
        </p>
        {!hidden && <p>{describe(a, done ? tier : tier + 1)}</p>}
        {!hidden && !done && next.goal > 1 && (
          <>
            <div className="xp-bar"><i style={{ width: `${Math.min(100, (value / next.goal) * 100)}%` }} /></div>
            <p className="dim">{value.toLocaleString('en')} of {next.goal.toLocaleString('en')}{tier ? ` for ${TIER_NAMES[tier]}` : ''}</p>
          </>
        )}
        {unlockedAt && <p className="dim">Earned {new Date(unlockedAt).toLocaleDateString()}</p>}
        {children}
      </div>
    </li>
  );
}
