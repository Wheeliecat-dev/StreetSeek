import { useEffect, useMemo, useRef, useState } from 'react';
import { asRound, duelModeName, quizOf, thingOf, useDuel, type Duel, type DuelPlayer, type DuelQuiz, type DuelRound } from '../lib/duel';
import { useFriendList } from '../lib/friends';
import { formatDistance, placeName } from '../lib/format';
import { modeInfo, ROUNDS_PER_GAME } from '../lib/gameEngine';
import { leagueOf, signed } from '../lib/league';
import { play } from '../lib/sound';
import { rpc } from '../lib/supabase';
import { levelOf } from '../lib/xp';
import type { Country, Guess, ModeId, Settings } from '../types/game';
import { Arena, FaceOff } from './Arena';
import { timeName } from './DuelLobby';
import { Flag } from './FlagPage';
import { Confetti, CountUp } from './Flair';
import { GuessMap } from './GuessMap';
import { LeagueShield } from './LeagueShield';
import { NameForm } from './NameForm';
import { CharacterArt } from './CharacterArt';
import { readCharacter } from '../lib/character';
import { Outline } from './OutlinePage';
import { Page } from './Page';
import { StreetViewer } from './StreetViewer';
import { SatelliteViewer } from './SatelliteViewer';
import { ResultMap } from './ResultMap';
import { SoundButton } from './SoundButton';
import '../friends.css';
import { Versus } from './Versus';
import { VideoCredit, VideoViewer } from './VideoViewer';

interface Props {
  id: string;
  countries: Map<string, Country>;
  units: Settings['units'];
  /** The match is over, so history, badges and XP may have changed. */
  onFinished: () => void;
}

type Connection = ReturnType<typeof useDuel>;
const exit = () => { location.hash = '#/duel'; };
const points = (n: number) => n.toLocaleString('en');
const nameOf = (p: DuelPlayer | null) => p?.username ?? 'Deleted player';

