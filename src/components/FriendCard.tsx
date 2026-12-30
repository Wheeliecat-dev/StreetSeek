import { useEffect, useRef, useState } from 'react';
import { readCharacter } from '../lib/character';
import type { Friend } from '../lib/friends';
import { LANGUAGE, t } from '../lib/language';
import { rpc } from '../lib/supabase';
import { levelOf } from '../lib/xp';
import type { Country } from '../types/game';
import { CharacterArt } from './CharacterArt';

interface Loaded {
  unlocks: { id: string }[];
  stats: { games: number; averageRound: number | null; bestGame: number | null; bestStreak: number | null; strongest: string | null };
}

/** What you see of a friend after pressing them on the globe. */
export function FriendCard({ friend, countries, onClose }: { friend: Friend; countries: Map<string, Country>; onClose: () => void }) {
  const { username, country, xp, won, lost } = friend;
  const [found, setFound] = useState<Loaded | null | 'loading'>('loading');
  const close = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let current = true;
    setFound('loading');
    close.current?.focus({ preventScroll: true });
    rpc<Loaded | null>('get_profile', { p_username: username }).then(
      (p) => current && setFound(p),
      () => current && setFound(null),
    );
    return () => { current = false; };
  }, [username]);

  useEffect(() => {
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [onClose]);

  const stats = found && found !== 'loading' ? found.stats : null;
  const whole = (n: number | null | undefined) => (stats ? n == null ? t('None yet') : Math.round(n).toLocaleString(LANGUAGE) : '…');
  const nameOf = (code: string) => countries.get(code)?.name ?? code;

  return (
    <aside className="friend-card" aria-label={username}>
      <button ref={close} className="toast-close" onClick={onClose} aria-label={t('Close')}>&times;</button>
      <header>
        <CharacterArt character={readCharacter(friend.character)} />
        <div>
          <h2>{username}</h2>
          <p>{t('Level {level}{country}', { level: levelOf(xp).level, country: country && `, ${nameOf(country)}` })}</p>
        </div>
      </header>
      {found === null ? <p className="form-error">{t('The statistics could not be loaded.')}</p> : (
        <dl className="figures">
          <div><dt>{t('Games')}</dt><dd>{whole(stats?.games)}</dd></div>
          <div><dt>{t('Best game')}</dt><dd>{whole(stats?.bestGame)}</dd></div>
          <div><dt>{t('Average street')}</dt><dd>{whole(stats?.averageRound)}</dd></div>
          <div><dt>{t('Best streak')}</dt><dd>{whole(stats?.bestStreak)}</dd></div>
          <div><dt>{t('Badges')}</dt><dd>{found === 'loading' ? '…' : new Set(found.unlocks.map((u) => u.id)).size}</dd></div>
          <div><dt>{t('Your duels')}</dt><dd>{won + lost ? t('{won} won, {lost} lost', { won, lost }) : t('None yet')}</dd></div>
        </dl>
      )}
      <a className="btn primary" href={`#/invite/${username}`}>{t('Invite to a room')}</a>
      <a className="btn" href={`#/u/${username}`}>{t('Full profile')}</a>
      <a className="friend-safety" href={`#/u/${username}/safety`}>{t('Report or block')}</a>
    </aside>
  );
}
