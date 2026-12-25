import { useId } from 'react';
import { describe, TIER_NAMES, type Achievement, type Rarity } from '../lib/achievements';
import { LANGUAGE, t } from '../lib/language';
import { PICTURES } from './BadgePictures';
import '../badges.css';

/** The rim gets richer with rarity: round, scalloped, six corners, a burst and a sun. */
const RIMS: Record<Rarity, string> = {
  common: rim(1, 0), uncommon: rim(12, 1.1), rare: rim(6, 1.6), epic: rim(8, 2.4), legendary: rim(16, 2.6),
};

function rim(points: number, depth: number): string {
  const steps = 144;
  return `M${Array.from({ length: steps }, (_, i) => {
    const angle = (i / steps) * 2 * Math.PI;
    const r = 28 + depth * Math.cos(points * angle);
    return `${(32 + r * Math.sin(angle)).toFixed(1)} ${(31 - r * Math.cos(angle)).toFixed(1)}`;
  }).join('L')}Z`;
}

/** An enamel pin. Rarity shows in the colour and the shape of its rim. */
export function BadgeArt({ achievement, tier }: { achievement: Achievement; tier: number }) {
  const clip = useId();
  const rarity = achievement.tiers[Math.max(0, tier - 1)].rarity;
  const [sky, picture] = PICTURES[achievement.id] ?? ['#40297b', null];
  return (
    <svg className={`badge-art ${tier ? `rarity-${rarity}` : 'locked'}`} viewBox="0 0 64 64" aria-hidden="true">
      <clipPath id={clip}><circle r="21.5" /></clipPath>
      <path className="badge-edge" d={RIMS[rarity]} transform="translate(0 2.5)" />
      <path className="badge-rim" d={RIMS[rarity]} />
      {achievement.secret && !tier ? (
        <><circle className="badge-face" cx="32" cy="31" r="21.5" /><path className="badge-secret" d="M25 26a7 7 0 1 1 10 6.300c-2.300 1.200-3 2.300-3 4.700M32 43v.2" /></>
      ) : (
        <g transform="translate(32 31)" clipPath={`url(#${clip})`}>
          <g className="badge-picture"><circle r="22" fill={sky} />{picture}</g>
          {!tier && <circle className="badge-veil" r="22" />}
          <path className="badge-gloss" d="M-24-24H4L-14 24H-24Z" />
        </g>
      )}
    </svg>
  );
}

/** Only the picture of a badge, for use as an illustration. */
export function Picture({ id }: { id: string }) {
  const [sky, picture] = PICTURES[id];
  const clip = useId();
  return (
    <svg className="badge-art picture" viewBox="-22 -22 44 44" aria-hidden="true">
      <clipPath id={clip}><circle r="22" /></clipPath>
      <g clipPath={`url(#${clip})`}><circle r="22" fill={sky} />{picture}</g>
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
    <li id={`badge-${a.id}`} tabIndex={-1} className={`badge-card ${tier ? `rarity-${rarity}` : 'is-locked'}`}>
      <div className="badge-stage"><BadgeArt achievement={a} tier={tier} /></div>
      <div className="badge-text">
        <h3>{hidden ? t('Secret badge') : t(a.name)}</h3>
        <p className="badge-meta">
          {hidden ? t('Hidden until you earn it') : `${t(rarity)}${a.tiers.length > 1 && tier ? `, ${t(TIER_NAMES[tier - 1])}` : ''}`}
        </p>
        {!hidden && <p>{describe(a, done ? tier : tier + 1)}</p>}
        {!hidden && a.tiers.length > 1 && (
          <p className="badge-tiers" role="img" aria-label={t('{tier} of {tiers} levels earned', { tier, tiers: a.tiers.length })}>
            {a.tiers.map(({ goal }, i) => <i key={goal} className={i < tier ? TIER_NAMES[i].toLowerCase() : undefined} title={`${t(TIER_NAMES[i])}: ${goal.toLocaleString(LANGUAGE)}`} />)}
          </p>
        )}
        <div className="badge-foot">
          {!hidden && !done && next.goal > 1 && (
            <>
              <div className="xp-bar"><i style={{ width: `${Math.min(100, (value / next.goal) * 100)}%` }} /></div>
              <p className="dim">{tier ? t('{value} of {goal} for {tier}', { value, goal: next.goal, tier: t(TIER_NAMES[tier]) }) : t('{value} of {goal}', { value, goal: next.goal })}</p>
            </>
          )}
          {unlockedAt && <p className="dim">{t('Earned {value}', { value: new Date(unlockedAt).toLocaleDateString(LANGUAGE) })}</p>}
          {children}
        </div>
      </div>
    </li>
  );
}