/** One match, from the waiting room to the final score. Mounted fresh for every match. */
export function DuelScreen({ id, countries, units, onFinished }: Props) {
  const connection = useDuel(id);
  const { duel, missing, offline, act } = connection;
  const [seen, setSeen] = useState(0);
  const played = useRef(false);

  const status = duel?.status;
  useEffect(() => {
    if (status === 'playing') played.current = true;
    if (status === 'finished' && played.current) onFinished();
    // Once per match. onFinished is new on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  if (missing) {
    return <Page title="No such duel"><p>This room is closed, or it belongs to other players.</p><p><a href="#/duel">Set up a duel</a></p></Page>;
  }
  if (!duel) return <div className="loader" role="status"><i /><span>{offline ? 'Trying to connect' : 'Loading'}</span></div>;
  if (duel.status === 'waiting') return <WaitingRoom duel={duel} />;

  const round = duel.rounds.at(-1);
  // The last result stays up after the match ends, until the player moves on.
  const showResult = round?.location && (duel.status === 'playing' || (duel.ended === 'played' && played.current && seen < round.n));
  if (duel.status === 'finished' && !showResult) return <DuelResult duel={duel} countries={countries} units={units} />;

  return (
    <div className="game">
      <DuelHeader duel={duel} />
      {showResult ? (
        <StreetResult
          key={round.n}
          duel={duel}
          round={round}
          countries={countries}
          units={units}
          now={connection.now}
          onContinue={() => {
            setSeen(round.n);
            if (duel.status === 'playing') void act('duel_continue', { p_n: round.n });
          }}
        />
      ) : round
        ? <DuelStreet key={`${round.n}-${round.locationId}`} duel={duel} round={round} connection={connection} countries={countries} />
        : !duel.ranked && <div className="loader" role="status"><i /><span>Loading</span></div>}
      {duel.ranked && duel.rounds.length <= 1 && !showResult && <MatchIntro duel={duel} startsAt={round?.startsAt ?? null} now={connection.now} />}
      {(offline || duel.opponentAway) && (
        <p className="notice duel-notice" role="status">
          {offline ? 'Connection lost. Trying again.' : `${nameOf(duel.opponent)} lost connection. They have 90 seconds to return.`}
        </p>
      )}
    </div>
  );
}

function MatchIntro({ duel, startsAt, now }: { duel: Duel; startsAt: number | null; now: () => number }) {
  return <Versus duel={duel} countdown={useSecondsTo(startsAt, now)} />;
}

function Avatar({ player }: { player: DuelPlayer | null }) {
  return <i className="dot" style={{ background: player?.avatarColor }} aria-hidden="true" />;
}

function WaitingRoom({ duel }: { duel: Duel }) {
  const [copied, setCopied] = useState(false);
  const link = `${location.origin}${import.meta.env.BASE_URL}#/join/${duel.code}`;
  const close = () => void rpc('leave_duel', { p_duel: duel.id }).catch(() => {}).then(exit);
  const copy = () => navigator.clipboard.writeText(link).then(() => setCopied(true), () => {});

  return (
    <Arena title={duel.code ? 'Your room is open' : 'Waiting for your opponent'}>
      <div className="arena-body duel-room">
        <FaceOff waiting />
        <p role="status">{duel.code ? 'The duel starts as soon as your friend joins. Keep this page open.' : 'The match starts as soon as they accept. Keep this page open.'}</p>
        {duel.code && (
          <>
            <p className="room-code" aria-label={`Room code ${[...duel.code].join(' ')}`}>{duel.code}</p>
            <div className="duel-link">
              <input readOnly aria-label="Invitation link" value={link} onFocus={(e) => e.target.select()} />
              <button className="btn primary" onClick={copy}>{copied ? 'Link copied' : 'Copy link'}</button>
            </div>
          </>
        )}
        <p className="dim">
          {duelModeName(duel.mode)}, {timeName(duel.seconds!)} per round, {duel.bestOf === 3 ? `match ${duel.match} in a best of three` : 'one match'}.
        </p>
        {duel.code && <InviteFriends duel={duel.id} />}
        <button className="btn quiet" onClick={close}>Close the room</button>
      </div>
    </Arena>
  );
}

const ANSWER_MS = 8000;

/** Friends to ask into the room, with their answers. */
function InviteFriends({ duel }: { duel: string }) {
  const friends = useFriendList();
  const [problem, setProblem] = useState('');
  const { list, reload } = friends!;
  const waiting = list?.some((f) => f.invited === 'waiting') ?? false;

  useEffect(() => { void reload(); }, [reload]);
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => void reload(), ANSWER_MS);
    return () => clearInterval(timer);
  }, [waiting, reload]);

  if (!list?.length) return null;
  const invite = (username: string) => {
    setProblem('');
    rpc('invite_friend', { p_duel: duel, p_username: username }).then(reload, (e: Error) => setProblem(e.message));
  };
  return (
    <section className="card form">
      <h2>Invite a friend</h2>
      <p>Friends who have StreetSeek open see your invitation. Send the others the link.</p>
      {problem && <p className="form-error" role="alert">{problem}</p>}
      <ul className="friend-picks">
        {list.toSorted((a, b) => Number(Boolean(b.invited)) - Number(Boolean(a.invited))).map((f) => (
          <li key={f.username}>
            <span className="friend-face"><CharacterArt character={readCharacter(f.character)} head /></span>
            <b>{f.username}</b>
            {f.invited
              ? <span role="status">{f.invited === 'waiting' ? 'Invited' : 'Not now'}</span>
              : <button className="btn" onClick={() => invite(f.username)} aria-label={`Invite ${f.username}`}>Invite</button>}
          </li>
        ))}
      </ul>
    </section>
  );
}

function DuelHeader({ duel }: { duel: Duel }) {
  const [leaving, setLeaving] = useState(false);
  const leave = () => void rpc('leave_duel', { p_duel: duel.id }).then(duel.ranked ? () => { location.hash = '#/ranked'; } : exit, () => setLeaving(false));
  return (
    <header className="game-header duel-header">
      {leaving ? (
        <>
          <button className="btn light" onClick={leave}>Leave and lose</button>
          <button className="btn" autoFocus onClick={() => setLeaving(false)}>Stay</button>
        </>
      ) : <button className="btn" onClick={() => setLeaving(true)}>Leave</button>}
      <dl>
        <div className="duel-street"><dt>{thingOf(duel.mode)}</dt><dd>{Math.max(1, duel.rounds.length)} of {ROUNDS_PER_GAME}</dd></div>
        {[duel.me, duel.opponent].map((p, i) => (
          <div key={i} className="duel-side"><dt><Avatar player={p} />{i === 0 && <b className="duel-you">You</b>}<span>{nameOf(p)}</span></dt><dd>{points(p?.total ?? 0)}</dd></div>
        ))}
      </dl>
      <SoundButton />
    </header>
  );
}

/** Seconds until a server time, kept up to date. */
function useSecondsTo(at: number | null, now: () => number): number | null {
  const [, refresh] = useState(0);
  useEffect(() => {
    if (at === null) return;
    const id = setInterval(() => refresh((n) => n + 1), 200);
    return () => clearInterval(id);
  }, [at]);
  return at === null ? null : Math.max(0, Math.ceil((at - now()) / 1000));
}

