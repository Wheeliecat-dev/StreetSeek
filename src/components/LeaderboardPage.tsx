import { useEffect, useMemo, useState } from 'react';
import { modeInfo } from '../lib/gameEngine';
import type { Profile } from '../lib/player';
import { rpc } from '../lib/supabase';
import type { Country, ModeId, Settings } from '../types/game';
import { Picture } from './Badge';
import { Page } from './Page';
import { Picks } from './Picks';
import { Podium } from './Podium';
import { Ranking, type Board } from './Ranking';

interface BoardInfo {
  id: string;
  name: string;
  /** The badge picture on its tile. */
  picture: string;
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
  { id: 'best-game', picture: 'perfectionist', name: 'Best game', value: 'Score', modes: SCORED, note: 'The highest score in one game.' },
  { id: 'average', picture: 'bullseye', name: 'Average score', value: 'Per street', modes: SCORED, streets: true, note: 'The average score per street. Streets you walk away from count as zero.' },
  { id: 'distance', picture: 'inner-circle', name: 'Average distance', value: 'Distance', modes: SCORED, streets: true, distance: true, note: 'The average distance per street. A street without a guess counts as 20,000 km.' },
  { id: 'best-guess', picture: 'dead-on', name: 'Closest guess', value: 'Distance', modes: SCORED, streets: true, distance: true, note: 'The single closest guess.' },
  { id: 'streak', picture: 'on-fire', name: 'Longest streak', value: 'Streets', modes: ['streak', 'streak-europe', 'streak-continent', 'streak-distance'], note: 'The most right answers in one streak.' },
  { id: 'perfect-run', picture: 'perfect-round', name: 'Perfect run', value: 'Streets', modes: SCORED, note: 'The most streets in a row with 4,900 points or more.' },
  { id: 'days', picture: 'daily-dedication', name: 'Days in a row', value: 'Days', modes: [''], note: 'The most days in a row with a finished game.' },
  { id: 'games', picture: 'high-roller', name: 'Games played', value: 'Games', modes: ['', 'world', 'europe', 'country', 'no-move', 'nmpz', 'video', 'satellite'], note: 'Finished games of five streets.' },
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
  const [period, setPeriod] = useState<string>('all');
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
      <div className="board-tiles" role="group" aria-label="Leaderboard">
        {BOARDS.map((b) => <button key={b.id} aria-pressed={b === info} onClick={() => choose(b.id)}><Picture id={b.picture} />{b.name}</button>)}
      </div>
      <div className="board-filters">
        <Picks label="Period" options={PERIODS} value={period} onPick={setPeriod} />
        {info.modes.length > 1 && (
          <label className="field"><span>Game mode</span>
            <select value={mode} onChange={(e) => setMode(e.target.value as ModeId | '')}>
              {info.modes.map((m) => <option key={m} value={m}>{m ? modeInfo(m).name : 'All modes'}</option>)}
            </select>
          </label>
        )}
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
      {board === 'loading' && (
        <>
          <Podium entries={null} show={String} countries={countries} />
          <p className="board-status" role="status">Loading leaderboard</p>
        </>
      )}
      {board === 'error' && (
        <>
          <p role="alert">The leaderboard could not be loaded.</p>
          <button className="btn primary form-actions" onClick={() => setAttempt(attempt + 1)}>Try again</button>
        </>
      )}
      {typeof board === 'object' && (
        <Ranking podium board={board} distance={info.distance} value={info.value} profile={profile} countries={countries} units={units} />
      )}
    </Page>
  );
}
