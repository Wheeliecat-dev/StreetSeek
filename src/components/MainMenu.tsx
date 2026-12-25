import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { readCharacter } from '../lib/character';
import { useFriendList } from '../lib/friends';
import { outerRings, type GlobeFocus } from '../lib/globe';
import { MODES, modeInfo, playableCountries } from '../lib/gameEngine';
import { picturesAvailable } from '../lib/pictures';
import { loadPixel } from '../lib/pixelProgress';
import type { Player } from '../lib/player';
import { isSliding } from '../lib/route';
import { isMiniGame, type MiniGame } from '../lib/storage';
import { accountsEnabled } from '../lib/supabase';
import type { GameConfig, GameData, LatLng, ModeId, Settings } from '../types/game';
import { AccountMenu } from './AccountMenu';
import { LEAGUES } from '../lib/league';
import { DayStreak } from './DayStreak';
import { Donate } from './Donate';
import {
  AnthemIcon, CalendarIcon, CapitalIcon, FlagIcon, Flame, GlobeIcon, LandShape, NeighboursIcon, PixelIcon, RouteIcon, SameIcon, SatelliteIcon, ThermometerIcon,
  VideoIcon, WhoIcon,
} from './HomeArt';
import { CharacterArt } from './CharacterArt';
import { FriendCard } from './FriendCard';
import { HomeStage, type Resident } from './HomeStage';
import { LeagueShield } from './LeagueShield';
import { Logo } from './Logo';
import { MusicPlayer } from './MusicPlayer';
import { useIsGuest } from './SignInNote';
import { Report } from './Report';
import '../home.css';
import '../friends.css';

interface Props {
  data: GameData;
  player: Player;
  /** Games in this browser that are not in an account. */
  guestGames: number;
  settings: Settings;
  initial: GameConfig;
  /** The country to offer until the player picks one. */
  suggested?: string;
  onSettings: (settings: Settings) => void;
  onPlay: (config: GameConfig) => void;
}

const TIMERS = [[0, 'No time limit'], [30, '30 seconds'], [60, '1 minute'], [120, '2 minutes'], [300, '5 minutes']] as const;

type Choice = ModeId | MiniGame | 'pixel-cities';

/** All modes, folded into a few choices. The first variant is the default. */
const CHOICES: { name: string; description: string; label?: string; tiles?: boolean; variants: [Choice, string][] }[] = [
  { name: 'Video walks', description: 'Five cities on video', variants: [['video', 'Video walks']] },
  { name: 'Pixel Cities', description: 'Walk and find clues', variants: [['pixel-cities', 'Pixel Cities']] },
  {
    name: 'World', description: 'Five streets, anywhere', label: 'Movement',
    variants: [['world', 'Walk around'], ['no-move', 'Look, no walking'], ['nmpz', 'Frozen view']],
  },
  { name: 'Europe', description: 'One continent', variants: [['europe', 'Europe']] },
  { name: 'One country', description: 'Five streets, your pick', variants: [['country', 'One country']] },
  {
    name: 'Streak', description: 'Until you miss', label: 'What to get right',
    variants: MODES.filter((m) => m.streak).map((m) => [m.id, m.description]),
  },
  {
    name: 'Mini-games', description: 'Something different', label: 'Mini-game', tiles: true,
    variants: [
      ['outlines', 'Outlines'], ['flags', 'Flags'], ['anthems', 'Anthems'],
      ...(picturesAvailable ? [['satellite', 'Satellite'] as [Choice, string]] : []),
      ['route', 'Border route'], ['warmer', 'Warmer, colder'], ['whoami', 'Who am I?'],
      ['same', 'Same country?'], ['capitals', 'Capitals'], ['neighbours', 'Neighbours'],
    ],
  },
];

const EUROPE = { left: -25, right: 45, bottom: 34, top: 72 };
/** How long the globe rushes closer before the game opens. */
const LAUNCH_MS = 480;
/** More would crowd the globe. The page with friends shows them all. */
const MAX_ON_GLOBE = 24;
const MAX_FACES = 3;

const middle = (values: number[]) => values.sort((a, b) => a - b)[values.length >> 1];

