import type { User } from '@supabase/supabase-js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GameRecord } from '../types/game';
import type { Unlock } from './achievements';
import { t } from './language';
import { SHOWCASE_LIMIT, type Player, type Profile } from './player';
import { askGoogle, finishGoogle } from './google';
import { dropBatch, takeBatch, type PixelProgress } from './pixelProgress';
import { clearGuest } from './storage';
import { accountsEnabled, rpc, supabase } from './supabase';

export interface ServerProfile {
  username: string;
  bio: string;
  country: string | null;
  avatar_color: string;
  banner_color: string;
  favourite_mode: string | null;
  visibility: Profile['visibility'];
  showcase: string[];
  character: string | null;
  created_at: string;
}

export const toProfile = (p: ServerProfile): Profile => ({
  username: p.username, bio: p.bio, country: p.country, avatarColor: p.avatar_color, bannerColor: p.banner_color,
  favouriteMode: p.favourite_mode, visibility: p.visibility, showcase: p.showcase.slice(0, SHOWCASE_LIMIT), character: p.character, createdAt: p.created_at,
});

const COLUMNS = {
  username: 'username', bio: 'bio', country: 'country', avatarColor: 'avatar_color', bannerColor: 'banner_color',
  favouriteMode: 'favourite_mode', visibility: 'visibility', showcase: 'showcase', character: 'character',
} as const;
export type ProfileChanges = Partial<Pick<Profile, keyof typeof COLUMNS>>;

export interface Account {
  /** "loading" lasts until a stored login has been checked. */
  status: 'off' | 'loading' | 'guest' | 'signed-in' | 'error';
  email: string | null;
  player: Player | null;
  /** The player followed a password reset link and must choose a new one. */
  recovering: boolean;
  /** Resolves to the fresh player, or null when that failed. */
  reload: () => Promise<Player | null>;
  /** Shows a finished street right away, without fetching the history again. */
  applyRound: (game: GameRecord, unlocked: Unlock[], xp: number) => void;
  saveProfile: (changes: ProfileChanges) => Promise<void>;
  importGuest: (games: GameRecord[]) => Promise<{ added: number; unlocked: Unlock[] }>;
  /** Moves the progress in Pixel Cities from this browser to the account. What fails stays here for the next time. */
  savePixel: () => Promise<void>;
  setPassword: (password: string) => Promise<void>;
  signOut: () => Promise<void>;
  remove: () => Promise<void>;
}

const fetchPlayer = async (): Promise<Player> => {
  const p = await rpc<Omit<Player, 'profile'> & { profile: ServerProfile } | null>('my_player');
  if (!p) throw new Error(t('This account has no profile'));
  return { ...p, profile: toProfile(p.profile) };
};

