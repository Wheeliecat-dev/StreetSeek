import { useEffect, useState } from 'react';
import type { Account } from '../lib/account';
import { readCharacter } from '../lib/character';
import { friendLink, keepInvitation, spaced, takeInvitation, useFriendList } from '../lib/friends';
import { rich, t } from '../lib/language';
import { rpc } from '../lib/supabase';
import { levelOf } from '../lib/xp';
import type { Country } from '../types/game';
import { SignIn } from './AccountPage';
import { CharacterArt } from './CharacterArt';
import { Page } from './Page';
import '../friends.css';

interface Props {
  account: Account;
  countries: Map<string, Country>;
  /** The code in a friend's link. */
  invitation?: string;
}

/** Your code and friends, or the page a friend's link leads to. */
export function FriendsPage({ account, countries, invitation }: Props) {
  const guest = account.status === 'guest';
  useEffect(() => {
    if (invitation && guest) keepInvitation(invitation);
  }, [invitation, guest]);

  if (account.status === 'loading') return <Page title={t('Friends')}><p role="status">{t('Loading your account')}</p></Page>;
  if (!account.player) {
    return (
      <Page title={invitation ? t('A friend invites you') : t('Friends')}>
        <p className="lede">
          {invitation ? t('Sign in or create an account to become friends.') : t('Sign in to add friends, see them on your globe and invite them to duels.')}
        </p>
        <SignIn />
      </Page>
    );
  }
  return invitation
    ? <Invitation key={invitation} code={invitation} />
    : <Overview countries={countries} country={account.player.profile!.country} username={account.player.profile!.username} />;
}

interface Inviter { username: string; character: string | null; own: boolean; already: boolean }

function Invitation({ code }: { code: string }) {
  const friends = useFriendList();
  const [inviter, setInviter] = useState<Inviter | null | 'loading' | 'error'>('loading');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    let current = true;
    takeInvitation();
    rpc<Inviter | null>('friend_of_code', { p_code: code }).then(
      (found) => current && setInviter(found),
      () => current && setInviter('error'),
    );
    return () => { current = false; };
  }, [code]);

  if (inviter === 'loading') return <Page title={t('Friends')}><p role="status">{t('Loading the invitation')}</p></Page>;
  if (inviter === 'error') return <Page title={t('Friends')}><p>{t('The invitation could not be loaded. Try again in a moment.')}</p></Page>;
  if (!inviter) {
    return <Page title={t('This link no longer works')}><p>{rich('Ask your friend for a new one. <0>Your friends</0>', {}, <a href="#/friends" />)}</p></Page>;
  }
  if (inviter.own) {
    return <Page title={t('This is your own link')}><p>{rich('Send it to a friend. <0>Your friends</0>', {}, <a href="#/friends" />)}</p></Page>;
  }

  const add = async () => {
    setBusy(true);
    setProblem('');
    try {
      await rpc('add_friend', { p_code: code });
      await friends?.reload();
      setInviter({ ...inviter, already: true });
    } catch (e) {
      setProblem((e as Error).message);
    }
    setBusy(false);
  };

  return (
    <Page title={inviter.already ? t('You and {username} are friends', { username: inviter.username }) : t('Become friends with {username}?', { username: inviter.username })}>
      <section className="card friend-invitation">
        <CharacterArt character={readCharacter(inviter.character)} />
        <div>
          <p>
            {inviter.already
              ? t('You can find each other on the globe and invite each other to duels.')
              : t('You will see each other on the globe, with your home country, statistics and badges, also if your profile is private.')}
          </p>
          {problem && <p className="form-error" role="alert">{problem}</p>}
          <div className="row">
            {inviter.already
              ? <><a className="btn primary" href="#/">{t('See the globe')}</a><a className="btn" href="#/friends">{t('All friends')}</a></>
              : <><button className="btn primary" disabled={busy} onClick={() => void add()}>{t('Add friend')}</button><a className="btn quiet" href="#/">{t('Not now')}</a></>}
          </div>
        </div>
      </section>
    </Page>
  );
}

