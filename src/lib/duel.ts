import { useCallback, useEffect, useRef, useState } from 'react';
import type { Country, GameLocation, Guess, ModeId, Round } from '../types/game';
import { PLACES } from '../pixel/regions';
import { neighboursOf } from './borders';
import { capitalsOf } from './capitals';
import { modeInfo, newRound } from './gameEngine';
import type { Answer } from './landmarks';
import { t } from './language';
import { outlineCountries } from './outlines';
import { states } from './quizzes';
import { rpc } from './supabase';

interface QuizInfo {
  name: string;
  /** What one round is about. */
  thing: string;
  title: string;
  rules: string;
  /** The countries that can come up. */
  pool: (countries: Map<string, Country>) => Country[];
}

/** The time per round, in words. */
export const timeName = (s: number) => (s < 120 ? t('{s} seconds', { s }) : t('{s} minutes', { s: s / 60 }));

const QUICK = t('You have one answer, and the sooner it comes, the more points it is worth.');

/** Mini-games. In a duel, a round is then a question instead of a place. The server keeps the same lists and scores. */
const QUIZZES = {
  outlines: {
    name: t('Outlines'), thing: t('Outline'), title: t('Which country is this?'), pool: (all) => outlineCountries(all.values()),
    rules: t('Name the country by its shape. {quick}', { quick: QUICK }),
  },
  flags: {
    name: t('Guess the flag'), thing: t('Flag'), title: t('Whose flag is this?'), pool: (all) => states(all.values()),
    rules: t('Name the country by its flag. {quick}', { quick: QUICK }),
  },
  capitals: {
    name: t('Capitals'), thing: t('Capital'), title: t('Where is this capital?'), pool: (all) => capitalsOf(all).map((c) => c.country),
    rules: t('Pin the capital on a map without names. The closer your pin, the more points.'),
  },
  whoami: {
    name: t('Who am I?'), thing: t('Country'), title: t('Which country am I?'), pool: (all) => states(all.values()),
    rules: t('Name the country from its clues. A new clue appears every so often. {quick}', { quick: QUICK }),
  },
  warmer: {
    name: t('Warmer, colder'), thing: t('Country'), title: t('Which country is hidden?'), pool: (all) => states(all.values()),
    rules: t('Find the hidden country. Guess as often as you like. The sooner you find it, the more points.'),
  },
  neighbours: {
    name: t('Neighbours'), thing: t('Country'), title: t('Who are the neighbours?'),
    pool: (all) => states(all.values()).filter((c) => neighboursOf(c.code).size >= 2),
    rules: t('Name all countries that border this one. Every neighbour gives points, with a bonus for naming all of them quickly.'),
  },
  route: {
    name: t('Border route'), thing: t('Route'), title: t('Which way over land?'), pool: (all) => states(all.values()).filter((c) => neighboursOf(c.code).size),
    rules: t('Name the countries between start and finish. The shorter your route, the more points. Time only decides between equal routes.'),
  },
  landmarks: {
    name: t('Landmarks'), thing: t('Landmark'), title: t('Which landmark is this?'), pool: () => [],
    rules: t('Name the landmark, its city and its country. Each gives points, and the sooner you lock in, the more they are worth. Hints are free, and three mistakes end the round.'),
  },
  // Walked through like a street, but judged like a question.
  pixel: {
    name: 'Pixel Cities', thing: t('City'), title: t('Which city is this?'),
    pool: (all) => [...new Set([...PLACES.values()].map((p) => p.country))].flatMap((c) => all.get(c) ?? []),
    rules: t('Walk through a small pixel city and pick it on the map. The right city gives 5,000 points, and the right country or a city close by gives a part. Your stamps, badges and detective bonus count too, but not for who wins.'),
  },
} satisfies Record<string, QuizInfo>;
export type DuelQuiz = keyof typeof QUIZZES;
export type DuelMode = ModeId | DuelQuiz;

/** The first one is the default. */
export const DUEL_MODES: DuelMode[] = ['video', 'world', 'europe', 'no-move', 'nmpz', 'pixel'];
// Landmarks joins once the server has migration 20261230250000_landmark_duels.
export const DUEL_MINI_GAMES: DuelMode[] = ['outlines', 'flags', 'capitals', 'whoami', 'warmer', 'neighbours', 'route', 'satellite'];

const isQuiz = (mode: DuelMode): mode is DuelQuiz => mode in QUIZZES;
export interface Quiz extends QuizInfo { id: DuelQuiz }
export const quizOf = (mode: DuelMode): Quiz | null => (isQuiz(mode) ? { id: mode, ...QUIZZES[mode] } : null);
export const duelModeName = (mode: DuelMode): string => (isQuiz(mode) ? QUIZZES[mode] : modeInfo(mode)).name;
/** What one round is about, such as a street or a flag. */
export const thingOf = (mode: DuelMode): string => quizOf(mode)?.thing ?? t('Street');
export const DUEL_TIMES = [30, 60, 90, 120, 180, 300];

/** How many players fit in a room. The server allows no more either. */
export const ROOM_SIZE = 5;

export type Outcome = 'won' | 'lost' | 'draw';

export interface DuelPlayer {
  username: string;
  avatarColor: string;
  character: string | null;
  xp: number;
  /** Points in this match. */
  total: number;
  /** Matches won in this best of three. */
  wins: number;
  /** Rank points when the match started. Only in ranked. */
  rating: number | null;
  /** Rank points won or lost, once the match is over. Only for yourself. */
  ratingChange?: number | null;
  /** Walked out, or was away for too long. */
  left: boolean;
  /** Has not been heard from for a moment. */
  away: boolean;
}