export function useAccount(): Account {
  const [user, setUser] = useState<User | null>(null);
  const [player, setPlayer] = useState<Player | null>(null);
  const [status, setStatus] = useState<Account['status']>(accountsEnabled ? 'loading' : 'off');
  const [recovering, setRecovering] = useState(false);
  const userId = useRef<string | null>(null);
  const savingPixel = useRef(false);

  const load = useCallback(async (): Promise<Player | null> => {
    const id = userId.current;
    try {
      const loaded = await fetchPlayer();
      if (userId.current !== id) return null;
      setPlayer(loaded);
      setStatus('signed-in');
      return loaded;
    } catch {
      // A failed refresh keeps what is already on screen.
      if (userId.current === id) setStatus((s) => (s === 'signed-in' ? s : 'error'));
      return null;
    }
  }, []);

  useEffect(() => {
    if (!accountsEnabled) return;
    let stop = () => {};
    let cancelled = false;
    supabase().then(async (client) => {
      await finishGoogle(client);
      if (cancelled) return;
      const { data } = client.auth.onAuthStateChange((event, session) => {
        if (event === 'PASSWORD_RECOVERY') setRecovering(true);
        const next = session?.user ?? null;
        setUser(next);
        // This event also fires when the tab regains focus, with the same user.
        if ((next?.id ?? null) === userId.current && event !== 'INITIAL_SESSION') return;
        userId.current = next?.id ?? null;
        setPlayer(null);
        setStatus(next ? 'loading' : 'guest');
        // Supabase holds a lock during this callback, so its API must be used later.
        if (next) setTimeout(() => void load(), 0);
      });
      stop = () => data.subscription.unsubscribe();
    }).catch(() => setStatus('error'));
    return () => {
      cancelled = true;
      stop();
    };
  }, [load]);

  const savePixel = useCallback(async () => {
    if (savingPixel.current) return;
    savingPixel.current = true;
    const id = userId.current;
    try {
      // More may have been added while the last batch was on its way.
      for (let batch = takeBatch(); batch && id && userId.current === id; batch = takeBatch()) {
        const saved = await rpc<PixelProgress>('save_pixel', { p_batch: batch.id, p_progress: batch.progress });
        dropBatch(batch.id);
        // A badge the database does not know yet stays until the page closes. Otherwise it would be earned again at once.
        const unknown = batch.progress.badges.filter((u) => !saved.badges.some((s) => s.id === u.id && s.tier === u.tier));
        const pixel = { ...saved, badges: [...saved.badges, ...unknown] };
        if (userId.current !== id) return;
        const badges = new Set(pixel.badges.map((u) => u.id));
        setPlayer((p) => p && { ...p, pixel, unlocks: [...p.unlocks.filter((u) => !badges.has(u.id)), ...pixel.badges] });
      }
    } catch {
      // Offline, for example. The batch waits in the browser.
    } finally {
      savingPixel.current = false;
    }
  }, []);

  return useMemo<Account>(() => ({
    status, email: user?.email ?? null, player, recovering,
    reload: load,
    applyRound: (game, unlocked, xp) => setPlayer((p) => p && {
      ...p, xp, unlocks: [...p.unlocks, ...unlocked], games: [...p.games.filter((g) => g.id !== game.id), game],
    }),
    saveProfile: async (changes) => {
      const row = Object.fromEntries(
        Object.entries(changes).map(([k, v]) => [COLUMNS[k as keyof typeof COLUMNS], v]));
      const { error } = await (await supabase()).from('profiles').update(row).eq('id', user!.id);
      if (error?.code === '23505') throw new Error(t('That username is taken'));
      if (error) throw new Error(error.message);
      setPlayer((p) => p && { ...p, profile: { ...p.profile!, ...changes } });
    },
    importGuest: async (games) => {
      const result = await rpc<{ added: number; unlocked: Unlock[] }>('import_games', { p_games: games });
      clearGuest();
      await load();
      return result;
    },
    savePixel,
    setPassword: async (password) => {
      const { error } = await (await supabase()).auth.updateUser({ password });
      if (error) throw new Error(error.message);
      setRecovering(false);
    },
    signOut: async () => {
      const { error } = await (await supabase()).auth.signOut({ scope: 'local' });
      if (error) throw new Error(error.message);
    },
    remove: async () => {
      await rpc('delete_account');
      await (await supabase()).auth.signOut({ scope: 'local' });
    },
  }), [status, user, player, recovering, load, savePixel]);
}

const home = () => window.location.origin + import.meta.env.BASE_URL;

/** Every way to get in. Each returns a message for the player, if there is one. */
export const signIn = {
  password: async (email: string, password: string) => {
    const { error } = await (await supabase()).auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    return '';
  },
  register: async (email: string, password: string) => {
    const { data, error } = await (await supabase()).auth.signUp({
      email, password, options: { emailRedirectTo: home() },
    });
    if (error) throw new Error(error.message);
    return data.session ? '' : t('Check your inbox and follow the link to confirm your address.');
  },
  link: async (email: string) => {
    const { error } = await (await supabase()).auth.signInWithOtp({ email, options: { emailRedirectTo: home() } });
    if (error) throw new Error(error.message);
    return t('Check your inbox for a sign-in link.');
  },
  forgot: async (email: string) => {
    const { error } = await (await supabase()).auth.resetPasswordForEmail(email, { redirectTo: home() });
    if (error) throw new Error(error.message);
    return t('If this address has an account, a reset link is on its way.');
  },
  google: async () => {
    await askGoogle();
    return '';
  },
};
