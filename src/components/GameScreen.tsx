import { useCallback, useEffect, useRef, useState } from 'react';
import { currentRound, gameScore, isLastRound, modeInfo, ROUNDS_PER_GAME } from '../lib/gameEngine';
import { play } from '../lib/sound';
import { imagery } from '../providers/imagery';
import { ImageryBusyError } from '../providers/imagery/http';
import type { Country, Game, GameData, Guess, Round, Settings } from '../types/game';
import { GuessMap } from './GuessMap';
import { RoundResults } from './RoundResults';
import { SatelliteViewer } from './SatelliteViewer';
import { SoundButton } from './SoundButton';
import { StreetViewer } from './StreetViewer';
import { VideoViewer } from './VideoViewer';

interface Props {
  game: Game;
  data: GameData;
  settings: Settings;
  /** A guess or the next street is on its way. */
  busy: boolean;
  onReady: () => void;
  onSubmit: (guess: Guess | null, ms: number) => void;
  onNext: () => void;
  /** Replaces the location. Resolves to false when none is left. */
  onReplace: () => Promise<boolean>;
  onQuit: () => void;
}

export function GameScreen(props: Props) {
  const { game, data, settings, busy, onReady, onSubmit, onNext, onReplace, onQuit } = props;
  const round = currentRound(game);
  const mode = modeInfo(game.config.mode);
  const streak = Boolean(mode.streak);

  return (
    <div className="game">
      <GameHeader game={game} streak={streak} onQuit={onQuit} />
      {round.finished ? (
        <RoundResults
          round={round}
          mode={mode}
          last={isLastRound(game)}
          countries={data.countries}
          units={settings.units}
          onNext={onNext}
        />
      ) : (
        <PlayRound
          key={`${game.rounds.length}-${round.locationId}`}
          round={round}
          databaseProvider={data.provider}
          countries={data.countries}
          canMove={mode.canMove}
          canPan={mode.canPan}
          video={mode.video}
          satellite={mode.satellite}
          moment={game.daily && `${game.daily} ${round.locationId}`}
          pick={mode.streak === 'distance' ? undefined : mode.streak}
          timer={settings.timer}
          busy={busy}
          onReady={onReady}
          onSubmit={onSubmit}
          onReplace={onReplace}
          onQuit={onQuit}
        />
      )}
    </div>
  );
}

function GameHeader({ game, streak, onQuit }: { game: Game; streak: boolean; onQuit: () => void }) {
  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen().catch(() => {});
  };
  return (
    <header className="game-header">
      <button className="btn" onClick={onQuit}>Quit</button>
      <dl>
        <div><dt>Street</dt><dd>{game.rounds.length}{!streak && ` of ${ROUNDS_PER_GAME}`}</dd></div>
        <div className="total"><dt>{streak ? 'Streak' : 'Score'}</dt><dd>{gameScore(game).toLocaleString('en')}</dd></div>
      </dl>
      <SoundButton />
      {document.fullscreenEnabled && (
        <button className="round-btn" onClick={toggleFullscreen} aria-label="Toggle fullscreen" title="Fullscreen">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path className="line" d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" /></svg>
        </button>
      )}
    </header>
  );
}

interface PlayRoundProps {
  round: Round;
  databaseProvider: string;
  countries: Map<string, Country>;
  canMove: boolean;
  canPan: boolean;
  video?: boolean;
  satellite?: boolean;
  /** Decides where the video starts, when that has to be the same for everybody. */
  moment?: string;
  pick?: 'country' | 'continent';
  timer: number;
  busy: boolean;
  onReady: () => void;
  onSubmit: (guess: Guess | null, ms: number) => void;
  onReplace: () => Promise<boolean>;
  onQuit: () => void;
}

/** Unavailable locations in a row before the player is told about it. */
const MAX_REPLACEMENTS = 4;
let failuresInARow = 0;

function PlayRound(props: PlayRoundProps) {
  const {
    round, databaseProvider, countries, canMove, canPan, video, satellite, moment, pick, timer, busy, onReady, onSubmit, onReplace, onQuit,
  } = props;
  const { location } = round;
  const [panoramaId, setPanoramaId] = useState(!video && !satellite && databaseProvider === imagery.id ? round.locationId : null);
  const [guess, setGuess] = useState<Guess | null>(null);
  const [ready, setReady] = useState(false);
  const readyAt = useRef(0);
  const [ownSeed] = useState(() => crypto.randomUUID());
  const [error, setError] = useState<string | null>(null);

  const unavailable = useCallback(async (reason: Error) => {
    const busyService = reason instanceof ImageryBusyError;
    if (!busyService && ++failuresInARow <= MAX_REPLACEMENTS && (await onReplace())) return;
    setError(reason.message);
  }, [onReplace]);

  useEffect(() => {
    if (video || satellite || panoramaId || !location) return;
    const request = new AbortController();
    imagery
      .findNear({ lat: location.latitude, lng: location.longitude }, request.signal)
      .then((id) => (id ? setPanoramaId(id) : unavailable(new Error('No imagery near this location'))))
      .catch((reason: Error) => void (request.signal.aborted || unavailable(reason)));
    return () => request.abort();
    // Runs once per round: the component is remounted for every location.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = () => {
    if (guess && !busy && (!pick || guess.country)) {
      onSubmit(guess, Math.round(performance.now() - readyAt.current));
    }
  };

  if (error) {
    return (
      <div className="message">
        <h2>The street imagery is not loading</h2>
        <p>{error}. The service may be busy, or you may be offline.</p>
        <div className="row">
          <button className="btn primary" onClick={async () => { failuresInARow = 0; if (!(await onReplace())) onQuit(); }}>Try another place</button>
          <button className="btn" onClick={onQuit}>Back to menu</button>
        </div>
      </div>
    );
  }

  const start = () => {
    failuresInARow = 0;
    readyAt.current = performance.now();
    setReady(true);
    play('start');
    onReady();
  };

  return (
    <>
      {video && (
        <VideoViewer placeId={round.locationId} seed={moment ?? round.serverId ?? ownSeed} onReady={start} onUnavailable={unavailable} />
      )}
      {satellite && <SatelliteViewer placeId={round.locationId} onReady={start} onUnavailable={unavailable} />}
      {panoramaId && (
        <StreetViewer
          signedIn={Boolean(round.serverId)}
          panoramaId={panoramaId}
          heading={round.heading}
          canMove={canMove}
          canPan={canPan}
          onReady={start}
          onUnavailable={unavailable}
        />
      )}
      {timer > 0 && ready && <Timer seconds={timer} onEnd={() => onSubmit(guess && (!pick || guess.country) ? guess : null, timer * 1000)} />}
      <GuessMap countries={countries} pick={pick} guess={guess} onChange={setGuess} onSubmit={submit} />
    </>
  );
}

function Timer({ seconds, onEnd }: { seconds: number; onEnd: () => void }) {
  const [end] = useState(() => Date.now() + seconds * 1000);
  const [left, setLeft] = useState(seconds);

  useEffect(() => {
    const id = setInterval(() => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000))), 200);
    return () => clearInterval(id);
  }, [end]);
  useEffect(() => {
    if (left > 0 && left <= 10) play('tick');
    if (left === 0) onEnd();
    // onEnd changes on every render, and submitting twice is ignored by the engine.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  return (
    <div className={`timer ${left <= 10 ? 'urgent' : ''}`} role="timer">
      {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
    </div>
  );
}
