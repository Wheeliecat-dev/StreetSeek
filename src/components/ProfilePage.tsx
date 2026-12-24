import { useEffect, useState } from 'react';
import { toProfile, type Account, type ServerProfile } from '../lib/account';
import { TIER_NAMES, type Achievement, type Unlock } from '../lib/achievements';
import { readCharacter } from '../lib/character';
import { modeInfo } from '../lib/gameEngine';
import type { Profile } from '../lib/player';
import { rpc } from '../lib/supabase';
import { levelOf } from '../lib/xp';
import type { Country, ModeId } from '../types/game';
import { BadgeArt } from './Badge';
import { BadgeShelf } from './BadgeShelf';
import { CharacterArt } from './CharacterArt';
import { CharacterCreator } from './CharacterCreator';
import { Page } from './Page';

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

/** Text on a player's own colour stays readable on light and dark choices alike. */
function inkOn(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 > 140 ? 'var(--night)' : 'var(--mist)';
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

  if (found === 'loading') return <Page title={username}><p role="status">Loading profile</p></Page>;
  if (found === 'error') return <Page title={username}><p>This profile could not be loaded. Try again in a moment.</p></Page>;
  if (!found) return <Page title="No such player"><p>There is no public profile called {username}.</p></Page>;

  const { xp, unlocks, stats } = found;
  const own = account.player?.profile;
  const mine = own?.username === found.profile.username ? own : null;
  // Your own changes show at once.
  const profile = mine ?? found.profile;
  const tiers = new Map<string, number>();
  for (const u of unlocks) tiers.set(u.id, Math.max(u.tier, tiers.get(u.id) ?? 0));
  const badge = (id: string) => achievements.find((a) => a.id === id);
  const showcase = profile.showcase.flatMap((id) => badge(id) ?? []);
  const nameOf = (code: string | null) => (code ? countries.get(code)?.name ?? code : 'Not enough games');
  const whole = (n: number | null) => (n === null ? 'None yet' : Math.round(n).toLocaleString('en'));
  const facts = [
    `Level ${levelOf(xp).level}`,
    profile.country && countries.get(profile.country)?.name,
    profile.favouriteMode && `Plays ${modeInfo(profile.favouriteMode as ModeId).name}`,
    `Since ${new Date(profile.createdAt).toLocaleDateString('en', { month: 'long', year: 'numeric' })}`,
  ].filter(Boolean);
  const named = (a: Achievement) => {
    const tier = tiers.get(a.id) ?? 1;
    return a.tiers.length > 1 ? `${a.name} ${TIER_NAMES[tier - 1]}` : a.name;
  };

  return (
    <Page title={profile.username}>
      <div className="profile-banner" style={{ background: profile.bannerColor, color: inkOn(profile.bannerColor) }}>
        {profile.character ? <CharacterArt character={readCharacter(profile.character)} label={`The character of ${profile.username}`} /> : (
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
              {mine.character ? 'Change your character' : 'Create your character'}
            </button>
            {mine.character && mine.country && <a className="btn" href="#/">See it on the globe</a>}
          </div>
        ))}
      {profile.bio && <p className="lede">{profile.bio}</p>}

      <BadgeShelf
        chosen={showcase} earned={achievements.filter((a) => tiers.has(a.id))} tiers={tiers} named={named}
        onSave={mine ? (ids) => account.saveProfile({ showcase: ids }) : undefined}
      />

      <section className="card">
        <dl className="figures four">
          <div><dt>Games</dt><dd>{whole(stats.games)}</dd></div>
          <div><dt>Streets</dt><dd>{whole(stats.rounds)}</dd></div>
          <div><dt>Best game</dt><dd>{whole(stats.bestGame)}</dd></div>
          <div><dt>Average street</dt><dd>{whole(stats.averageRound)}</dd></div>
          <div><dt>Best streak</dt><dd>{whole(stats.bestStreak)}</dd></div>
          <div><dt>Strongest country</dt><dd>{nameOf(stats.strongest)}</dd></div>
          <div><dt>Weakest country</dt><dd>{nameOf(stats.weakest)}</dd></div>
        </dl>
      </section>

      <h2>{tiers.size} of {achievements.length} badges</h2>
      <ul className="showcase small">
        {achievements.filter((a) => tiers.has(a.id)).map((a) => (
          <li key={a.id}><BadgeArt achievement={a} tier={tiers.get(a.id)!} />{named(a)}</li>
        ))}
      </ul>
    </Page>
  );
}