/** The middle of the playable places, which is always near a road, or else of the largest piece of land. */
function middleOf(code: string, data: GameData): LatLng | null {
  const places = data.locations.filter((l) => l.country === code);
  if (places.length) return { lat: middle(places.map((l) => l.latitude)), lng: middle(places.map((l) => l.longitude)) };
  const country = data.countries.get(code);
  if (!country) return null;
  const land = outerRings(country).reduce((a, b) => (b.length > a.length ? b : a));
  const centre = (axis: 0 | 1) => {
    const values = land.map((point) => point[axis]);
    return (Math.min(...values) + Math.max(...values)) / 2;
  };
  return { lat: centre(1), lng: centre(0) };
}

export function MainMenu({ data, player, guestGames, settings, initial, suggested, onSettings, onPlay }: Props) {
  const playable = useMemo(
    () => playableCountries(data.locations)
      .map((code) => ({ code, name: data.countries.get(code)?.name ?? code }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    [data],
  );

  const [mode, setMode] = useState<Choice>(modeInfo(initial.mode).id);
  const [country, setCountry] = useState(initial.country ?? suggested);

  const isGuest = useIsGuest();
  /** Until the player has tried it. */
  const [newMode] = useState(() => !Object.keys(loadPixel().cities).length);
  const [launching, setLaunching] = useState(false);
  /** Sliding in from ranked is entrance enough. */
  const [settled] = useState(isSliding);
  const space = useRef<HTMLDivElement>(null);

  const europe = useMemo(
    () => [...data.countries.values()].filter((c) => c.continent === 'Europe' && c.code !== 'RU'),
    [data],
  );
  const italy = useMemo(() => {
    const found = data.countries.get('IT');
    return found && [found];
  }, [data]);
  const chosen = useMemo(() => {
    const found = country ? data.countries.get(country) : undefined;
    return found && [found];
  }, [data, country]);

  const friends = useFriendList();
  const list = friends?.list;
  const reloadFriends = friends?.reload;
  const signedIn = Boolean(player.profile);
  useEffect(() => {
    if (signedIn) void reloadFriends?.();
  }, [signedIn, reloadFriends]);
  const [picked, setPicked] = useState<string | null>(null);
  const friend = list?.find((f) => f.username === picked);
  const closeFriend = useCallback(() => setPicked(null), []);
  const residents = useMemo<Resident[]>(() => (list ?? []).flatMap(({ username, character, country: home }) => {
    const at = home && middleOf(home, data);
    return at ? [{ username, character, country: home, at }] : [];
  }).slice(0, MAX_ON_GLOBE), [list, data]);
  const friendCountry = friend?.country;

  const focus = useMemo<GlobeFocus | null>(() => {
    const visited = friendCountry && middleOf(friendCountry, data);
    if (visited) return { target: visited, codes: new Set([friendCountry]), pin: false };
    if (mode === 'europe' || mode === 'streak-europe') {
      return { target: { lat: 50, lng: 14 }, codes: new Set(europe.map((c) => c.code)), pin: false };
    }
    const target = mode === 'country' && country && middleOf(country, data);
    return target ? { target, codes: new Set([country]), pin: true } : null;
  }, [mode, country, data, europe, friendCountry]);

  const { profile } = player;
  const resident = useMemo<Resident | null>(() => {
    const at = profile?.country && middleOf(profile.country, data);
    return at ? { username: profile.username, character: profile.character, country: profile.country!, at } : null;
  }, [profile, data]);

  const art: Record<string, ReactNode> = {
    World: <GlobeIcon />,
    Europe: <LandShape countries={europe} within={EUROPE} />,
    'One country': chosen && <LandShape key={country} countries={chosen} />,
    'Pixel Cities': <PixelIcon />,
    Streak: <Flame />,
    'Video walks': <VideoIcon />,
    'Mini-games': italy && <LandShape countries={italy} />,
  };
  const tileArt: Partial<Record<Choice, ReactNode>> = {
    outlines: italy && <LandShape countries={italy} />,
    flags: <FlagIcon />,
    anthems: <AnthemIcon />,
    satellite: <SatelliteIcon />,
    route: <RouteIcon />,
    warmer: <ThermometerIcon />,
    whoami: <WhoIcon />,
    same: <SameIcon />,
    capitals: <CapitalIcon />,
    neighbours: <NeighboursIcon />,
  };

  const start = () => {
    const open = () => {
      if (isMiniGame(mode) || mode === 'pixel-cities') location.hash = `#/${mode}`;
      else onPlay(mode === 'country' ? { mode, country } : { mode });
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return open();
    setLaunching(true);
    setTimeout(open, LAUNCH_MS);
  };

  return (
    <main className={`home${launching ? ' launching' : ''}${friend ? ' visiting' : ''}${settled ? ' settled' : ''}`}>
      <HomeStage data={data} focus={focus} resident={resident} friends={residents} onFriend={setPicked} space={space} />
      <h1 className="home-logo"><Logo /></h1>
      <nav className="home-nav" aria-label="Pages">
        {accountsEnabled && <a className="beside" href="#/daily">Daily</a>}
        <a href="#/stats">Statistics</a>
        <a href="#/badges">Badges</a>
        {accountsEnabled && <><a href="#/duel">Duel</a><a href="#/ranked">Ranked</a><a href="#/leaderboards">Leaderboards</a></>}
        <a href="#/help">How to play</a>
      </nav>
      <AccountMenu guestLevel />
      <MusicPlayer on={settings.music} onChange={(music) => onSettings({ ...settings, music })} />

      <div className="home-space" ref={space} />
      {friend && <FriendCard friend={friend} countries={data.countries} onClose={closeFriend} />}

      <div className="home-choices" onChange={closeFriend}>
        <fieldset>
          <legend>Game mode</legend>
          {CHOICES.map(({ name, description, label, tiles, variants }) => {
            const active = variants.some(([id]) => id === mode);
            return (
              <div key={name} className="choice">
                <label>
                  <input type="radio" name="mode" checked={active} onChange={() => setMode(variants[0][0])} />
                  <b>{name}{newMode && name === 'Pixel Cities' && <em>New</em>}</b>
                  <span>{description}</span>
                  <i className="art">{art[name]}</i>
                </label>
                {active && tiles && (
                  <div className="tiles">
                    <div role="radiogroup" aria-label={label}>
                      {variants.map(([id, text]) => (
                        <label key={id}>
                          <input type="radio" name="tile" checked={id === mode} onChange={() => setMode(id)} />
                          <i>{tileArt[id]}</i>{text}
                        </label>
                      ))}
                    </div>
                  </div>
                )}
                {active && !tiles && variants.length > 1 && (
                  <select aria-label={label} value={mode} onChange={(e) => setMode(e.target.value as Choice)}>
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
          <a className="home-duel" href="#/daily">
            <b>Daily challenge</b>
            <span>Five cities, once a day</span>
            <i className="art"><CalendarIcon /></i>
          </a>
        )}
        {accountsEnabled && (
          <>
            <a className="home-duel" href="#/duel">
              <b>Duel a friend</b>
              <span>{isGuest ? 'Sign in to play with your friends' : 'Same streets, same clock'}</span>
              <i className="art" aria-hidden="true"><i /><i /></i>
            </a>
            <a className="home-duel" href="#/ranked">
              <b>Ranked</b>
              <span>{isGuest ? 'Sign in to climb the leagues' : 'Climb from Bronze to Diamond'}</span>
              <LeagueShield league={LEAGUES[4]} />
            </a>
          </>
        )}
        {accountsEnabled && (
          <div className="home-friends">
            {list?.slice(0, MAX_FACES).map((f) => (
              <button key={f.username} className="friend-face" aria-pressed={f === friend} title={f.username} aria-label={f.username} onClick={() => setPicked(f === friend ? null : f.username)}>
                <CharacterArt character={readCharacter(f.character)} head />
              </button>
            ))}
            <a className="btn" href="#/friends">{list?.length ? list.length > MAX_FACES ? 'All friends' : 'Friends' : 'Add friends'}</a>
          </div>
        )}
      </aside>

      <button className="btn primary home-play" disabled={launching} onClick={start}>
        Play
      </button>
      <div className="home-foot">
        {guestGames > 0 && (isGuest || player.profile) && (
          <p>
            <a href="#/account">
              {isGuest ? 'Sign in to save your results' : `Move your ${guestGames === 1 ? 'guest game' : `${guestGames} guest games`} to your account`}
            </a>
          </p>
        )}
        {player.games.some((g) => g.finished) && <Donate />}
      </div>
      <Report />
    </main>
  );
}
