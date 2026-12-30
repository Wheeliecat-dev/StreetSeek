import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { WhoContext } from './components/AccountMenu';
import { AccountPage } from './components/AccountPage';
import { AnthemPage } from './components/AnthemPage';
import { BadgesPage } from './components/BadgesPage';
import { BadgeToasts } from './components/BadgeToasts';
import { CapitalsPage } from './components/CapitalsPage';
import { ChallengePage } from './components/ChallengePage';
import { CrashScreen } from './components/CrashScreen';
import { DailyPage } from './components/DailyPage';
import { DuelLobby } from './components/DuelLobby';
import { DuelScreen } from './components/DuelScreen';
import { FinalResults } from './components/FinalResults';
import { FlagPage } from './components/FlagPage';
import { FriendsPage } from './components/FriendsPage';
import { GameScreen } from './components/GameScreen';
import { HelpPage } from './components/HelpPage';
import { InviteToast } from './components/InviteToast';
import { LeaderboardPage } from './components/LeaderboardPage';
import { ModePage } from './components/ModePage';
import { MainMenu } from './components/MainMenu';
import { NeighboursPage } from './components/NeighboursPage';
import { OutlinePage } from './components/OutlinePage';
import { OwnerPage } from './components/OwnerPage';
import { QuizzesPage } from './components/QuizzesPage';
import { RankedPage } from './components/RankedPage';
import { ProfilePage } from './components/ProfilePage';
import { Report } from './components/Report';
import { RoutePage } from './components/RoutePage';
import { SamePage } from './components/SamePage';
import { StatsPage } from './components/StatsPage';
import { WarmerPage } from './components/WarmerPage';
import { WhoPage } from './components/WhoPage';
import { useAccount } from './lib/account';
import { achievementsFor, metricsOf, newUnlocks, worldOf, type Unlock } from './lib/achievements';
import type { Challenge } from './lib/challenge';
import { dailyPlaces, type Daily } from './lib/daily';
import { loadGameData, loadVideoPlaces } from './lib/data';
import { FriendsContext, takeInvitation, useFriends } from './lib/friends';
import { currentRound, gameScore, modeInfo, suggestCountry, toRecord, totalScore } from './lib/gameEngine';
import { HOME, landingFor } from './lib/landing';
import { rich, t, translated } from './lib/language';
import { useMenuMusic } from './lib/music';
import { OnlineSession } from './lib/onlineSession';
import { picturesAvailable } from './lib/pictures';
import { awardPixel, PIXEL_BADGES, pixelMetrics } from './lib/pixelBadges';
import { clearPixel, loadPixel, setPixelAccount } from './lib/pixelProgress';
import { SHOWCASE_LIMIT, type Player } from './lib/player';
import { jumpHome, useRoute } from './lib/route';
import { LocalSession, type GameSession } from './lib/session';
import { setMuted } from './lib/sound';
import { clearGuest, isMiniGame, loadGuest, loadSettings, loadSuggested, rememberSuggested, saveGuest, saveGuestDaily, saveSettings } from './lib/storage';
import { accountsEnabled } from './lib/supabase';
import { tally, tallyCrash, tallySource } from './lib/tally';
import { xpOf } from './lib/xp';
import type { Game, GameConfig, GameData, Guess, Settings } from './types/game';

/** Loaded apart: nobody else needs the pixel world. */
const PixelCitiesPage = lazy(() => import('./components/PixelCitiesPage'));

export default function App() {
  const [data, setData] = useState<GameData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadGameData().then(setData, (e: Error) => {
      setError(e.message);
      tallyCrash('start', e);
    });
  }, []);

  if (error) {
    return (
      <div className="message">
        <h2>{t('StreetSeek could not start')}</h2>
        <p>{error}</p>
        <button className="btn primary" onClick={() => location.reload()}>{t('Reload')}</button>
        <Report />
      </div>
    );
  }
  // The intro in index.html stays visible while there is nothing here.
  if (!data) return null;
  return <Main data={data} />;
}

