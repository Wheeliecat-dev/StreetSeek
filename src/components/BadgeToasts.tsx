import { useEffect } from 'react';
import { describe, TIER_NAMES, type Achievement, type Unlock } from '../lib/achievements';
import { t } from '../lib/language';
import { play } from '../lib/sound';
import { BadgeArt } from './Badge';

interface Props {
  queue: Unlock[];
  achievements: Achievement[];
  onDismiss: () => void;
  /** Absent for guests, who have no public profile to show a badge on. */
  onShowcase?: (id: string) => void;
}

const SHOW_MS = 4500;

/** One small notice at a time, so a good round never buries the game. */
export function BadgeToasts({ queue, achievements, onDismiss, onShowcase }: Props) {
  const unlock = queue[0];
  const achievement = achievements.find((a) => a.id === unlock?.id);

  useEffect(() => {
    if (!unlock) return;
    play('badge');
    const timer = setTimeout(onDismiss, SHOW_MS);
    return () => clearTimeout(timer);
  }, [unlock, onDismiss]);

  if (!unlock || !achievement) return null;
  const { rarity } = achievement.tiers[unlock.tier - 1];
  return (
    <div className="toast" role="status" key={`${unlock.id}:${unlock.tier}`}>
      <BadgeArt achievement={achievement} tier={unlock.tier} />
      <div>
        <p className="badge-meta">{t('New {rarity} badge{queue}', { rarity: t(rarity), queue: queue.length > 1 && t(', {queue} more', { queue: queue.length - 1 }) })}</p>
        <h3>{t(achievement.name)}{achievement.tiers.length > 1 && ` ${t(TIER_NAMES[unlock.tier - 1])}`}</h3>
        <p>{describe(achievement, unlock.tier)}</p>
        {onShowcase && <button className="btn quiet" onClick={() => onShowcase(unlock.id)}>{t('Show on profile')}</button>}
      </div>
      <button className="toast-close" onClick={onDismiss} aria-label={t('Dismiss')}>&times;</button>
    </div>
  );
}
