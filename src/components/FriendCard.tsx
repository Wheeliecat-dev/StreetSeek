import { useEffect, useRef, useState } from 'react';
import { readCharacter } from '../lib/character';
import type { Friend } from '../lib/friends';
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
  const whole = (n: number | null | undefined) => (stats ? n == null ? 'None yet' : Math.round(n).toLocaleString('en') : '…');
  const nameOf = (code: string) => countries.get(code)?.name ?? code;

  return (
    <aside className="friend-card" aria-label={username}>
      <button ref={close} className="toast-close" onClick={onClose} aria-label="Close">&times;</button>
      <header>
        <CharacterArt character={readCharacter(friend.character)} />
        <div>
          <h2>{username}</h2>
          <p>Level {levelOf(xp).level}{country && `, ${nameOf(country)}`}</p>
        </div>
      </header>
      {found === null ? <p className="form-error">The statistics could not be loaded.</p> : (
        <dl className="figures">
          <div><dt>Games</dt><dd>{whole(stats?.games)}</dd></div>
          <div><dt>Best game</dt><dd>{whole(stats?.bestGame)}</dd></div>
          <div><dt>Average street</dt><dd>{whole(stats?.averageRound)}</dd></div>
          <div><dt>Best streak</dt><dd>{whole(stats?.bestStreak)}</dd></div>
          <div><dt>Badges</dt><dd>{found === 'loading' ? '…' : new Set(found.unlocks.map((u) => u.id)).size}</dd></div>
          <div><dt>Your duels</dt><dd>{won + lost ? `${won} won, ${lost} lost` : 'None yet'}</dd></div>
        </dl>
      )}
      <a className="btn primary" href={`#/invite/${username}`}>Invite to a room</a>
      <a className="btn" href={`#/u/${username}`}>Full profile</a>
    </aside>
  );
}
