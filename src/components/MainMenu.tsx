import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { readCharacter } from '../lib/character';
import { useFriendList } from '../lib/friends';
import { outerRings, type GlobeFocus } from '../lib/globe';
import { MODES, modeInfo, playableCountries } from '../lib/gameEngine';
import { LANGUAGE, t } from '../lib/language';
import { picturesAvailable } from '../lib/pictures';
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
  AnthemIcon, CalendarIcon, CapitalIcon, FlagIcon, Flame, GlobeIcon, LandmarkIcon, LandShape, NeighboursIcon, PixelIcon, RouteIcon, SameIcon, SatelliteIcon, ThermometerIcon,
  VideoIcon, WhoIcon,
} from './HomeArt';
import { CharacterArt } from './CharacterArt';
import { FriendCard } from './FriendCard';
import { HomeStage, type Resident } from './HomeStage';
import { LanguageSelect } from './LanguageSelect';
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

const TIMERS = [[0, t('No time limit')], [30, t('30 seconds')], [60, t('1 minute')], [120, t('2 minutes')], [300, t('5 minutes')]] as const;

type Choice = ModeId | MiniGame | 'pixel-cities';

const STREAKS = MODES.filter((m) => m.streak);
const isStreak = (choice: Choice) => STREAKS.some((m) => m.id === choice);

/** All modes, folded into a few choices. The first variant is the default. */
const CHOICES: { name: string; description: string; label?: string; tiles?: boolean; variants: [Choice, string][] }[] = [
  { name: t('Video walks'), description: t('Five cities on video'), variants: [['video', t('Video walks')]] },
  { name: t('Pixel Cities'), description: t('Walk and find clues'), variants: [['pixel-cities', t('Pixel Cities')]] },
  {
    name: t('World'), description: t('Five streets, anywhere'), label: t('Movement'),
    variants: [['world', t('Walk around')], ['no-move', t('Look, no walking')], ['nmpz', t('Frozen view')]],
  },
  {
    name: t('One continent'), description: t('Five streets, your pick'), label: t('Continent'),
    variants: MODES.filter((m) => m.continent && !m.streak).map((m) => [m.id, m.name]),
  },
  { name: t('One country'), description: t('Five streets, your pick'), variants: [['country', t('One country')]] },
  { name: t('Landmarks'), description: t('Name five wireframes'), variants: [['landmarks', t('Landmarks')]] },
  {
    name: t('Mini-games'), description: t('Something different'), label: t('Mini-game'), tiles: true,
    variants: [
      ['outlines', t('Outlines')], ['flags', t('Flags')], ['anthems', t('Anthems')],
      ...(picturesAvailable ? [['satellite', t('Satellite')] as [Choice, string]] : []),
      ['route', t('Border route')], ['warmer', t('Warmer, colder')], ['whoami', t('Who am I?')],
      ['same', t('Same country?')], ['capitals', t('Capitals')], ['neighbours', t('Neighbours')],
      // One tile for all streaks. A list below the tiles tells them apart.
      [STREAKS[0].id, t('Streak')],
    ],
  },
];