/** A street can load faster than the players of a ranked match are introduced. */
const INTRO_MS = 3200;

interface StreetProps {
  duel: Duel;
  round: DuelRound;
  connection: Connection;
  countries: Map<string, Country>;
}

/** What a quiz asks about. */
function QuizShape({ quiz, country, shown, onReady, onUnavailable }: {
  quiz: DuelQuiz; country: Country; shown: boolean; onReady?: () => void; onUnavailable?: () => void;
}) {
  // An outline is drawn from borders that are already here.
  useEffect(() => {
    if (quiz === 'outlines') onReady?.();
    // Once per question. The callbacks are new on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return quiz === 'flags'
    ? <Flag country={country} shown={shown} onLoad={onReady} onError={onUnavailable} />
    : <Outline country={country} shown={shown} />;
}

function DuelStreet({ duel, round, connection, countries }: StreetProps) {
  const { act, now } = connection;
  const quiz = quizOf(duel.mode);
  const { canMove, canPan, video, satellite } = modeInfo(duel.mode as ModeId);
  const pool = useMemo(() => quiz?.pool(countries.values()) ?? [], [duel.mode, countries]); // eslint-disable-line react-hooks/exhaustive-deps
  const [typed, setTyped] = useState<Country>();
  const [guess, setGuess] = useState<Guess | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [sent, setSent] = useState(false);
  const countdown = useSecondsTo(round.startsAt, now);
  const left = useSecondsTo(round.endsAt, now);
  const at = { p_n: round.n, p_location: round.locationId };
  /** The screen with both players covers the first street of a ranked match. */
  const introduced = duel.ranked && round.n === 1;
  const [openedAt] = useState(() => performance.now());

  const started = countdown === 0;
  const guessed = sent || round.guessed;
  const submit = async () => {
    if (!guess || guessed) return;
    setSent(true);
    await act('duel_guess', { p_n: round.n, p_latitude: guess.lat, p_longitude: guess.lng });
    // From here round.guessed tells whether it arrived, so a lost guess can be sent again.
    setSent(false);
  };
  const name = async (country: Country | null) => {
    if (guessed) return;
    setSent(true);
    await act('duel_name', { p_n: round.n, p_country: country?.code ?? null });
    setSent(false);
  };
  useEffect(() => {
    // A mark or name that was never locked in still counts when time is up.
    if (started && left === 0) void (quiz ? typed && name(typed) : submit());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, started]);

  useEffect(() => {
    if (countdown === 0) play('start');
    else if (countdown !== null) play('tick');
  }, [countdown]);
  useEffect(() => {
    if (started && !guessed && left !== null && left > 0 && left <= 10) play('tick');
  }, [started, guessed, left]);
  useEffect(() => {
    if (round.opponentGuessed) play('rival');
  }, [round.opponentGuessed]);

  const opponent = nameOf(duel.opponent);
  const onReady = () => {
    setLoaded(true);
    const wait = introduced ? Math.max(0, INTRO_MS - (performance.now() - openedAt)) : 0;
    setTimeout(() => void act('duel_loaded', at), wait);
  };
  const onUnavailable = () => void act('duel_replace', at);
  return (
    <>
      <div inert={!started}>
        {quiz ? (
          <div className="duel-quiz">
            <div className="quiz">
              <QuizShape quiz={quiz.id} country={countries.get(round.locationId)!} shown={false} onReady={onReady} onUnavailable={onUnavailable} />
              <div className="quiz-side">
                <h2>{quiz.title}</h2>
                <NameForm countries={countries} pool={pool} disabled={!started || guessed} onAnswer={(c) => void name(c)} onTyping={setTyped} />
              </div>
            </div>
          </div>
        ) : video ? (
          // The shared seed starts the video at the same moment for both.
          <VideoViewer placeId={round.locationId} seed={`${duel.id}-${round.n}`} silent={!started} onReady={onReady} onUnavailable={onUnavailable} />
        ) : satellite ? (
          <SatelliteViewer placeId={round.locationId} onReady={onReady} onUnavailable={onUnavailable} />
        ) : (
          <StreetViewer
            signedIn
            duelId={duel.id}
            panoramaId={round.locationId}
            heading={round.heading}
            canMove={canMove}
            canPan={canPan && started}
            onReady={onReady}
            onUnavailable={onUnavailable}
          />
        )}
      </div>
      {!started && !introduced && (
        <div className="duel-cover" role="status">
          <h2>{thingOf(duel.mode)} {round.n}</h2>
          {countdown !== null
            ? <p className="score" key={countdown}>{countdown}</p>
            : <p>{loaded ? `Waiting for ${opponent} to load the ${thingOf(duel.mode).toLowerCase()}` : `Loading the ${thingOf(duel.mode).toLowerCase()}`}</p>}
        </div>
      )}
      {started && left !== null && (
        <div className={`timer ${left <= (duel.ranked ? 15 : 10) ? 'urgent' : ''}`} role="timer">
          {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
        </div>
      )}
      {!quiz && started && !guessed && <GuessMap countries={countries} guess={guess} onChange={setGuess} onSubmit={() => void submit()} />}
      {started && (guessed || round.opponentGuessed) && (
        <p className={`notice duel-status ${quiz ? 'duel-quiz-round' : ''}`} role="status">
          {guessed ? `Locked in. Waiting for ${opponent}.` : `${opponent} has locked in.${duel.ranked ? ' Finish your guess.' : ''}`}
        </p>
      )}
    </>
  );
}

interface StreetResultProps {
  duel: Duel;
  round: DuelRound;
  countries: Map<string, Country>;
  units: Settings['units'];
  now: () => number;
  onContinue: () => void;
}

function StreetResult({ duel, round, countries, units, now, onContinue }: StreetResultProps) {
  const mine = useMemo(() => [asRound(round, 'mine')], [round.n]); // eslint-disable-line react-hooks/exhaustive-deps
  const theirs = useMemo(() => [asRound(round, 'theirs')], [round.n]); // eslint-disable-line react-hooks/exhaustive-deps
  const wait = useSecondsTo(duel.status === 'playing' ? round.nextAt : null, now);
  const [a, b] = [mine[0].score ?? 0, theirs[0].score ?? 0];
  const last = duel.status === 'finished';

  useEffect(() => play(a > b ? 'great' : a < b ? 'miss' : 'good'), [a, b]);

  const quiz = quizOf(duel.mode);
  const thing = thingOf(duel.mode);

  return (
    <div className="results">
      {quiz
        ? <div className="map duel-shapes beside"><QuizShape quiz={quiz.id} country={countries.get(round.location!.country)!} shown /></div>
        : <ResultMap rounds={mine} rivals={theirs} besidePanel />}
      {a > b && <Confetti />}
      <section className="reveal" aria-live="polite">
        <div className="reveal-score">
          <h2>{a > b ? `Your ${thing.toLowerCase()}.` : a < b ? `Their ${thing.toLowerCase()}.` : 'Even.'}</h2>
          <p>{placeName(round.location!, countries)}</p>
          {round.location!.videoBy && <p>Video by <VideoCredit place={round.location!} /></p>}
        </div>
        <div className="reveal-body">
          <dl className="duel-guesses">
            {[{ player: duel.me, r: mine[0], named: round.mine?.named, key: 'key-guess' }, { player: duel.opponent, r: theirs[0], named: round.theirs?.named, key: 'key-rival' }].map(({ player, r, named, key }) => (
              <div key={key}>
                <dt><i className={`key ${key}`} />{nameOf(player)}</dt>
                <dd>{points(r.score ?? 0)}</dd>
                <dd className="duel-detail">
                  {quiz ? (named ? `${countries.get(named)?.name ?? named} after ${(r.ms / 1000).toFixed(1)} seconds` : 'No answer')
                    : r.distanceKm === null ? 'No guess'
                    : `${formatDistance(r.distanceKm, units)}, ${(r.guess?.country && countries.get(r.guess.country)?.name) ?? 'out at sea'}`}
                </dd>
              </div>
            ))}
          </dl>
          <div>
            {!last && round.continued
              ? <p role="status">Waiting for {nameOf(duel.opponent)}. Next {thing.toLowerCase()} in {wait} seconds at most.</p>
              : <button className="btn primary duel-next" autoFocus onClick={onContinue}>{last ? 'See the result' : `Next ${thing.toLowerCase()} (${wait})`}</button>}
          </div>
        </div>
      </section>
    </div>
  );
}

function headline({ ended, result, bestOf, seriesOver }: Duel): string {
  if (ended === 'abandoned' || !result) return 'The duel stopped.';
  const what = bestOf === 3 && !seriesOver ? ' this match' : bestOf === 3 && ended === 'played' ? ' the last match' : '';
  return result === 'draw' ? 'A draw.' : `You ${result}${what}.`;
}

function DuelResult({ duel, countries, units }: { duel: Duel; countries: Map<string, Country>; units: Settings['units'] }) {
  const { me, opponent, next, seriesOver } = duel;
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const over = duel.rounds.filter((r) => r.location);
  const mine = useMemo(() => over.map((r) => asRound(r, 'mine')), [over.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const theirs = useMemo(() => over.map((r) => asRound(r, 'theirs')), [over.length]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => play(duel.result === 'won' ? 'win' : duel.result === 'lost' ? 'miss' : 'finish'), [duel.result]);

  const again = async () => {
    setBusy(true);
    setProblem('');
    try {
      location.hash = `#/duel/${await rpc<string>('duel_again', { p_duel: duel.id })}`;
    } catch (e) {
      setProblem((e as Error).message);
      setBusy(false);
    }
  };
  const before = duel.ranked ? leagueOf(me.rating!) : null;
  const after = duel.ranked ? leagueOf(me.rating! + (me.ratingChange ?? 0)) : null;
  const quiz = quizOf(duel.mode);
  /** For the points of one side: how far off, or what they named. */
  const detail = (round: DuelRound, side: 'mine' | 'theirs') => {
    const result = round[side];
    if (quiz) return (result?.named && countries.get(result.named)?.name) || 'No answer';
    return result?.km == null ? 'No guess' : formatDistance(result.km, units);
  };
  const label = seriesOver ? (next && !next.joined ? 'Accept the rematch' : 'Rematch') : 'Next match';

  return (
    <div className="final">
      {quiz ? (
        <div className="map duel-shapes">
          {over.map((r) => <QuizShape key={r.n} quiz={quiz.id} country={countries.get(r.location!.country)!} shown />)}
        </div>
      ) : over.length > 0 ? <ResultMap rounds={mine} rivals={theirs} /> : <div className="map" />}
      {duel.result === 'won' && <Confetti />}
      <section className="final-panel">
        <h1>{headline(duel)}</h1>
        {duel.ended === 'forfeit' && <p className="lede">{duel.result === 'won' ? `${nameOf(opponent)} left the duel.` : 'You left the duel.'}</p>}
        {duel.ended === 'abandoned' && <p className="lede">You were both away for too long, so nobody won.</p>}
        {after && before && (
          <p className="ranked-change">
            <LeagueShield league={after} />
            <span>
              <b>{signed(me.ratingChange ?? 0)} rank points</b>
              {after === before ? `${after.name}, ${points(me.rating! + (me.ratingChange ?? 0))} points`
                : after.from > before.from ? `Promoted to ${after.name}` : `Down to ${after.name}`}
            </span>
          </p>
        )}
        <div className="score-card duel-card">
          {[me, opponent].map((p, i) => (
            <div key={i}>
              <p className="duel-name"><Avatar player={p} />{p ? <a href={`#/u/${p.username}`}>{p.username}</a> : nameOf(p)}</p>
              <p className="score"><CountUp to={(i ? theirs : mine).reduce((sum, r) => sum + (r.score ?? 0), 0)} ms={1100} /></p>
              <p>{p && `Level ${levelOf(p.xp).level}`}{duel.bestOf === 3 && p && `, ${p.wins} ${p.wins === 1 ? 'match' : 'matches'} won`}</p>
            </div>
          ))}
        </div>
        <ol className="breakdown">
          {over.map((r, i) => (
            <li key={r.n}>
              <span>{placeName(r.location!, countries)}</span>
              <span className={(mine[i].score ?? 0) > (theirs[i].score ?? 0) ? 'duel-better' : 'dim'} title={detail(r, 'mine')}>{points(mine[i].score ?? 0)}</span>
              <span className={(theirs[i].score ?? 0) > (mine[i].score ?? 0) ? 'duel-better' : 'dim'} title={detail(r, 'theirs')}>{points(theirs[i].score ?? 0)}</span>
            </li>
          ))}
        </ol>
        {next && !next.joined && <p role="status" className="form-note">{nameOf(opponent)} {seriesOver ? 'wants a rematch.' : 'is ready for the next match.'}</p>}
        {problem && <p className="form-error" role="alert">{problem}</p>}
        <div className="row">
          {duel.ranked ? <a className="btn primary" href="#/ranked/find">Find a new match</a>
            : opponent && <button className="btn primary" disabled={busy} onClick={() => void again()}>{label}</button>}
          <a className="btn" href={duel.ranked ? '#/ranked' : '#/duel'}>Leave</a>
        </div>
      </section>
    </div>
  );
}
