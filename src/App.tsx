import { useCallback, useEffect, useMemo, useState } from 'react';
import { BadgesPage } from './components/BadgesPage';
import { BadgeToasts } from './components/BadgeToasts';
import { FinalResults } from './components/FinalResults';
import { GameScreen } from './components/GameScreen';
import { MainMenu } from './components/MainMenu';
import { StatsPage } from './components/StatsPage';
import { achievementsFor, metricsOf, newUnlocks, worldOf, type Unlock } from './lib/achievements';
import { loadGameData } from './lib/data';
import { currentRound, gameScore, modeInfo, toRecord, totalScore } from './lib/gameEngine';
import type { Player } from './lib/player';
import { useRoute } from './lib/route';
import { LocalSession } from './lib/session';
import { clearGuest, loadGuest, loadSettings, saveGuest, saveSettings } from './lib/storage';
import { xpOf } from './lib/xp';
import type { Game, GameConfig, GameData, Guess, Settings } from './types/game';

export default function App() {
  const [data, setData] = useState<GameData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadGameData().then(setData, (e: Error) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="message">
        <h2>StreetSeek could not start</h2>
        <p>{error}</p>
        <button className="btn primary" onClick={() => location.reload()}>Reload</button>
      </div>
    );
  }
  if (!data) return <div className="loader" role="status"><i /><span>Loading</span></div>;
  return <Main data={data} />;
}

function Main({ data }: { data: GameData }) {
  const route = useRoute();
  const [settings, setSettings] = useState(loadSettings);
  const [guest, setGuest] = useState(loadGuest);
  const [game, setGame] = useState<Game | null>(null);
  const [record, setRecord] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [toasts, setToasts] = useState<Unlock[]>([]);
  const [lastConfig, setLastConfig] = useState<GameConfig>({ mode: 'world' });

  const session = useMemo(() => new LocalSession(data), [data]);
  const world = useMemo(() => worldOf(data), [data]);
  const achievements = useMemo(() => achievementsFor(world), [world]);
  const player = useMemo<Player>(() => ({
    ...guest, profile: null, xp: xpOf(guest.games, guest.unlocks, achievements),
  }), [guest, achievements]);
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
    setGame(await session.start(config));
  });

  const submit = (guess: Guess | null, ms: number) => attempt(async () => {
    if (!game || currentRound(game).finished) return;
    const done = await session.submit(game, guess, ms);
    setGame({ ...done, finished: false });

    const entry = toRecord(done);
    const earlier = guest.games.filter((g) => g.id !== done.id);
    if (entry.finished) {
      const streak = Boolean(modeInfo(entry.mode).streak);
      const rivals = earlier.filter((g) => g.finished && (streak ? g.mode === entry.mode : !modeInfo(g.mode).streak));
      setRecord(gameScore(done) > Math.max(0, ...rivals.map(totalScore)));
    }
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

  const changeSettings = (s: Settings) => {
    setSettings(s);
    saveSettings(s);
  };

  const screen = () => {
    if (game?.finished) {
      return (
        <FinalResults
          game={game}
          countries={data.countries}
          units={settings.units}
          record={record}
          onAgain={() => void play(game.config)}
          onMenu={() => setGame(null)}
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
          onReady={() => session.ready()}
          onSubmit={(guess, ms) => void submit(guess, ms)}
          onNext={() => void next()}
          onReplace={replace}
          onQuit={() => setGame(null)}
        />
      );
    }
    if (route[0] === 'stats') {
      return (
        <StatsPage
          player={player}
          countries={data.countries}
          units={settings.units}
          onErase={() => { clearGuest(); setGuest({ games: [], unlocks: [] }); }}
        />
      );
    }
    if (route[0] === 'badges') {
      return (
        <BadgesPage
          player={player}
          achievements={achievements}
          world={world}
          home={settings.home}
          countries={data.countries}
          onHome={(home) => changeSettings({ ...settings, home })}
        />
      );
    }
    return (
      <MainMenu
        data={data}
        player={player}
        settings={settings}
        initial={lastConfig}
        onSettings={changeSettings}
        onPlay={(config) => void play(config)}
      />
    );
  };

  return (
    <>
      {screen()}
      {problem && (
        <div className="toast" role="alert">
          <div><h3>That did not work</h3><p>{problem}</p></div>
          <button className="toast-close" onClick={() => setProblem('')} aria-label="Dismiss">&times;</button>
        </div>
      )}
      {!problem && <BadgeToasts queue={toasts} achievements={achievements} onDismiss={dismiss} />}
    </>
  );
}
