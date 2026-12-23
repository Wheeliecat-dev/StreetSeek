import { useEffect, useMemo, useState } from 'react';
import { formatDistance } from '../lib/format';
import { modeInfo } from '../lib/gameEngine';
import type { Profile } from '../lib/player';
import { rpc } from '../lib/supabase';
import { levelOf } from '../lib/xp';
import type { Country, ModeId, Settings } from '../types/game';
import { Page } from './Page';

interface Entry {
  rank: number;
  username: string;
  country: string | null;
  avatarColor: string;
  xp: number;
  value: number;
}

interface Board {
  entries: Entry[];
  me: Entry | null;
  total: number;
  minimum: number;
}

interface BoardInfo {
  id: string;
  name: string;
  /** Heading of the value column. */
  value: string;
  /** Modes are ranked separately, because their scores do not compare. '' is all modes together. */
  modes: (ModeId | '')[];
  distance?: boolean;
  /** Can be limited to streets in one continent. */
  streets?: boolean;
  note: string;
}

const SCORED: ModeId[] = ['world', 'europe', 'no-move', 'nmpz', 'video', 'satellite'];
/** Mirrors the checks in the leaderboard function of the database. */
const BOARDS: BoardInfo[] = [
  { id: 'best-game', name: 'Best game', value: 'Score', modes: SCORED, note: 'The highest score in one game.' },
  { id: 'average', name: 'Average score', value: 'Per street', modes: SCORED, streets: true, note: 'The average score per street. Streets you walk away from count as zero.' },
  { id: 'distance', name: 'Average distance', value: 'Distance', modes: SCORED, streets: true, distance: true, note: 'The average distance per street. A street without a guess counts as 20,000 km.' },
  { id: 'best-guess', name: 'Closest guess', value: 'Distance', modes: SCORED, streets: true, distance: true, note: 'The single closest guess.' },
  { id: 'streak', name: 'Longest streak', value: 'Streets', modes: ['streak', 'streak-europe', 'streak-continent', 'streak-distance'], note: 'The most right answers in one streak.' },
  { id: 'perfect-run', name: 'Perfect run', value: 'Streets', modes: SCORED, note: 'The most streets in a row with 4,900 points or more.' },
  { id: 'days', name: 'Days in a row', value: 'Days', modes: [''], note: 'The most days in a row with a finished game.' },
  { id: 'games', name: 'Games played', value: 'Games', modes: ['', 'world', 'europe', 'country', 'no-move', 'nmpz', 'video', 'satellite'], note: 'Finished games of five streets.' },
];

const PERIODS = [['all', 'All time'], ['month', 'This month'], ['week', 'This week'], ['day', 'Today']] as const;
const CONTINENTS = ['Africa', 'Asia', 'Europe', 'North America', 'Oceania', 'South America'];

interface Props {
  profile: Profile | null;
  countries: Map<string, Country>;
  units: Settings['units'];
}

