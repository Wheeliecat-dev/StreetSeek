import { createContext, useContext, useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import type { Account } from '../lib/account';
import { t } from '../lib/language';
import type { Player } from '../lib/player';
import { accountsEnabled } from '../lib/supabase';
import { levelOf } from '../lib/xp';
import '../account-menu.css';

/** Who is playing, for the top bar of every screen. */
export const WhoContext = createContext<{ account: Account; player: Player } | null>(null);

/** Top right of every screen: level and account menu, or a way to sign in. */
export function AccountMenu({ guestLevel = false }: { guestLevel?: boolean }) {
  const who = useContext(WhoContext);
  if (!who) return null;
  const { account, player } = who;
  if (player.profile) return <Menu player={player} username={player.profile.username} signOut={account.signOut} />;
  return (
    <div className="account-menu">
      {guestLevel && <a className="level" href="#/stats"><Level xp={player.xp} /></a>}
      {accountsEnabled && account.status !== 'loading' && <a className="btn" href="#/account">{t('Sign in')}</a>}
    </div>
  );
}

function Level({ xp, name }: { xp: number; name?: string }) {
  const { level, into, needed } = levelOf(xp);
  return (
    <>
      {name && <b>{name}</b>}
      <span>{t('{into} of {needed} XP', { into, needed })}</span>
      <i style={{ '--part': `${(into / needed) * 100}%` } as CSSProperties} role="img" aria-label={t('Level {level}', { level })}>{level}</i>
    </>
  );
}

function Menu({ player, username, signOut }: { player: Player; username: string; signOut: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [problem, setProblem] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  const { level, into, needed } = levelOf(player.xp);

  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  const leave = () => {
    setProblem('');
    signOut().catch((e: Error) => setProblem(e.message));
  };

  return (
    <div className="account-menu" ref={box}>
      <button ref={button} className="level" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        <Level xp={player.xp} name={username} />
      </button>
      <div id={id} className="account-panel" hidden={!open}>
        <p><b>{username}</b><span>{t('Level {level}, {into} of {needed} XP', { level, into, needed })}</span></p>
        <ul onClick={(e) => { if ((e.target as Element).closest('a')) setOpen(false); }}>
          <li><a href={`#/u/${username}`}>{t('Profile')}</a></li>
          <li><a href="#/friends">{t('Friends')}</a></li>
          <li><a href="#/stats">{t('Statistics')}</a></li>
          <li><a href="#/badges">{t('Badges')}</a></li>
          <li><a href="#/account">{t('Settings')}</a></li>
          <li><button onClick={leave}>{t('Sign out')}</button></li>
        </ul>
        {problem && <p className="form-error" role="alert">{problem}</p>}
      </div>
    </div>
  );
}
