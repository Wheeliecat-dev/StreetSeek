import { useEffect, useMemo, useState } from 'react';
import { modeInfo } from '../lib/gameEngine';
import { LANGUAGE, t } from '../lib/language';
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

const ONE_CONTINENT: ModeId[] = ['europe', 'africa', 'asia', 'north-america', 'oceania', 'south-america'];
const SCORED: ModeId[] = ['world', ...ONE_CONTINENT, 'no-move', 'nmpz', 'video', 'satellite'];
/** Mirrors the checks in the leaderboard function of the database. */
const BOARDS: BoardInfo[] = [
  { id: 'best-game', picture: 'perfectionist', name: t('Best game'), value: t('Score'), modes: SCORED, note: t('The highest score in one game.') },
  { id: 'average', picture: 'bullseye', name: t('Average score'), value: t('Per street'), modes: SCORED, streets: true, note: t('The average score per street. Streets you walk away from count as zero.') },
  { id: 'distance', picture: 'inner-circle', name: t('Average distance'), value: t('Distance'), modes: SCORED, streets: true, distance: true, note: t('The average distance per street. A street without a guess counts as 20,000 km.') },
  { id: 'best-guess', picture: 'dead-on', name: t('Closest guess'), value: t('Distance'), modes: SCORED, streets: true, distance: true, note: t('The single closest guess.') },
  { id: 'streak', picture: 'on-fire', name: t('Longest streak'), value: t('Streets'), modes: ['streak', 'streak-europe', 'streak-continent', 'streak-distance'], note: t('The most right answers in one streak.') },
  { id: 'perfect-run', picture: 'perfect-round', name: t('Perfect run'), value: t('Streets'), modes: SCORED, note: t('The most streets in a row with 4,900 points or more.') },
  { id: 'days', picture: 'daily-dedication', name: t('Days in a row'), value: t('Days'), modes: [''], note: t('The most days in a row with a finished game.') },
  { id: 'games', picture: 'high-roller', name: t('Games played'), value: t('Games'), modes: ['', 'world', ...ONE_CONTINENT, 'country', 'no-move', 'nmpz', 'video', 'satellite'], note: t('Finished games of five streets.') },
];

const PERIODS = [['all', t('All time')], ['month', t('This month')], ['week', t('This week')], ['day', t('Today')]] as const;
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

  const asksStreets = Boolean(info.streets) && !(mode && modeInfo(mode).continent);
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
    () => [...countries.values()].map(({ code, name }) => ({ code, name })).sort((a, b) => a.name.localeCompare(b.name, LANGUAGE)),
    [countries],
  );

  return (
    <Page title={t('Leaderboards')}>
      <div className="board-tiles" role="group" aria-label={t('Leaderboard')}>
        {BOARDS.map((b) => <button key={b.id} aria-pressed={b === info} onClick={() => choose(b.id)}><Picture id={b.picture} />{b.name}</button>)}
      </div>
      <div className="board-filters">
        <Picks label={t('Period')} options={PERIODS} value={period} onPick={setPeriod} />
        {info.modes.length > 1 && (
          <label className="field"><span>{t('Game mode')}</span>
            <select value={mode} onChange={(e) => setMode(e.target.value as ModeId | '')}>
              {info.modes.map((m) => <option key={m} value={m}>{m ? modeInfo(m).name : t('All modes')}</option>)}
            </select>
          </label>
        )}
        {asksStreets && (
          <label className="field"><span>{t('Streets in')}</span>
            <select value={streets} onChange={(e) => setStreets(e.target.value)}>
              <option value="">{t('Anywhere')}</option>
              {CONTINENTS.map((c) => <option key={c} value={c}>{t(c)}</option>)}
            </select>
          </label>
        )}
        <label className="field"><span>{t('Players from')}</span>
          <select value={from} onChange={(e) => setFrom(e.target.value)}>
            <option value="">{t('Anywhere')}</option>
            <optgroup label={t('Continents')}>{CONTINENTS.map((c) => <option key={c} value={c}>{t(c)}</option>)}</optgroup>
            <optgroup label={t('Countries')}>{names.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</optgroup>
          </select>
        </label>
      </div>
      <p className="board-note">
        {t('{note} New results appear within a minute.', { note: info.note })}
        {typeof board === 'object' && board.minimum > 1 && t(' You need at least {minimum} streets.', { minimum: board.minimum })}
        {period === 'day' && t(' Starts again at midnight UTC.')}
        {period === 'week' && t(' Starts again at midnight UTC on Monday.')}
        {period === 'month' && t(' Starts again at midnight UTC on the first of the month.')}
      </p>
      {board === 'loading' && (
        <>
          <Podium entries={null} show={String} countries={countries} />
          <p className="board-status" role="status">{t('Loading leaderboard')}</p>
        </>
      )}
      {board === 'error' && (
        <>
          <p role="alert">{t('The leaderboard could not be loaded.')}</p>
          <button className="btn primary form-actions" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button>
        </>
      )}
      {typeof board === 'object' && (
        <Ranking podium board={board} distance={info.distance} value={info.value} profile={profile} countries={countries} units={units} />
      )}
    </Page>
  );
}
