import { useState } from 'react';
import { signIn, type Account } from '../lib/account';
import { MODES } from '../lib/gameEngine';
import { rich, t } from '../lib/language';
import type { Profile } from '../lib/player';
import { googleEnabled, googleProblem } from '../lib/google';
import type { Country, GameRecord } from '../types/game';
import { CountrySelect } from './CountrySelect';
import { Page } from './Page';

/** Runs a form action and keeps its outcome next to the form. */
function useAction(problem = '') {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(problem ? { text: problem, bad: true } : null);
  const run = async (action: () => Promise<string | void>) => {
    setBusy(true);
    setMessage(null);
    try {
      const text = await action();
      if (text) setMessage({ text, bad: false });
    } catch (e) {
      setMessage({ text: (e as Error).message, bad: true });
    } finally {
      setBusy(false);
    }
  };
  const note = message && <p className={message.bad ? 'form-error' : 'form-note'} role={message.bad ? 'alert' : 'status'}>{message.text}</p>;
  return { busy, run, note };
}

interface Props {
  account: Account;
  countries: Map<string, Country>;
  guestGames: GameRecord[];
  onImport: () => Promise<string>;
  music: boolean;
  onMusic: (on: boolean) => void;
}

export function AccountPage({ account, countries, guestGames, onImport, music, onMusic }: Props) {
  if (account.recovering) return <Page title={t('New password')}><NewPassword account={account} /></Page>;
  if (account.status === 'loading') {
    return <Page title={t('Account')}><p role="status">{t('Loading your account')}</p></Page>;
  }
  if (account.status === 'error') {
    return (
      <Page title={t('Account')}>
        <p>{t('Your account could not be loaded. You can keep playing as a guest.')}</p>
        <div className="row form-actions">
          <button className="btn primary" onClick={() => void account.reload()}>{t('Try again')}</button>
          <button className="btn" onClick={() => void account.signOut()}>{t('Sign out')}</button>
        </div>
      </Page>
    );
  }
  const profile = account.player?.profile;
  if (!profile) return <Page title={t('Sign in')}><p className="lede">{t('You never need an account to play. It keeps your history on every device and gives you a profile.')}</p><SignIn /></Page>;
  return (
    <Page title={t('Settings')}>
      <Transfer count={guestGames.length} onImport={onImport} />
      <ProfileForm key={profile.createdAt} profile={profile} account={account} countries={countries} />
      <section className="card form">
        <h2>{t('Music')}</h2>
        <p>{t('Plays 8-bit tunes in the menus, and stops as soon as a game starts. This applies to this device only.')}</p>
        <label className="field"><span>{t('Music in the menus')}</span>
          <select value={music ? 'on' : 'off'} onChange={(e) => onMusic(e.target.value === 'on')}>
            <option value="off">{t('Off')}</option>
            <option value="on">{t('On')}</option>
          </select>
        </label>
      </section>
      <Login account={account} username={profile.username} />
    </Page>
  );
}

const TITLES = { in: t('Sign in'), register: t('Create account'), link: t('Email me a link'), forgot: t('Reset password') };

export function SignIn() {
  const [form, setForm] = useState<keyof typeof TITLES>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { busy, run, note } = useAction(googleProblem());
  const withPassword = form === 'in' || form === 'register';

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    void run(() => {
      if (form === 'in') return signIn.password(email, password);
      if (form === 'register') return signIn.register(email, password);
      return form === 'link' ? signIn.link(email) : signIn.forgot(email);
    });
  };

  return (
      <form className="card form" onSubmit={submit}>
        <h2>{TITLES[form]}</h2>
        {googleEnabled && withPassword && (
          <button type="button" className="btn light" disabled={busy} onClick={() => void run(signIn.google)}>{rich('<0/>Continue with Google', {}, <GoogleMark />)}</button>
        )}
        <label className="field"><span>{t('Email')}</span>
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        {withPassword && (
          <label className="field"><span>{t('Password{form}', { form: form === 'register' && t(', at least 8 characters') })}</span>
            <input
              type="password" required minLength={form === 'register' ? 8 : undefined}
              autoComplete={form === 'register' ? 'new-password' : 'current-password'}
              value={password} onChange={(e) => setPassword(e.target.value)}
            />
          </label>
        )}
        {note}
        <button className="btn primary" disabled={busy}>{TITLES[form]}</button>
        <div className="form-links">
          {(Object.keys(TITLES) as (keyof typeof TITLES)[]).filter((k) => k !== form).map((k) => (
            <button type="button" key={k} className="btn quiet" onClick={() => setForm(k)}>{TITLES[k]}</button>
          ))}
        </div>
      </form>
  );
}

/** Google asks for its own mark on this button. */
const GoogleMark = () => (
  <svg className="google-mark" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);

