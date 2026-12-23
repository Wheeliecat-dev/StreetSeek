import { useMemo, useState } from 'react';
import { formatDistance } from '../lib/format';
import { MODES, ROUNDS_PER_GAME } from '../lib/gameEngine';
import type { Player } from '../lib/player';
import { summarize } from '../lib/statistics';
import { accountsEnabled } from '../lib/supabase';
import { levelOf } from '../lib/xp';
import type { GameConfig, GameData, ModeId, Settings } from '../types/game';
import { Logo } from './Logo';
import { StreetScene } from './StreetScene';

interface Props {
  data: GameData;
  player: Player;
  settings: Settings;
  initial: GameConfig;
  onSettings: (settings: Settings) => void;
  onPlay: (config: GameConfig) => void;
}

const TIMERS = [[0, 'No limit'], [30, '30 seconds'], [60, '1 minute'], [120, '2 minutes'], [300, '5 minutes']] as const;

export function MainMenu({ data, player, settings, initial, onSettings, onPlay }: Props) {
  const playable = useMemo(() => {
    const counts = new Map<string, number>();
    for (const l of data.locations) counts.set(l.country, (counts.get(l.country) ?? 0) + 1);
    return [...counts]
      .filter(([, n]) => n >= ROUNDS_PER_GAME)
      .map(([code, n]) => ({ code, n, name: data.countries.get(code)?.name ?? code }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [data]);

  const [mode, setMode] = useState<ModeId>(initial.mode);
  const [country, setCountry] = useState(initial.country ?? playable[0]?.code);

  return (
    <main className="menu">
      <Logo />
      <div className="porthole"><StreetScene /></div>
      <div className="menu-play">
        <h1>Where in the world is this?</h1>
        <p className="lede">We drop you on a real street. Look around, then mark the map.</p>

        <fieldset className="modes">
          <legend>Game mode</legend>
          {MODES.map((m) => (
            <label key={m.id}>
              <input type="radio" name="mode" checked={mode === m.id} onChange={() => setMode(m.id)} />
              <b>{m.name}</b>
              <span>{m.description}</span>
            </label>
          ))}
        </fieldset>

        {mode === 'country' && (
          <label className="field">
            <span>Country</span>
            <select value={country} onChange={(e) => setCountry(e.target.value)}>
              {playable.map((c) => <option key={c.code} value={c.code}>{c.name} ({c.n} places)</option>)}
            </select>
          </label>
        )}

        <div className="field-row">
          <label className="field">
            <span>Time per street</span>
            <select value={settings.timer} onChange={(e) => onSettings({ ...settings, timer: Number(e.target.value) })}>
              {TIMERS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Distances in</span>
            <select value={settings.units} onChange={(e) => onSettings({ ...settings, units: e.target.value as Settings['units'] })}>
              <option value="km">Kilometres</option>
              <option value="mi">Miles</option>
            </select>
          </label>
        </div>

        <button className="btn primary huge" onClick={() => onPlay(mode === 'country' ? { mode, country } : { mode })}>
          Play
        </button>
        {accountsEnabled && <a className="btn huge menu-duel" href="#/duel">Duel a friend</a>}
      </div>
      <PlayerPanel player={player} units={settings.units} />
    </main>
  );
}

function PlayerPanel({ player, units }: { player: Player; units: Settings['units'] }) {
  const { games, unlocks, xp, profile } = player;
  const s = useMemo(() => summarize(games), [games]);
  const { level, into, needed } = levelOf(xp);
  const figures: [string, string][] = [
    ['Best game', s.bestGame?.toLocaleString('en') ?? 'None yet'],
    ['Average street', s.averageRound === null ? 'None yet' : Math.round(s.averageRound).toLocaleString('en')],
    ['Closest guess', s.closestKm === null ? 'None yet' : formatDistance(s.closestKm, units)],
    ['Best streak', String(s.bestStreak ?? 0)],
    ['Days in a row', String(s.days.current)],
    ['Badges', String(new Set(unlocks.map((u) => u.id)).size)],
  ];
  return (
    <aside className="stats">
      <h2>{profile?.username ?? 'Your record'}</h2>
      <p>Level {level} <span className="dim">{into} of {needed} XP</span></p>
      <div className="xp-bar"><i style={{ width: `${(into / needed) * 100}%` }} /></div>
      {games.length === 0 ? (
        <p className="dim">Every street you finish earns XP and counts towards your badges.</p>
      ) : (
        <dl className="figures">
          {figures.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      )}
      <nav className="panel-links" aria-label="Your progress">
        <a className="btn" href="#/stats">Statistics</a>
        <a className="btn" href="#/badges">Badges</a>
        {accountsEnabled && <a className="btn" href="#/leaderboards">Leaderboards</a>}
        {accountsEnabled && <a className="btn" href="#/account">{profile ? 'Account' : 'Sign in'}</a>}
      </nav>
    </aside>
  );
}