function Overview({ countries, country, username }: { countries: Map<string, Country>; country: string | null; username: string }) {
  const friends = useFriendList();
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState<{ good: boolean; text: string } | null>(null);
  const [leaving, setLeaving] = useState('');
  const { list, code, failed, reload } = friends!;

  useEffect(() => { void reload(); }, [reload]);

  /** Runs one change, then shows how things stand now. */
  const change = async (step: () => Promise<string>) => {
    setBusy(true);
    setNote(null);
    try {
      const text = await step();
      await reload();
      setNote(text ? { good: true, text } : null);
    } catch (e) {
      setNote({ good: false, text: (e as Error).message });
    }
    setBusy(false);
  };

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    void change(async () => {
      const name = await rpc<string>('add_friend', { p_code: typed });
      setTyped('');
      return t('You and {name} are friends now.', { name });
    });
  };
  const renew = () => void change(async () => {
    await rpc('renew_friend_code');
    setCopied(false);
    return t('You have a new code. The old code and link no longer work.');
  });
  const remove = (name: string) => void change(async () => {
    await rpc('remove_friend', { p_username: name });
    setLeaving('');
    return t('{name} is no longer your friend.', { name });
  });

  if (!list || !code) {
    return (
      <Page title={t('Friends')}>
        {failed
          ? <><p>{t('Your friends could not be loaded.')}</p><button className="btn" onClick={() => void reload()}>{t('Try again')}</button></>
          : <p role="status">{t('Loading your friends')}</p>}
      </Page>
    );
  }
  const link = friendLink(code);
  const copy = () => navigator.clipboard.writeText(link).then(() => setCopied(true), () => {});

  return (
    <Page title={t('Friends')}>
      <p className="lede">{t('Friends stand on your globe. Press one to see how they are doing or to invite them to a duel.')}</p>
      {note && <p className={note.good ? 'form-note' : 'form-error'} role={note.good ? 'status' : 'alert'}>{note.text}</p>}
      <div className="duel-setup">
        <section className="card form">
          <h2>{t('Invite a friend')}</h2>
          <p className="room-code friend-code" aria-label={t('Your friend code {value}', { value: [...code].join(' ') })}>{spaced(code)}</p>
          <label className="field"><span>{t('Your invitation link')}</span>
            <input readOnly value={link} onFocus={(e) => e.target.select()} />
          </label>
          <button className="btn primary" onClick={copy}>{copied ? t('Link copied') : t('Copy link')}</button>
          <p className="dim">{t('Anyone with this code or link can become your friend. Friends see your profile, even if it is private.')}</p>
          <button className="btn quiet" disabled={busy} onClick={renew}>{t('Make a new code')}</button>
        </section>
        <form className="card form" onSubmit={add}>
          <h2>{t('Add with a code')}</h2>
          <label className="field"><span>{t('Friend code')}</span>
            <input
              className="room-code" required maxLength={12} autoComplete="off" autoCapitalize="characters" spellCheck={false}
              value={typed} onChange={(e) => setTyped(e.target.value.toUpperCase())}
            />
          </label>
          <button className="btn primary" disabled={busy}>{t('Add friend')}</button>
        </form>
      </div>
      {!country && (
        <p className="duel-active">{rich('Pick a home country, so your friends can find you on their globe. <0>Go to your profile</0>', {}, <a className="btn" href={`#/u/${username}`} />)}</p>
      )}
      <h2>{list.length ? t('{n} {n|friend|friends}', { n: list.length }) : t('No friends yet')}</h2>
      {list.length === 0 && <p>{t('Send your link to somebody you know. They appear here as soon as they accept.')}</p>}
      <ul className="friend-list">
        {list.map((f) => (
          <li key={f.username} className="card">
            <span className="friend-face"><CharacterArt character={readCharacter(f.character)} head /></span>
            <p>
              <a href={`#/u/${f.username}`}><b>{f.username}</b></a>
              <span>{t('Level {level}, {word}', { level: levelOf(f.xp).level, word: f.country ? countries.get(f.country)?.name ?? f.country : t('not on the globe without a home country') })}</span>
            </p>
            {leaving === f.username ? (
              <div className="row">
                <button className="btn light" disabled={busy} onClick={() => remove(f.username)}>{t('Remove friend')}</button>
                <button className="btn" autoFocus onClick={() => setLeaving('')}>{t('Keep')}</button>
              </div>
            ) : (
              <div className="row">
                <a className="btn" href={`#/invite/${f.username}`}>{t('Invite to a room')}</a>
                <button className="btn quiet" onClick={() => setLeaving(f.username)} aria-label={t('Remove {username}', { username: f.username })}>{t('Remove')}</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </Page>
  );
}
