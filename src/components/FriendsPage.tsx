import { useEffect, useState } from 'react';
import type { Account } from '../lib/account';
import { readCharacter } from '../lib/character';
import { friendLink, keepInvitation, spaced, takeInvitation, useFriendList } from '../lib/friends';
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

  if (account.status === 'loading') return <Page title="Friends"><p role="status">Loading your account</p></Page>;
  if (!account.player) {
    return (
      <Page title={invitation ? 'A friend invites you' : 'Friends'}>
        <p className="lede">
          {invitation ? 'Sign in or create an account to become friends.' : 'Sign in to add friends, see them on your globe and invite them to duels.'}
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

  if (inviter === 'loading') return <Page title="Friends"><p role="status">Loading the invitation</p></Page>;
  if (inviter === 'error') return <Page title="Friends"><p>The invitation could not be loaded. Try again in a moment.</p></Page>;
  if (!inviter) {
    return <Page title="This link no longer works"><p>Ask your friend for a new one. <a href="#/friends">Your friends</a></p></Page>;
  }
  if (inviter.own) {
    return <Page title="This is your own link"><p>Send it to a friend. <a href="#/friends">Your friends</a></p></Page>;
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
    <Page title={inviter.already ? `You and ${inviter.username} are friends` : `Become friends with ${inviter.username}?`}>
      <section className="card friend-invitation">
        <CharacterArt character={readCharacter(inviter.character)} />
        <div>
          <p>
            {inviter.already
              ? 'You can find each other on the globe and invite each other to duels.'
              : 'You will see each other on the globe, with your home country, statistics and badges, also if your profile is private.'}
          </p>
          {problem && <p className="form-error" role="alert">{problem}</p>}
          <div className="row">
            {inviter.already
              ? <><a className="btn primary" href="#/">See the globe</a><a className="btn" href="#/friends">All friends</a></>
              : <><button className="btn primary" disabled={busy} onClick={() => void add()}>Add friend</button><a className="btn quiet" href="#/">Not now</a></>}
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
      return `You and ${name} are friends now.`;
    });
  };
  const renew = () => void change(async () => {
    await rpc('renew_friend_code');
    setCopied(false);
    return 'You have a new code. The old code and link no longer work.';
  });
  const remove = (name: string) => void change(async () => {
    await rpc('remove_friend', { p_username: name });
    setLeaving('');
    return `${name} is no longer your friend.`;
  });

  if (!list || !code) {
    return (
      <Page title="Friends">
        {failed
          ? <><p>Your friends could not be loaded.</p><button className="btn" onClick={() => void reload()}>Try again</button></>
          : <p role="status">Loading your friends</p>}
      </Page>
    );
  }
  const link = friendLink(code);
  const copy = () => navigator.clipboard.writeText(link).then(() => setCopied(true), () => {});

  return (
    <Page title="Friends">
      <p className="lede">Friends stand on your globe. Press one to see how they are doing or to invite them to a duel.</p>
      {note && <p className={note.good ? 'form-note' : 'form-error'} role={note.good ? 'status' : 'alert'}>{note.text}</p>}
      <div className="duel-setup">
        <section className="card form">
          <h2>Invite a friend</h2>
          <p className="room-code friend-code" aria-label={`Your friend code ${[...code].join(' ')}`}>{spaced(code)}</p>
          <label className="field"><span>Your invitation link</span>
            <input readOnly value={link} onFocus={(e) => e.target.select()} />
          </label>
          <button className="btn primary" onClick={copy}>{copied ? 'Link copied' : 'Copy link'}</button>
          <p className="dim">Anyone with this code or link can become your friend. Friends see your profile, even if it is private.</p>
          <button className="btn quiet" disabled={busy} onClick={renew}>Make a new code</button>
        </section>
        <form className="card form" onSubmit={add}>
          <h2>Add with a code</h2>
          <label className="field"><span>Friend code</span>
            <input
              className="room-code" required maxLength={12} autoComplete="off" autoCapitalize="characters" spellCheck={false}
              value={typed} onChange={(e) => setTyped(e.target.value.toUpperCase())}
            />
          </label>
          <button className="btn primary" disabled={busy}>Add friend</button>
        </form>
      </div>
      {!country && (
        <p className="duel-active">Pick a home country, so your friends can find you on their globe. <a className="btn" href={`#/u/${username}`}>Go to your profile</a></p>
      )}
      <h2>{list.length ? `${list.length} ${list.length === 1 ? 'friend' : 'friends'}` : 'No friends yet'}</h2>
      {list.length === 0 && <p>Send your link to somebody you know. They appear here as soon as they accept.</p>}
      <ul className="friend-list">
        {list.map((f) => (
          <li key={f.username} className="card">
            <span className="friend-face"><CharacterArt character={readCharacter(f.character)} head /></span>
            <p>
              <a href={`#/u/${f.username}`}><b>{f.username}</b></a>
              <span>Level {levelOf(f.xp).level}, {f.country ? countries.get(f.country)?.name ?? f.country : 'not on the globe without a home country'}</span>
            </p>
            {leaving === f.username ? (
              <div className="row">
                <button className="btn light" disabled={busy} onClick={() => remove(f.username)}>Remove friend</button>
                <button className="btn" autoFocus onClick={() => setLeaving('')}>Keep</button>
              </div>
            ) : (
              <div className="row">
                <a className="btn" href={`#/invite/${f.username}`}>Invite to a room</a>
                <button className="btn quiet" onClick={() => setLeaving(f.username)} aria-label={`Remove ${f.username}`}>Remove</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </Page>
  );
}