export function LeaderboardPage({ profile, countries, units }: Props) {
  const [info, setInfo] = useState(BOARDS[0]);
  const [mode, setMode] = useState<ModeId | ''>('world');
  const [period, setPeriod] = useState('all');
  const [streets, setStreets] = useState('');
  const [from, setFrom] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [board, setBoard] = useState<Board | 'loading' | 'error'>('loading');

  const asksStreets = Boolean(info.streets) && mode !== 'europe';
  const streetsIn = asksStreets ? streets : '';

  useEffect(() => {
    let current = true;
    setBoard('loading');
    rpc<Board>('leaderboard', {
      p_board: info.id, p_mode: mode, p_period: period, p_streets: streetsIn, p_from: from,
    }).then((b) => current && setBoard(b), () => current && setBoard('error'));
    return () => { current = false; };
  }, [info, mode, period, streetsIn, from, profile?.username, profile?.visibility, attempt]);

  const choose = (id: string) => {
    const next = BOARDS.find((b) => b.id === id)!;
    setInfo(next);
    if (!next.modes.includes(mode)) setMode(next.modes[0]);
  };

  const names = useMemo(
    () => [...countries.values()].map(({ code, name }) => ({ code, name })).sort((a, b) => a.name.localeCompare(b.name)),
    [countries],
  );

  return (
    <Page title="Leaderboards">
      <div className="filters">
        <label className="field"><span>Leaderboard</span>
          <select value={info.id} onChange={(e) => choose(e.target.value)}>
            {BOARDS.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </label>
        {info.modes.length > 1 && (
          <label className="field"><span>Game mode</span>
            <select value={mode} onChange={(e) => setMode(e.target.value as ModeId | '')}>
              {info.modes.map((m) => <option key={m} value={m}>{m ? modeInfo(m).name : 'All modes'}</option>)}
            </select>
          </label>
        )}
        <label className="field"><span>Period</span>
          <select value={period} onChange={(e) => setPeriod(e.target.value)}>
            {PERIODS.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        {asksStreets && (
          <label className="field"><span>Streets in</span>
            <select value={streets} onChange={(e) => setStreets(e.target.value)}>
              <option value="">Anywhere</option>
              {CONTINENTS.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
        )}
        <label className="field"><span>Players from</span>
          <select value={from} onChange={(e) => setFrom(e.target.value)}>
            <option value="">Anywhere</option>
            <optgroup label="Continents">{CONTINENTS.map((c) => <option key={c}>{c}</option>)}</optgroup>
            <optgroup label="Countries">{names.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</optgroup>
          </select>
        </label>
      </div>
      <p className="board-note">
        {info.note} New results appear within a minute.
        {typeof board === 'object' && board.minimum > 1 && ` You need at least ${board.minimum} streets.`}
        {period !== 'all' && ' Starts again at midnight UTC'}
        {period === 'week' && ' on Monday'}
        {period === 'month' && ' on the first of the month'}
        {period !== 'all' && '.'}
      </p>
      {board === 'loading' && <p role="status">Loading leaderboard</p>}
      {board === 'error' && (
        <>
          <p role="alert">The leaderboard could not be loaded.</p>
          <button className="btn primary form-actions" onClick={() => setAttempt(attempt + 1)}>Try again</button>
        </>
      )}
      {typeof board === 'object' && (
        <Ranking board={board} info={info} profile={profile} countries={countries} units={units} />
      )}
    </Page>
  );
}

interface RankingProps extends Props {
  board: Board;
  info: BoardInfo;
}

function Ranking({ board, info, profile, countries, units }: RankingProps) {
  const { entries, me, total } = board;
  const listed = me && entries.some((e) => e.username === me.username);

  const row = (e: Entry) => (
    <tr key={e.username} className={e.username === me?.username ? 'is-me' : undefined}>
      <td>{e.rank <= 3 ? <b className={`medal medal-${e.rank}`}>{e.rank}</b> : e.rank.toLocaleString('en')}</td>
      <th scope="row">
        <a href={`#/u/${e.username}`}>
          <i className="dot" style={{ background: e.avatarColor }} aria-hidden="true" />{e.username}
        </a>
      </th>
      <td className="board-extra">{(e.country && countries.get(e.country)?.name) ?? ''}</td>
      <td className="board-extra">{levelOf(e.xp).level}</td>
      <td><b>{info.distance ? formatDistance(e.value, units) : Math.round(e.value).toLocaleString('en')}</b></td>
    </tr>
  );

  return (
    <>
      <p className="board-place">
        {!profile ? <><a href="#/account">Sign in</a> to compete. Games you play as a guest are not ranked.</>
          : profile.visibility === 'private' ? <>Your profile is private, so you are not ranked. <a href="#/account">Change this</a></>
            : me ? `You are number ${me.rank.toLocaleString('en')} of ${total.toLocaleString('en')}.`
              : 'You are not on this leaderboard yet. Games moved from a guest history are not ranked.'}
      </p>
      {entries.length === 0 ? <p>Nobody is here yet. The first place is free.</p> : (
        <div className="card table-scroll">
          <table className="board">
            <thead>
              <tr>
                <th scope="col">Rank</th><th scope="col">Player</th>
                <th scope="col" className="board-extra">Country</th><th scope="col" className="board-extra">Level</th>
                <th scope="col">{info.value}</th>
              </tr>
            </thead>
            <tbody>{entries.map(row)}</tbody>
            {me && !listed && <tbody className="board-own">{row(me)}</tbody>}
          </table>
        </div>
      )}
    </>
  );
}
