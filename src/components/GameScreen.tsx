import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { askToLeave } from '../lib/backGuard';
import { currentRound, gameScore, isLastRound, modeInfo, ROUNDS_PER_GAME } from '../lib/gameEngine';
import { LANGUAGE, t } from '../lib/language';
import { playCornersOf } from '../lib/mainland';
import { play } from '../lib/sound';
import { imagery } from '../providers/imagery';
import { ImageryBusyError } from '../providers/imagery/http';
import type { Country, Game, GameData, Guess, LatLng, Round, Settings } from '../types/game';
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
  /** The place of the next round, so that its video can load early. */
  onPeek: () => Promise<string | null>;
  onQuit: () => void;
}

/** A video is ready, or cannot be played. */
type VideoState = true | Error;

export function GameScreen(props: Props) {
  const { game, data, settings, busy, onReady, onSubmit, onNext, onReplace, onPeek, onQuit } = props;
  const round = currentRound(game);
  const mode = modeInfo(game.config.mode);
  const streak = Boolean(mode.streak);
  const [videos, setVideos] = useState<Record<string, VideoState>>({});
  const [marked, setMarked] = useState('');
  const [upcoming, setUpcoming] = useState({ after: '', placeId: '' });

  const chosen = game.config.country;
  const focus = useMemo(() => {
    const country = chosen && data.countries.get(chosen);
    return country
      ? playCornersOf(country, data.locations.filter((l) => l.country === chosen).map((l) => ({ lat: l.latitude, lng: l.longitude })))
      : undefined;
  }, [chosen, data]);

  // Not from the start of the round: two videos at once take a lot of data.
  const preload = Boolean(mode.video) && !isLastRound(game) && (round.finished || marked === round.locationId);
  useEffect(() => {
    if (!preload) return;
    let gone = false;
    onPeek()
      .then((placeId) => { if (placeId && !gone) setUpcoming({ after: round.locationId, placeId }); })
      // Then the video loads when its round starts.
      .catch(() => {});
    return () => { gone = true; };
    // onPeek is new on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preload, round.locationId]);

  /** The video on screen and the one that waits. Moving on keeps the player of the second. */
  const players = !mode.video ? [] : [
    ...(round.finished ? [] : [round.locationId]),
    ...(upcoming.after === round.locationId ? [upcoming.placeId] : []),
  ].filter((id) => !(videos[id] instanceof Error));

  return (
    <div className="game">
      <GameHeader round={game.rounds.length} streak={streak} score={gameScore(game)} />
      {players.map((id) => (
        <VideoViewer
          key={id}
          placeId={id}
          seed={`${game.daily ?? game.id} ${id}`}
          waiting={round.finished || id !== round.locationId}
          onReady={() => setVideos((v) => ({ ...v, [id]: true }))}
          onUnavailable={(reason) => setVideos((v) => ({ ...v, [id]: reason }))}
        />
      ))}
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
          videoState={videos[round.locationId]}
          satellite={mode.satellite}
          pick={mode.streak === 'distance' ? undefined : mode.streak}
          focus={focus}
          timer={settings.timer}
          busy={busy}
          onMark={() => setMarked(round.locationId)}
          onReady={onReady}
          onSubmit={onSubmit}
          onReplace={onReplace}
          onQuit={onQuit}
        />
      )}
    </div>
  );
}

interface HeaderProps {
  /** What a round shows. */
  what?: string;
  round: number;
  streak?: boolean;
  score: number;
}

export function GameHeader({ what = t('Street'), round, streak, score }: HeaderProps) {
  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen().catch(() => {});
  };
  return (
    <header className="game-header">
      <button className="btn" onClick={askToLeave}>{t('Quit')}</button>
      <dl>
        <div><dt>{what}</dt><dd>{streak ? round : t('{value} of {goal}', { value: round, goal: ROUNDS_PER_GAME })}</dd></div>
        <div className="total"><dt>{streak ? t('Streak') : t('Score')}</dt><dd>{score.toLocaleString(LANGUAGE)}</dd></div>
      </dl>
      <SoundButton />
      {document.fullscreenEnabled && (
        <button className="round-btn" onClick={toggleFullscreen} aria-label={t('Toggle fullscreen')} title={t('Fullscreen')}>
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
  videoState?: VideoState;
  satellite?: boolean;
  pick?: 'country' | 'continent';
  /** The corners of the country the player chose to play in. */
  focus?: LatLng[];
  timer: number;
  busy: boolean;
  /** The player put a mark on the map. */
  onMark: () => void;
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
    round, databaseProvider, countries, canMove, canPan, video, videoState, satellite, pick, focus, timer, busy, onMark, onReady, onSubmit, onReplace, onQuit,
  } = props;
  const { location } = round;
  const [panoramaId, setPanoramaId] = useState(!video && !satellite && databaseProvider === imagery.id ? round.locationId : null);
  const [guess, setGuess] = useState<Guess | null>(null);
  const [ready, setReady] = useState(false);
  const readyAt = useRef(0);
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
      .then((id) => (id ? setPanoramaId(id) : unavailable(new Error(t('No imagery near this location')))))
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

  const start = () => {
    failuresInARow = 0;
    readyAt.current = performance.now();
    setReady(true);
    play('start');
    onReady();
  };

  // The videos live in GameScreen, because the next one starts to load a round early.
  useEffect(() => {
    if (videoState instanceof Error) void unavailable(videoState);
    else if (videoState) start();
    // Once per video. The functions are new on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoState]);

  if (error) {
    return (
      <div className="message">
        <h2>{t('The street imagery is not loading')}</h2>
        <p>{t('{error}. The service may be busy, or you may be offline.', { error })}</p>
        <div className="row">
          <button className="btn primary" onClick={async () => { failuresInARow = 0; if (!(await onReplace())) onQuit(); }}>{t('Try another place')}</button>
          <button className="btn" onClick={onQuit}>{t('Back to menu')}</button>
        </div>
      </div>
    );
  }

  return (
    <>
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
      <GuessMap countries={countries} pick={pick} focus={focus} guess={guess} onChange={(g) => { setGuess(g); onMark(); }} onSubmit={submit} />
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
