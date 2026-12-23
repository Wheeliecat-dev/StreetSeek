import { useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { GlobeFocus } from '../lib/globe';
import { MODES, ROUNDS_PER_GAME, modeInfo } from '../lib/gameEngine';
import type { Player } from '../lib/player';
import { accountsEnabled } from '../lib/supabase';
import { levelOf } from '../lib/xp';
import type { GameConfig, GameData, ModeId, Settings } from '../types/game';
import { DayStreak } from './DayStreak';
import { Flame, GlobeIcon, LandShape } from './HomeArt';
import { HomeStage } from './HomeStage';
import { Logo } from './Logo';
import '../home.css';

interface Props {
  data: GameData;
  player: Player;
  settings: Settings;
  initial: GameConfig;
  onSettings: (settings: Settings) => void;
  onPlay: (config: GameConfig) => void;
}

const TIMERS = [[0, 'No time limit'], [30, '30 seconds'], [60, '1 minute'], [120, '2 minutes'], [300, '5 minutes']] as const;

/** The nine modes, folded into four choices. The first variant is the default. */
const CHOICES: { name: string; description: string; label?: string; variants: [ModeId, string][] }[] = [
  {
    name: 'World', description: 'Five streets, anywhere', label: 'Movement',
    variants: [['world', 'Walk around'], ['no-move', 'Look, no walking'], ['nmpz', 'Frozen view']],
  },
  { name: 'Europe', description: 'Five streets, one continent', variants: [['europe', 'Europe']] },
  { name: 'One country', description: 'Five streets, your pick', variants: [['country', 'One country']] },
  {
    name: 'Streak', description: 'Keep going until you miss', label: 'What to get right',
    variants: MODES.filter((m) => m.streak).map((m) => [m.id, m.description]),
  },
];

const EUROPE = { left: -25, right: 45, bottom: 34, top: 72 };
/** How long the globe rushes closer before the game opens. */
const LAUNCH_MS = 480;

export function MainMenu({ data, player, settings, initial, onSettings, onPlay }: Props) {
  const playable = useMemo(() => {
    const counts = new Map<string, number>();
    for (const l of data.locations) counts.set(l.country, (counts.get(l.country) ?? 0) + 1);
    return [...counts]
      .filter(([, n]) => n >= ROUNDS_PER_GAME)
      .map(([code]) => ({ code, name: data.countries.get(code)?.name ?? code }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [data]);

  const [mode, setMode] = useState<ModeId>(modeInfo(initial.mode).id);
  const [country, setCountry] = useState(initial.country ?? playable[0]?.code);

  const [launching, setLaunching] = useState(false);
  const space = useRef<HTMLDivElement>(null);

  const europe = useMemo(
    () => [...data.countries.values()].filter((c) => c.continent === 'Europe' && c.code !== 'RU'),
    [data],
  );
  const chosen = useMemo(() => {
    const found = country ? data.countries.get(country) : undefined;
    return found && [found];
  }, [data, country]);

  const focus = useMemo<GlobeFocus | null>(() => {
    if (mode === 'europe' || mode === 'streak-europe') {
      return { target: { lat: 50, lng: 14 }, codes: new Set(europe.map((c) => c.code)), pin: false };
    }
    if (mode !== 'country' || !country) return null;
    // The middle of the playable places, which is always near a road.
    const places = data.locations.filter((l) => l.country === country);
    const middle = (values: number[]) => values.sort((a, b) => a - b)[values.length >> 1];
    return {
      target: { lat: middle(places.map((l) => l.latitude)), lng: middle(places.map((l) => l.longitude)) },
      codes: new Set([country]),
      pin: true,
    };
  }, [mode, country, data, europe]);

  const art: Record<string, ReactNode> = {
    World: <GlobeIcon />,
    Europe: <LandShape countries={europe} within={EUROPE} />,
    'One country': chosen && <LandShape key={country} countries={chosen} />,
    Streak: <Flame />,
  };

  const start = () => {
    const config: GameConfig = mode === 'country' ? { mode, country } : { mode };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return onPlay(config);
    setLaunching(true);
    setTimeout(() => onPlay(config), LAUNCH_MS);
  };

  return (
    <main className={launching ? 'home launching' : 'home'}>
      <HomeStage data={data} focus={focus} space={space} />
      <h1 className="home-logo"><Logo /></h1>
      <nav className="home-nav" aria-label="Pages">
        <a href="#/stats">Statistics</a>
        <a href="#/badges">Badges</a>
        {accountsEnabled && <><a href="#/duel">Duel</a><a href="#/leaderboards">Leaderboards</a></>}
      </nav>
      <PlayerChip player={player} />

      <div className="home-space" ref={space} />

      <div className="home-choices">
        <fieldset>
          <legend>Game mode</legend>
          {CHOICES.map(({ name, description, label, variants }) => {
            const active = variants.some(([id]) => id === mode);
            return (
              <div key={name} className="choice">
                <label>
                  <input type="radio" name="mode" checked={active} onChange={() => setMode(variants[0][0])} />
                  <b>{name}</b>
                  <span>{description}</span>
                  <i className="art">{art[name]}</i>
                </label>
                {active && variants.length > 1 && (
                  <select aria-label={label} value={mode} onChange={(e) => setMode(e.target.value as ModeId)}>
                    {variants.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
                  </select>
                )}
                {active && mode === 'country' && (
                  <select aria-label="Country" value={country} onChange={(e) => setCountry(e.target.value)}>
                    {playable.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
                  </select>
                )}
              </div>
            );
          })}
        </fieldset>
        <div className="home-settings">
          <select aria-label="Time per street" value={settings.timer} onChange={(e) => onSettings({ ...settings, timer: Number(e.target.value) })}>
            {TIMERS.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
          </select>
          <select aria-label="Distances in" value={settings.units} onChange={(e) => onSettings({ ...settings, units: e.target.value as Settings['units'] })}>
            <option value="km">Kilometres</option>
            <option value="mi">Miles</option>
          </select>
        </div>
      </div>

      <aside className="home-side">
        <DayStreak games={player.games} />
        {accountsEnabled && (
          <a className="home-duel" href="#/duel">
            <b>Duel a friend</b>
            <span>Same streets, same clock</span>
            <i className="art" aria-hidden="true"><i /><i /></i>
          </a>
        )}
      </aside>

      <button className="btn primary home-play" disabled={launching} onClick={start}>
        Play
      </button>
    </main>
  );
}

/** Level and progress in the top bar. The full record lives on the statistics page. */
function PlayerChip({ player: { xp, profile } }: { player: Player }) {
  const { level, into, needed } = levelOf(xp);
  const signIn = accountsEnabled && !profile;
  return (
    <div className="home-player">
      <a className="level" href={profile ? '#/account' : '#/stats'} title={`Level ${level}`}>
        {profile && <b>{profile.username}</b>}
        <span>{into} of {needed} XP</span>
        <i style={{ '--part': `${(into / needed) * 100}%` } as CSSProperties} aria-label={`Level ${level}`}>{level}</i>
      </a>
      {signIn && <a className="btn" href="#/account">Sign in</a>}
    </div>
  );
}