export interface Result {
  guess: Guess | null;
  /** The country somebody named, or in Pixel Cities the city. Only in quizzes. */
  named?: string | null;
  /** Everything they named, in the quizzes that take more than one country. */
  list?: string[] | null;
  /** What they knew about a landmark. */
  found?: Answer[] | null;
  km: number | null;
  score: number;
  correct: boolean;
  ms: number;
}

/** One of the other players in a round. */
export interface Rival {
  guessed: boolean;
  continued: boolean;
  /** Filled in once the round is over for everybody. */
  result: Result | null;
}

/** Times are server times in milliseconds. */
export interface DuelRound {
  n: number;
  /** In quizzes, the code of the country it is about. In Pixel Cities, the id of the city, and in Landmarks of the landmark. */
  locationId: string;
  /** Where a border route ends. */
  to?: string | null;
  heading: number;
  startsAt: number | null;
  endsAt: number | null;
  guessed: boolean;
  continued: boolean;
  nextAt: number | null;
  /** Filled in once the street is over for everybody. */
  location: GameLocation | null;
  mine: Result | null;
  /** In the same order as the others in the duel. */
  rivals: Rival[];
}

export interface ChatMessage {
  id: number;
  /** The username of the player who sent it. */
  by: string;
  mine: boolean;
  text: string;
}

export interface Duel {
  id: string;
  code: string | null;
  mode: DuelMode;
  /** null in ranked, where a street has no end until somebody locks in. */
  seconds: number | null;
  ranked: boolean;
  bestOf: 1 | 3;
  match: number;
  /** How many players the room takes. */
  size: number;
  /** Whether this player opened the room. */
  hosting: boolean;
  now: number;
  status: 'waiting' | 'playing' | 'finished';
  ended: 'played' | 'forfeit' | 'abandoned' | null;
  result: Outcome | null;
  seriesOver: boolean;
  me: DuelPlayer;
  /** Everybody else, the host first. null when their account is gone. */
  others: (DuelPlayer | null)[];
  rounds: DuelRound[];
  /** Whether this player can ask for the next match or a rematch. */
  canGoOn: boolean;
  /** null while the chat is closed: during a round, in ranked and long after the match. */
  chat?: ChatMessage[] | null;
  next: { id: string; by: string | null; joined: boolean; started: boolean } | null;
}

export interface DuelRecord {
  won: number;
  lost: number;
  drawn: number;
  active: string | null;
  recent: {
    id: string;
    at: string;
    mode: DuelMode;
    result: Outcome;
    ended: Duel['ended'];
    /** In a group, the best of the others. */
    opponent: string | null;
    /** How many others there were besides that one. */
    more: number;
    mine: number;
    theirs: number;
  }[];
}

/** One player's side of a finished street, in the shape the maps and result lists use. */
export function asRound(r: DuelRound, result: Result | null): Round {
  return {
    ...newRound({ id: r.locationId, heading: r.heading }, r.location),
    finished: true,
    guess: result?.guess ?? null,
    distanceKm: result?.km ?? null,
    score: result?.score ?? 0,
    correct: result?.correct ?? false,
    countryCorrect: result?.correct ?? false,
    ms: result?.ms ?? 0,
  };
}

/** The most points any of the others got in a round. */
export const bestRival = (r: DuelRound): number => Math.max(0, ...r.rivals.map((x) => x.result?.score ?? 0));

/** Finished duels are only watched for a rematch, so they poll less often. */
const POLL_MS = 1000;

/** Follows a duel. The server moves it on whenever one of the players asks for its state. */
export function useDuel(id: string) {
  const [duel, setDuel] = useState<Duel | null>(null);
  const [missing, setMissing] = useState(false);
  const [offline, setOffline] = useState(false);
  const finished = useRef(false);
  /** Server time minus this device's time, from the fastest answer so far. */
  const clock = useRef({ offset: 0, trip: Infinity });

  const call = useCallback(async (name: string, args: Record<string, unknown> = {}) => {
    const sent = performance.now();
    const next = await rpc<Duel>(name, { p_duel: id, ...args });
    const trip = performance.now() - sent;
    if (trip < clock.current.trip) clock.current = { trip, offset: next.now + trip / 2 - Date.now() };
    // Answers can arrive out of order. An older one must not undo a newer one.
    setDuel((last) => (last && last.id === next.id && last.now > next.now ? last : next));
    finished.current = next.status === 'finished';
    setOffline(false);
  }, [id]);

  useEffect(() => {
    let timer = 0;
    let stopped = false;
    const poll = async () => {
      try {
        await call('duel_state');
      } catch (e) {
        if (stopped) return;
        if ((e as Error).message.includes(t('Duel not found'))) {
          setMissing(true);
          return;
        }
        setOffline(true);
      }
      if (!stopped) timer = window.setTimeout(poll, finished.current ? 3 * POLL_MS : POLL_MS);
    };
    void poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [call]);

  /** Sends a move. If it fails, the next poll shows where things stand. */
  const act = useCallback(
    (name: string, args: Record<string, unknown>) => call(name, args).catch(() => setOffline(true)),
    [call],
  );
  /** Sends a chat message. Fails with the reason, so that the player can try again. */
  const say = useCallback((text: string) => call('duel_say', { p_text: text }), [call]);
  const now = useCallback(() => Date.now() + clock.current.offset, []);
  return { duel, missing, offline, act, say, now };
}
