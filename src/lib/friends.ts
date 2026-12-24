import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { DuelMode } from './duel';
import { rpc } from './supabase';

export interface Friend {
  username: string;
  country: string | null;
  character: string | null;
  xp: number;
  since: string;
  /** Duels against each other. */
  won: number;
  lost: number;
  /** Their answer to the room this player is waiting in, if they were asked. */
  invited: 'waiting' | 'declined' | null;
}

export interface RoomInvite {
  duel: string;
  code: string;
  from: string;
  character: string | null;
  mode: DuelMode;
  seconds: number;
  bestOf: 1 | 3;
}

export interface Friends {
  /** null until loaded, and for guests. */
  list: Friend[] | null;
  code: string | null;
  failed: boolean;
  reload: () => Promise<void>;
  invites: RoomInvite[];
  /** Takes an invitation off the screen, and tells the friend when it is a no. */
  dismiss: (invite: RoomInvite, declined: boolean) => void;
}

export const FriendsContext = createContext<Friends | null>(null);
export const useFriendList = () => useContext(FriendsContext);

const POLL_MS = 10_000;
const NOBODY = { list: null, code: null };

/**
 * The player's friends and the rooms they are invited to.
 * `watching` says whether an invitation may interrupt what is on screen.
 */
export function useFriends(username: string | undefined, watching: boolean): Friends {
  const [{ list, code }, setLoaded] = useState<{ list: Friend[] | null; code: string | null }>(NOBODY);
  const [failed, setFailed] = useState(false);
  const [invites, setInvites] = useState<RoomInvite[]>([]);
  const signedIn = Boolean(username);
  const count = useRef<number | null>(null);
  /** Goes up at every login and logout, so late answers for somebody else are dropped. */
  const visit = useRef(0);
  const handled = useRef(new Set<string>());

  const reload = useCallback(async () => {
    const mine = visit.current;
    try {
      const { code: own, friends } = await rpc<{ code: string; friends: Friend[] }>('my_friends');
      if (mine !== visit.current) return;
      count.current = friends.length;
      setLoaded({ list: friends, code: own });
      setFailed(false);
    } catch {
      if (mine === visit.current) setFailed(true);
    }
  }, []);

  useEffect(() => {
    if (!signedIn) return;
    void reload();
    return () => {
      visit.current++;
      count.current = null;
      setLoaded(NOBODY);
      setInvites([]);
      setFailed(false);
    };
  }, [signedIn, reload]);

  useEffect(() => {
    if (!signedIn || !watching) return;
    let timer = 0;
    let stopped = false;
    const poll = async () => {
      if (!document.hidden) {
        try {
          const now = await rpc<{ friends: number; invites: RoomInvite[] }>('my_invites');
          if (stopped) return;
          setInvites(now.invites.filter((i) => !handled.current.has(i.duel)));
          // Somebody used the code, or left.
          if (now.friends !== count.current) void reload();
        } catch {
          // The next poll tries again.
        }
      }
      if (!stopped) timer = window.setTimeout(poll, POLL_MS);
    };
    const back = () => {
      if (document.hidden) return;
      clearTimeout(timer);
      void poll();
    };
    // The friends themselves are loading right now, so there is no hurry.
    timer = window.setTimeout(poll, 2000);
    document.addEventListener('visibilitychange', back);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', back);
    };
  }, [signedIn, watching, reload]);

  const dismiss = useCallback((invite: RoomInvite, declined: boolean) => {
    handled.current.add(invite.duel);
    setInvites((all) => all.filter((i) => i.duel !== invite.duel));
    if (declined) void rpc('decline_invite', { p_duel: invite.duel }).catch(() => {});
  }, []);

  return useMemo(
    () => ({ list, code, failed, reload, invites, dismiss }),
    [list, code, failed, reload, invites, dismiss],
  );
}

export const friendLink = (code: string) => `${location.origin}${import.meta.env.BASE_URL}#/friend/${code}`;
/** Easier to read out and type. The server ignores the dash. */
export const spaced = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`;

/** Signing in with Google or a mail link comes back to the menu, so the invitation waits in the browser. */
const PENDING = 'streetseek.friend';
export function keepInvitation(code: string): void {
  try {
    localStorage.setItem(PENDING, code);
  } catch {
    // The player can open the link again.
  }
}
export function takeInvitation(): string | null {
  try {
    const code = localStorage.getItem(PENDING);
    localStorage.removeItem(PENDING);
    return code;
  } catch {
    return null;
  }
}