function Main({ data }: { data: GameData }) {
  const route = useRoute();
  const landing = landingFor(route);
  useEffect(() => { const { name, title } = landing ?? HOME; document.title = translated(title) ? t(title) : `${t(name)} | StreetSeek`; }, [landing]);
  useEffect(tallySource, []);
  useEffect(() => tally('view', route[0] || 'home'), [route[0]]);
  const [settings, setSettings] = useState(loadSettings);
  const [guest, setGuest] = useState(loadGuest);
  const [game, setGame] = useState<Game | null>(null);
  const [record, setRecord] = useState(false);
  /** Whether a game of Pixel Cities is going on. */
  const [pixelGame, setPixelGame] = useState(false);
  const [pixel, setPixel] = useState(loadPixel);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [toasts, setToasts] = useState<Unlock[]>([]);
  const [lastConfig, setLastConfig] = useState<GameConfig>({ mode: 'video' });
  /** Chosen once per visit, so it stays put while the player moves between pages. */
  const [suggested] = useState(() => suggestCountry(data.locations, loadSuggested()));
  useEffect(() => {
    if (suggested) rememberSuggested(suggested);
  }, [suggested]);

  const account = useAccount();
  const local = useMemo(() => new LocalSession(data), [data]);
  const online = useMemo(() => new OnlineSession(data.countries), [data]);
  /** A game stays with the session that started it, even if the login changes meanwhile. */
  const [session, setSession] = useState<GameSession>(local);
  const world = useMemo(() => worldOf(data), [data]);
  const achievements = useMemo(() => achievementsFor(world), [world]);
  const guestPlayer = useMemo<Player>(() => ({
    ...guest, profile: null, xp: xpOf(guest.games, guest.unlocks, achievements),
  }), [guest, achievements]);
  const player = account.player ?? guestPlayer;
  const { profile } = player;
  const who = useMemo(() => ({ account, player }), [account, player]);
  // An invitation must not cover a game that is being played.
  const watching = !game && !(route[0] === 'duel' && route[1]) && route[0] !== 'ranked' && !pixelGame;
  // A duel can start at any moment while its room is open. The page of a mini-game is the mini-game.
  const playing = Boolean(game && !game.finished) || (route[0] === 'duel' && Boolean(route[1])) || isMiniGame(route[0]) || pixelGame;
  useMenuMusic(settings.music, playing);
  const friends = useFriends(profile?.username, watching);
  useEffect(() => {
    if (account.status !== 'signed-in') return;
    const code = takeInvitation();
    if (code) location.hash = `#/friend/${encodeURIComponent(code)}`;
  }, [account.status]);
  const { status, savePixel } = account;
  const saved = account.player?.pixel ?? null;
  const pixelReady = status === 'guest' || status === 'off' || Boolean(saved);
  const checkPixel = useCallback(() => {
    // Until the account has loaded, badges it already has would look new.
    const fresh = pixelReady ? awardPixel() : [];
    setPixel(loadPixel());
    // Older progress can earn several tiers of a badge at once. Only the highest is news.
    const news = fresh.filter((u) => !fresh.some((other) => other.id === u.id && other.tier > u.tier));
    if (news.length) setToasts((q) => [...q, ...news]);
    if (status === 'signed-in') void savePixel();
  }, [pixelReady, status, savePixel]);
  // Also after a save: progress of two devices together can earn a badge.
  useEffect(() => {
    setPixelAccount(saved);
    checkPixel();
  }, [saved, checkPixel]);
  const allBadges = useMemo(() => [...achievements, ...PIXEL_BADGES], [achievements]);
  const pixelNumbers = useMemo(() => pixelMetrics(pixel), [pixel]);
  const dismiss = useCallback(() => setToasts((q) => q.slice(1)), []);

  /** Runs one step of a game at a time and reports what went wrong. */
  const attempt = async <T,>(step: () => Promise<T>): Promise<T | undefined> => {
    if (busy) return undefined;
    setBusy(true);
    setProblem('');
    try {
      return await step();
    } catch (e) {
      setProblem((e as Error).message);
      return undefined;
    } finally {
      setBusy(false);
    }
  };

  const play = (config: GameConfig) => attempt(async () => {
    setLastConfig(config);
    setRecord(false);
    const chosen = account.player ? online
      : modeInfo(config.mode).video ? new LocalSession({ ...data, locations: await loadVideoPlaces() }) : local;
    setSession(chosen);
    setGame(await chosen.start(config));
    tally('start', config.mode);
  });

  /** Runs in the browser for everybody: the answers may be known, so nothing is recorded. */
  const playChallenge = ({ config, places, score }: Challenge, from: GameData) => attempt(async () => {
    setLastConfig(config);
    setRecord(false);
    const chosen = new LocalSession(from, places);
    setSession(chosen);
    setGame({ ...await chosen.start(config), toBeat: score });
    tally('start', 'challenge');
    // Quitting leads to the menu. The back button returns to the challenge.
    location.hash = '#/';
  });

  const playDaily = ({ day, places, mine }: Daily) => attempt(async () => {
    setRecord(false);
    if (account.player) {
      setSession(online);
      setGame(await online.startDaily());
      if (!mine) tally('start', 'daily');
      return;
    }
    if (!places) throw new Error(t('Reload the page to play as a guest.'));
    const today = await dailyPlaces(places, data);
    const chosen = new LocalSession(today.from, today.places);
    setSession(chosen);
    setGame({ ...await chosen.start({ mode: 'video' }), daily: day });
    tally('start', 'daily');
  });

  const submit = (guess: Guess | null, ms: number) => attempt(async () => {
    if (!game || currentRound(game).finished) return;
    const { game: done, reward } = await session.submit(game, guess, ms);
    setGame({ ...done, finished: false });
    const entry = toRecord(done);
    if (entry.finished) tally('finish', done.toBeat !== undefined ? 'challenge' : done.daily ? 'daily' : done.config.mode);
    if (done.toBeat !== undefined) return;

    const earlier = (reward ? player : guest).games.filter((g) => g.id !== done.id);
    if (entry.finished) {
      const streak = Boolean(modeInfo(entry.mode).streak);
      const rivals = earlier.filter((g) => g.finished && (streak ? g.mode === entry.mode : !modeInfo(g.mode).streak));
      setRecord(gameScore(done) > Math.max(0, ...rivals.map(totalScore)));
    }
    if (reward) {
      account.applyRound(entry, reward.unlocked, reward.xp);
      setToasts((q) => [...q, ...reward.unlocked]);
      return;
    }
    if (done.daily && entry.finished) saveGuestDaily(done.daily, gameScore(done));
    const games = [...earlier, entry];
    const fresh = newUnlocks(achievements, metricsOf(games, world, settings.home), guest.unlocks);
    const next = { games, unlocks: [...guest.unlocks, ...fresh] };
    saveGuest(next.games, next.unlocks);
    setGuest(next);
    setToasts((q) => [...q, ...fresh]);
  });

  const next = () => attempt(async () => {
    if (!game) return;
    const following = toRecord(game).finished ? null : await session.next(game);
    setGame(following ?? { ...game, finished: true });
  });

  const replace = async () => {
    const swapped = game && (await session.replace(game).catch(() => null));
    if (swapped) setGame(swapped);
    return Boolean(swapped);
  };

  const importGuest = async () => {
    const { added, unlocked } = await account.importGuest(guest.games);
    setGuest({ games: [], unlocks: [] });
    // Badges the guest already saw are not news.
    const seen = new Set(guest.unlocks.map((u) => `${u.id}:${u.tier}`));
    setToasts(unlocked.filter((u) => !seen.has(`${u.id}:${u.tier}`)));
    return t('Moved {added} {added|game|games} to your account.', { added });
  };

  /** The server awarded badges during the duel. Show the ones that are new. */
  const refreshAfterDuel = async () => {
    const seen = new Set(player.unlocks.map((u) => `${u.id}:${u.tier}`));
    const fresh = await account.reload();
    if (fresh) setToasts((q) => [...q, ...fresh.unlocks.filter((u) => !seen.has(`${u.id}:${u.tier}`))]);
  };

  const saveShowcase = (showcase: string[]) => void attempt(() => account.saveProfile({ showcase }));

  const changeSettings = (s: Settings) => {
    // Whoever asks for music wants to hear it.
    if (s.music && !settings.music) setMuted(false);
    setSettings(s);
    saveSettings(s);
  };

  const screen = () => {
    if (account.recovering && !game) {
      return <AccountPage account={account} countries={data.countries} guestGames={guest.games} onImport={importGuest} music={settings.music} onMusic={(music) => changeSettings({ ...settings, music })} />;
    }
    if (game?.finished) {
      return (
        <FinalResults
          game={game}
          countries={data.countries}
          units={settings.units}
          record={record}
          onAgain={() => void play(game.config)}
          onMenu={() => { setGame(null); jumpHome(); }}
          onLeave={() => setGame(null)}
        />
      );
    }
    if (game) {
      return (
        <GameScreen
          game={game}
          data={data}
          settings={settings}
          busy={busy}
          onReady={() => session.ready(game)}
          onSubmit={(guess, ms) => void submit(guess, ms)}
          onNext={() => void next()}
          onReplace={replace}
          onPeek={() => session.peek(game)}
          onQuit={() => setGame(null)}
        />
      );
    }
    if (route[0] === 'play') {
      return <ChallengePage key={route.join('/')} link={route.slice(1)} data={data} busy={busy} onPlay={(c, from) => void playChallenge(c, from)} />;
    }
    if (accountsEnabled && route[0] === 'daily') {
      return <DailyPage account={account} countries={data.countries} units={settings.units} busy={busy} onPlay={(d) => void playDaily(d)} />;
    }
    if (route[0] === 'outlines') return <OutlinePage countries={data.countries} />;
    if (landing?.modes && (route[0] !== 'satellite' || picturesAvailable)) {
      return <ModePage key={landing.path} landing={landing} modes={landing.modes} data={data} suggested={suggested} busy={busy} onPlay={(config) => void play(config)} />;
    }
    if (route[0] === 'pixel-cities') {
      return (
        <Suspense fallback={<div className="loader" role="status">{rich('<0/>Loading Pixel Cities', {}, <i />)}</div>}>
          <PixelCitiesPage link={route.slice(1)} countries={data.countries} units={settings.units} onPlaying={setPixelGame} progress={pixel} signedIn={Boolean(profile)} onProgress={checkPixel} />
        </Suspense>
      );
    }
    if (route[0] === 'flags') return <FlagPage countries={data.countries} />;
    if (route[0] === 'anthems') return <AnthemPage countries={data.countries} />;
    if (route[0] === 'route') return <RoutePage countries={data.countries} />;
    if (route[0] === 'warmer') return <WarmerPage countries={data.countries} units={settings.units} />;
    if (route[0] === 'whoami') return <WhoPage countries={data.countries} />;
    if (route[0] === 'same') return <SamePage data={data} />;
    if (route[0] === 'capitals') return <CapitalsPage countries={data.countries} units={settings.units} />;
    if (route[0] === 'neighbours') return <NeighboursPage countries={data.countries} />;
    if (route[0] === 'quizzes') return <QuizzesPage />;
    if (route[0] === 'help') return <HelpPage units={settings.units} />;
    if (route[0] === 'stats') {
      return (
        <StatsPage
          player={player}
          countries={data.countries}
          units={settings.units}
          onErase={profile || !(guest.games.length || pixel.games || Object.keys(pixel.cities).length) ? undefined : () => {
            clearGuest();
            setGuest({ games: [], unlocks: [] });
            clearPixel();
            setPixel(loadPixel());
          }}
        />
      );
    }
    if (route[0] === 'badges') {
      return (
        <BadgesPage
          player={{ ...player, unlocks: [...player.unlocks.filter((u) => !pixel.badges.some((b) => b.id === u.id)), ...pixel.badges] }}
          achievements={allBadges}
          world={world}
          extra={pixelNumbers}
          home={profile ? profile.country ?? '' : settings.home}
          countries={data.countries}
          onHome={profile ? undefined : (home) => changeSettings({ ...settings, home })}
          onShowcase={profile ? saveShowcase : undefined}
        />
      );
    }
    if (accountsEnabled && route[0] === 'duel' && route[1] && account.player) {
      return <DuelScreen key={route[1]} id={route[1]} countries={data.countries} units={settings.units} onFinished={() => void refreshAfterDuel()} onPixel={checkPixel} />;
    }
    if (accountsEnabled && (route[0] === 'duel' || route[0] === 'join')) {
      return <DuelLobby key={route[1]} account={account} invitation={route[0] === 'join' ? route[1] : undefined} />;
    }
    if (accountsEnabled && route[0] === 'invite' && route[1]) {
      return <DuelLobby key={route[1]} account={account} friend={route[1]} />;
    }
    if (accountsEnabled && (route[0] === 'friends' || route[0] === 'friend')) {
      return <FriendsPage account={account} countries={data.countries} invitation={route[0] === 'friend' ? route[1] : undefined} />;
    }
    if (accountsEnabled && route[0] === 'ranked') {
      return <RankedPage account={account} searching={route[1] === 'find'} />;
    }
    // Not linked anywhere. The server decides who gets to see the numbers.
    if (accountsEnabled && route[0] === 'owner') return <OwnerPage account={account} />;
    if (accountsEnabled && route[0] === 'leaderboards') {
      return <LeaderboardPage profile={profile} countries={data.countries} units={settings.units} />;
    }
    if (accountsEnabled && route[0] === 'account') {
      return <AccountPage account={account} countries={data.countries} guestGames={guest.games} onImport={importGuest} music={settings.music} onMusic={(music) => changeSettings({ ...settings, music })} />;
    }
    if (accountsEnabled && route[0] === 'u' && route[1]) {
      return <ProfilePage username={route[1]} account={account} achievements={allBadges} countries={data.countries} />;
    }
    return (
      <MainMenu
        data={data}
        player={player}
        guestGames={guest.games.length}
        settings={settings}
        initial={lastConfig}
        suggested={suggested}
        onSettings={changeSettings}
        onPlay={(config) => void play(config)}
      />
    );
  };

  const canShowcase = profile && profile.showcase.length < SHOWCASE_LIMIT
    && player.unlocks.some((u) => u.id === toasts[0]?.id);
  const addToShowcase = canShowcase
    ? (id: string) => {
      if (!profile.showcase.includes(id)) saveShowcase([...profile.showcase, id]);
      dismiss();
    }
    : undefined;

  const where = game ? game.config.mode : route[0] || 'home';

  return (
    <WhoContext value={who}>
      {/* The key gives the next screen a fresh start after a crash. */}
      <CrashScreen key={where} where={where}><FriendsContext value={friends}>{screen()}</FriendsContext></CrashScreen>
      {problem && (
        <div className="toast" role="alert">
          <div><h3>{t('That did not work')}</h3><p>{problem}</p></div>
          <button className="toast-close" onClick={() => setProblem('')} aria-label={t('Dismiss')}>&times;</button>
        </div>
      )}
      {!problem && watching && toasts.length === 0 && <InviteToast friends={friends} />}
      {!problem && <BadgeToasts queue={toasts} achievements={allBadges} onDismiss={dismiss} onShowcase={addToShowcase} />}
    </WhoContext>
  );
}
