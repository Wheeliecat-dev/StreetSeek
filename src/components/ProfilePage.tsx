import { useEffect, useState } from 'react';
import { toProfile, type Account, type ServerProfile } from '../lib/account';
import { TIER_NAMES, type Achievement, type Unlock } from '../lib/achievements';
import { readCharacter } from '../lib/character';
import { inkOn } from '../lib/format';
import { modeInfo } from '../lib/gameEngine';
import { LANGUAGE, t } from '../lib/language';
import type { Profile } from '../lib/player';
import { rpc } from '../lib/supabase';
import { levelOf } from '../lib/xp';
import type { Country, ModeId } from '../types/game';
import { BadgeArt } from './Badge';
import { BadgeShelf } from './BadgeShelf';
import { CharacterArt } from './CharacterArt';
import { CharacterCreator } from './CharacterCreator';
import { Page } from './Page';
import { PlayerSafety } from './PlayerSafety';

interface Loaded {
  profile: Profile;
  xp: number;
  unlocks: Unlock[];
  stats: {
    games: number; rounds: number; averageRound: number | null; bestGame: number | null;
    bestStreak: number | null; strongest: string | null; weakest: string | null;
  };
}

interface Props {
  username: string;
  account: Account;
  achievements: Achievement[];
  countries: Map<string, Country>;
}

export function ProfilePage({ username, account, achievements, countries }: Props) {
  const [found, setFound] = useState<Loaded | null | 'loading' | 'error'>('loading');
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    let current = true;
    setFound('loading');
    setEditing(false);
    rpc<Omit<Loaded, 'profile'> & { profile: ServerProfile } | null>('get_profile', { p_username: username }).then(
      (p) => current && setFound(p && { ...p, profile: toProfile(p.profile) }),
      () => current && setFound('error'),
    );
    return () => { current = false; };
  }, [username]);

  if (found === 'loading') return <Page title={username}><p role="status">{t('Loading profile')}</p></Page>;
  if (found === 'error') return <Page title={username}><p>{t('This profile could not be loaded. Try again in a moment.')}</p></Page>;
  const signedIn = Boolean(account.player?.profile);
  // Also for a private profile: you can meet its owner in a duel.
  if (!found) {
    return (
      <Page title={t('No such player')}>
        <p>{t('There is no public profile called {username}.', { username })}</p>
        {signedIn && <PlayerSafety key={username} username={username} />}
      </Page>
    );
  }

  const { xp, unlocks, stats } = found;
  const own = account.player?.profile;
  const mine = own?.username === found.profile.username ? own : null;
  // Your own changes show at once.
  const profile = mine ?? found.profile;
  const tiers = new Map<string, number>();
  for (const u of unlocks) tiers.set(u.id, Math.max(u.tier, tiers.get(u.id) ?? 0));
  const badge = (id: string) => achievements.find((a) => a.id === id);
  const showcase = profile.showcase.flatMap((id) => badge(id) ?? []);
  const nameOf = (code: string | null) => (code ? countries.get(code)?.name ?? code : t('Not enough games'));
  const whole = (n: number | null) => (n === null ? t('None yet') : Math.round(n).toLocaleString(LANGUAGE));
  const facts = [
    t('Level {level}', { level: levelOf(xp).level }),
    profile.country && countries.get(profile.country)?.name,
    profile.favouriteMode && t('Plays {value}', { value: modeInfo(profile.favouriteMode as ModeId).name }),
    t('Since {value}', { value: new Date(profile.createdAt).toLocaleDateString(LANGUAGE, { month: 'long', year: 'numeric' }) }),
  ].filter(Boolean);
  const named = (a: Achievement) => {
    const tier = tiers.get(a.id) ?? 1;
    return a.tiers.length > 1 ? `${t(a.name)} ${t(TIER_NAMES[tier - 1])}` : t(a.name);
  };

  return (
    <Page title={profile.username}>
      <div className="profile-banner" style={{ background: profile.bannerColor, color: inkOn(profile.bannerColor) }}>
        {profile.character ? <CharacterArt character={readCharacter(profile.character)} label={t('The character of {username}', { username: profile.username })} /> : (
          <span className="avatar" style={{ background: profile.avatarColor, color: inkOn(profile.avatarColor) }} aria-hidden="true">
            {profile.username[0].toUpperCase()}
          </span>
        )}
        <ul className="profile-facts">{facts.map((f) => <li key={String(f)}>{f}</li>)}</ul>
      </div>
      {mine && (editing
        ? <CharacterCreator profile={mine} account={account} countries={countries} onClose={() => setEditing(false)} />
        : (
          <div className="row profile-edit">
            <button className={mine.character ? 'btn' : 'btn primary'} onClick={() => setEditing(true)}>
              {mine.character ? t('Change your character') : t('Create your character')}
            </button>
            {mine.character && mine.country && <a className="btn" href="#/">{t('See it on the globe')}</a>}
          </div>
        ))}
      {profile.bio && <p className="lede">{profile.bio}</p>}

      <BadgeShelf
        chosen={showcase} earned={achievements.filter((a) => tiers.has(a.id))} tiers={tiers} named={named}
        onSave={mine ? (ids) => account.saveProfile({ showcase: ids }) : undefined}
      />

      <section className="card">
        <dl className="figures four">
          <div><dt>{t('Games')}</dt><dd>{whole(stats.games)}</dd></div>
          <div><dt>{t('Streets')}</dt><dd>{whole(stats.rounds)}</dd></div>
          <div><dt>{t('Best game')}</dt><dd>{whole(stats.bestGame)}</dd></div>
          <div><dt>{t('Average street')}</dt><dd>{whole(stats.averageRound)}</dd></div>
          <div><dt>{t('Best streak')}</dt><dd>{whole(stats.bestStreak)}</dd></div>
          <div><dt>{t('Strongest country')}</dt><dd>{nameOf(stats.strongest)}</dd></div>
          <div><dt>{t('Weakest country')}</dt><dd>{nameOf(stats.weakest)}</dd></div>
        </dl>
      </section>

      <h2>{t('{tiers} of {achievements} badges', { tiers: tiers.size, achievements: achievements.length })}</h2>
      <ul className="showcase small">
        {achievements.filter((a) => tiers.has(a.id)).map((a) => (
          <li key={a.id}><BadgeArt achievement={a} tier={tiers.get(a.id)!} />{named(a)}</li>
        ))}
      </ul>
      {signedIn && !mine && <PlayerSafety key={profile.username} username={profile.username} />}
    </Page>
  );
}