function NewPassword({ account }: { account: Account }) {
  const [password, setPassword] = useState('');
  const { busy, run, note } = useAction();
  return (
    <form className="card form" onSubmit={(e) => { e.preventDefault(); void run(() => account.setPassword(password)); }}>
      <label className="field"><span>{t('New password, at least 8 characters')}</span>
        <input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      {note}
      <button className="btn primary" disabled={busy}>{t('Save password')}</button>
    </form>
  );
}

function Transfer({ count, onImport }: { count: number; onImport: () => Promise<string> }) {
  const { busy, run, note } = useAction();
  if (count === 0) return note;
  return (
    <section className="card form">
      <h2>{t('Bring your guest games')}</h2>
      <p>{t('You played {count} {count|game|games} in this browser before signing in. Move them, with the badges they earned, to your account?', { count })}</p>
      {note}
      <button className="btn primary" disabled={busy} onClick={() => void run(onImport)}>{t('Move to my account')}</button>
    </section>
  );
}

export const COLOURS = ['#ffc145', '#8fe3cb', '#b99dff', '#ff9ec4', '#f5f1ff', '#553a9c', '#2f6f73', '#a1456b'];

function Colours({ label, value, onChange }: { label: string; value: string; onChange: (c: string) => void }) {
  return (
    <fieldset className="colours">
      <legend>{label}</legend>
      {COLOURS.map((c, i) => (
        <label key={c} style={{ background: c }}>
          <input type="radio" name={label} aria-label={t('Colour {i}', { i: i + 1 })} checked={value === c} onChange={() => onChange(c)} />
        </label>
      ))}
    </fieldset>
  );
}

function ProfileForm({ profile, account, countries }: { profile: Profile; account: Account; countries: Map<string, Country> }) {
  const [draft, setDraft] = useState(profile);
  const { busy, run, note } = useAction();
  const set = (changes: Partial<Profile>) => setDraft({ ...draft, ...changes });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const { username, bio, country, avatarColor, bannerColor, favouriteMode, visibility } = draft;
      await account.saveProfile({ username, bio, country, avatarColor, bannerColor, favouriteMode, visibility });
      return t('Profile saved.');
    });
  };

  return (
    <form className="card form" onSubmit={submit}>
      <h2>{t('Profile')}</h2>
      <p><a href={`#/u/${profile.username}`}>{t('See your profile page')}</a></p>
      <label className="field"><span>{t('Username, 3 to 20 letters, numbers or underscores')}</span>
        <input required pattern="[A-Za-z0-9_]{3,20}" autoComplete="username" value={draft.username} onChange={(e) => set({ username: e.target.value })} />
      </label>
      <label className="field"><span>{t('About you')}</span>
        <textarea maxLength={280} rows={3} value={draft.bio} onChange={(e) => set({ bio: e.target.value })} />
      </label>
      <CountrySelect label={t('Home country')} countries={countries} value={draft.country ?? ''} onChange={(c) => set({ country: c || null })} />
      <label className="field"><span>{t('Favourite mode')}</span>
        <select value={draft.favouriteMode ?? ''} onChange={(e) => set({ favouriteMode: e.target.value || null })}>
          <option value="">{t('Not set')}</option>
          {MODES.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </label>
      <Colours label={t('Avatar colour')} value={draft.avatarColor} onChange={(avatarColor) => set({ avatarColor })} />
      <Colours label={t('Banner colour')} value={draft.bannerColor} onChange={(bannerColor) => set({ bannerColor })} />
      <label className="field"><span>{t('Who can see your profile')}</span>
        <select value={draft.visibility} onChange={(e) => set({ visibility: e.target.value as Profile['visibility'] })}>
          <option value="public">{t('Everyone')}</option>
          <option value="private">{t('Only me')}</option>
        </select>
      </label>
      {note}
      <button className="btn primary" disabled={busy}>{t('Save profile')}</button>
    </form>
  );
}

function Login({ account, username }: { account: Account; username: string }) {
  const [confirm, setConfirm] = useState<string | null>(null);
  const { busy, run, note } = useAction();
  return (
    <section className="card form">
      <h2>{t('Login')}</h2>
      <p>{t('Signed in as {email}.', { email: account.email })}</p>
      <button className="btn" disabled={busy} onClick={() => void run(account.signOut)}>{t('Sign out')}</button>
      {confirm === null ? (
        <button className="btn quiet" onClick={() => setConfirm('')}>{t('Delete my account')}</button>
      ) : (
        <form className="form" onSubmit={(e) => { e.preventDefault(); void run(account.remove); }}>
          <p>{rich('This erases your profile, games and badges for good. Type <0>{username}</0> to confirm.', { username }, <b />)}</p>
          <label className="field"><span>{t('Username')}</span>
            <input value={confirm} autoComplete="off" onChange={(e) => setConfirm(e.target.value)} />
          </label>
          <div className="row form-actions">
            <button className="btn" disabled={busy || confirm !== username}>{t('Delete forever')}</button>
            <button type="button" className="btn quiet" onClick={() => setConfirm(null)}>{t('Keep my account')}</button>
          </div>
        </form>
      )}
      {note}
    </section>
  );
}