/** What the picture of a continent shows, and where the globe turns to. */
const CONTINENTS: Record<string, { within: { left: number; right: number; bottom: number; top: number }; target: LatLng }> = {
  Europe: { within: { left: -25, right: 45, bottom: 34, top: 72 }, target: { lat: 50, lng: 14 } },
  Africa: { within: { left: -26, right: 58, bottom: -36, top: 38 }, target: { lat: 3, lng: 20 } },
  Asia: { within: { left: 25, right: 150, bottom: -12, top: 56 }, target: { lat: 32, lng: 88 } },
  'North America': { within: { left: -170, right: -50, bottom: 7, top: 84 }, target: { lat: 45, lng: -100 } },
  Oceania: { within: { left: 110, right: 180, bottom: -48, top: 0 }, target: { lat: -25, lng: 145 } },
  'South America': { within: { left: -82, right: -34, bottom: -56, top: 13 }, target: { lat: -18, lng: -60 } },
};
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
      .sort((a, b) => a.name.localeCompare(b.name, LANGUAGE)),
    [data],
  );

  const [mode, setMode] = useState<Choice>(modeInfo(initial.mode).id);
  const [country, setCountry] = useState(initial.country ?? suggested);

  const isGuest = useIsGuest();
  const [launching, setLaunching] = useState(false);
  /** Sliding in from ranked is entrance enough. */
  const [settled] = useState(isSliding);
  const space = useRef<HTMLDivElement>(null);

  const continent = MODES.find((m) => m.id === mode)?.continent ?? 'Europe';
  const land = useMemo(
    () => [...data.countries.values()].filter((c) => c.continent === continent && c.code !== 'RU'),
    [data, continent],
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
    if (MODES.some((m) => m.id === mode && m.continent)) {
      return { target: CONTINENTS[continent].target, codes: new Set(land.map((c) => c.code)), pin: false };
    }
    const target = mode === 'country' && country && middleOf(country, data);
    return target ? { target, codes: new Set([country]), pin: true } : null;
  }, [mode, country, data, continent, land, friendCountry]);

  const { profile } = player;
  const resident = useMemo<Resident | null>(() => {
    const at = profile?.country && middleOf(profile.country, data);
    return at ? { username: profile.username, character: profile.character, country: profile.country!, at } : null;
  }, [profile, data]);

  const art: Partial<Record<Choice, ReactNode>> = {
    world: <GlobeIcon />,
    europe: <LandShape key={continent} countries={land} within={CONTINENTS[continent].within} />,
    country: chosen && <LandShape key={country} countries={chosen} />,
    'pixel-cities': <PixelIcon />,
    landmarks: <LandmarkIcon />,
    video: <VideoIcon />,
    outlines: italy && <LandShape countries={italy} />,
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
    [STREAKS[0].id]: <Flame />,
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
      <nav className="home-nav" aria-label={t('Pages')}>
        {accountsEnabled && <a className="beside" href="#/daily">{t('Daily')}</a>}
        <a href="#/stats">{t('Statistics')}</a>
        <a href="#/badges">{t('Badges')}</a>
        {accountsEnabled && <><a href="#/duel">{t('Duel')}</a><a href="#/ranked">{t('Ranked')}</a><a href="#/leaderboards">{t('Leaderboards')}</a></>}
        <a href="#/help">{t('How to play')}</a>
      </nav>
      <AccountMenu guestLevel />
      <MusicPlayer on={settings.music} onChange={(music) => onSettings({ ...settings, music })} />

      <div className="home-space" ref={space} />
      {friend && <FriendCard friend={friend} countries={data.countries} onClose={closeFriend} />}

      <div className="home-choices" onChange={closeFriend}>
        <fieldset>
          <legend>{t('Game mode')}</legend>
          {CHOICES.map(({ name, description, label, tiles, variants }) => {
            const active = variants.some(([id]) => id === mode) || Boolean(tiles && isStreak(mode));
            return (
              <div key={name} className="choice">
                <label>
                  <input type="radio" name="mode" checked={active} onChange={() => setMode(variants[0][0])} />
                  <b>{name}{variants[0][0] === 'pixel-cities' && <em>{t('New')}</em>}</b>
                  <span>{description}</span>
                  <i className="art">{art[variants[0][0]]}</i>
                </label>
                {active && tiles && (
                  <div className="tiles">
                    <div role="radiogroup" aria-label={label}>
                      {variants.map(([id, text]) => (
                        <label key={id}>
                          <input type="radio" name="tile" checked={id === mode || (isStreak(id) && isStreak(mode))} onChange={() => setMode(id)} />
                          <i>{tileArt[id]}</i>{text}
                        </label>
                      ))}
                    </div>
                  </div>
                )}
                {active && tiles && isStreak(mode) && (
                  <select aria-label={t('What to get right')} value={mode} onChange={(e) => setMode(e.target.value as Choice)}>
                    {STREAKS.map((m) => <option key={m.id} value={m.id}>{m.description}</option>)}
                  </select>
                )}
                {active && !tiles && variants.length > 1 && (
                  <select aria-label={label} value={mode} onChange={(e) => setMode(e.target.value as Choice)}>
                    {variants.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
                  </select>
                )}
                {active && mode === 'country' && (
                  <select aria-label={t('Country')} value={country} onChange={(e) => setCountry(e.target.value)}>
                    {playable.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
                  </select>
                )}
              </div>
            );
          })}
        </fieldset>
        <div className="home-settings">
          <select aria-label={t('Time per street')} value={settings.timer} onChange={(e) => onSettings({ ...settings, timer: Number(e.target.value) })}>
            {TIMERS.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
          </select>
          <select aria-label={t('Distances in')} value={settings.units} onChange={(e) => onSettings({ ...settings, units: e.target.value as Settings['units'] })}>
            <option value="km">{t('Kilometres')}</option>
            <option value="mi">{t('Miles')}</option>
          </select>
          <LanguageSelect />
        </div>
      </div>

      <aside className="home-side">
        <DayStreak games={player.games} />
        {accountsEnabled && (
          <a className="home-duel" href="#/daily">
            <b>{t('Daily challenge')}</b>
            <span>{t('Five cities, once a day')}</span>
            <i className="art"><CalendarIcon /></i>
          </a>
        )}
        {accountsEnabled && (
          <>
            <a className="home-duel" href="#/duel">
              <b>{t('Duel a friend')}</b>
              <span>{isGuest ? t('Sign in to play with your friends') : t('Same streets, same clock')}</span>
              <i className="art" aria-hidden="true"><i /><i /></i>
            </a>
            <a className="home-duel" href="#/ranked">
              <b>{t('Ranked')}</b>
              <span>{isGuest ? t('Sign in to climb the leagues') : t('Climb from Bronze to Diamond')}</span>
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
            <a className="btn" href="#/friends">{list?.length ? list.length > MAX_FACES ? t('All friends') : t('Friends') : t('Add friends')}</a>
          </div>
        )}
      </aside>

      <button className="btn primary home-play" disabled={launching} onClick={start}>
        {t('Play')}
      </button>
      <div className="home-foot">
        {guestGames > 0 && (isGuest || player.profile) && (
          <p>
            <a href="#/account">
              {isGuest ? t('Sign in to save your results') : guestGames === 1 ? t('Move your guest game to your account') : t('Move your {guestGames} guest {guestGames|game|games} to your account', { guestGames })}
            </a>
          </p>
        )}
        {player.games.some((g) => g.finished) && <Donate />}
      </div>
      <Report />
    </main>
  );
}
