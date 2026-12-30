import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useBackGuard } from '../lib/backGuard';
import { focusAtTop } from '../lib/focus';
import { awardDuel, type Award } from '../lib/pixelDuel';
import { asRound, bestRival, duelModeName, quizOf, thingOf, useDuel, type Duel, type DuelPlayer, type DuelRound, type Result, timeName } from '../lib/duel';
import { useFriendList } from '../lib/friends';
import { formatDistance } from '../lib/format';
import { modeInfo, ROUNDS_PER_GAME } from '../lib/gameEngine';
import { LANGUAGE, listed, lower, ordinal, rich, t } from '../lib/language';
import { leagueOf, signed } from '../lib/league';
import { COLORS, RIVALS } from '../lib/leaflet';
import { play } from '../lib/sound';
import { rpc } from '../lib/supabase';
import { levelOf } from '../lib/xp';
import type { Country, Guess, ModeId, Settings } from '../types/game';
import { Arena, Lineup } from './Arena';
import { DuelQuestion, QuizAnswer, QuizAnswers, describe, placeOf } from './DuelQuiz';
import { DuelChat } from './DuelChat';
import { Confetti, CountUp } from './Flair';
import { GuessMap } from './GuessMap';
import { LeagueShield } from './LeagueShield';
import { CharacterArt } from './CharacterArt';
import { readCharacter } from '../lib/character';
import { Page } from './Page';
import { StreetViewer } from './StreetViewer';
import { SatelliteViewer } from './SatelliteViewer';
import { ResultMap } from './ResultMap';
import { SoundButton } from './SoundButton';
import '../friends.css';
import { Versus } from './Versus';
import { VideoCredit, VideoViewer } from './VideoViewer';

/** Loaded apart: other duels do not need the pixel world. */
const PixelDuelStreet = lazy(() => import('./PixelDuel').then((m) => ({ default: m.PixelDuelStreet })));
const PixelDuelMap = lazy(() => import('./PixelDuel').then((m) => ({ default: m.PixelDuelMap })));
const PixelDuelBonus = lazy(() => import('./PixelDuel').then((m) => ({ default: m.PixelDuelBonus })));
const PixelDuelGarments = lazy(() => import('./PixelDuel').then((m) => ({ default: m.PixelDuelGarments })));

interface Props {
  id: string;
  countries: Map<string, Country>;
  units: Settings['units'];
  /** The match is over, so history, badges and XP may have changed. */
  onFinished: () => void;
  /** A city went to the collection of Pixel Cities, which may have earned a badge. */
  onPixel: () => void;
}

type Connection = ReturnType<typeof useDuel>;
const exit = () => { location.hash = '#/duel'; };
const points = (n: number) => n.toLocaleString(LANGUAGE);
const nameOf = (p: DuelPlayer | null) => p?.username ?? t('Deleted player');
/** Somebody whose account is gone left too. */
const stays = (p: DuelPlayer | null) => Boolean(p && !p.left);
/** The one opponent by name, or null in a group. */
const soleRival = (duel: Duel) => (duel.others.length > 1 ? null : nameOf(duel.others[0] ?? null));
/** 1 for the most points. Equal scores share a place. */
const placeAmong = (score: number, others: number[]) => 1 + others.filter((o) => o > score).length;
/** Your place in the match. Those who left do not count. */
const placeIn = (duel: Duel) => placeAmong(duel.me.total, duel.others.filter(stays).map((p) => p!.total));

/** One match, from the waiting room to the final score. Mounted fresh for every match. */
export function DuelScreen({ id, countries, units, onFinished, onPixel }: Props) {
  const connection = useDuel(id);
  const { duel, missing, offline, act } = connection;
  const [seen, setSeen] = useState(0);
  const played = useRef(false);
  const [draft, setDraft] = useState('');

  const status = duel?.status;
  useBackGuard(status === 'playing', exit, t('The match goes on without you.'));
  useEffect(() => {
    if (status === 'playing') played.current = true;
    // Pixel Cities changes nothing on the server, and its progress may still be on its way there.
    if (status === 'finished' && played.current && duel?.mode !== 'pixel') onFinished();
    // Once per match. onFinished is new on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const [awards, setAwards] = useState<Record<number, Award>>({});
  const resolved = duel?.rounds.filter((r) => r.location).length;
  useEffect(() => {
    if (!duel || duel.mode !== 'pixel') return;
    const given = awardDuel(duel);
    setAwards(given.awards);
    if (given.fresh) onPixel();
    // Only when a round or the match is over.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, resolved]);

  if (missing) {
    return <Page title={t('No such duel')}><p>{t('This room is closed, or it belongs to other players.')}</p><p><a href="#/duel">{t('Set up a duel')}</a></p></Page>;
  }
  if (!duel) return <div className="loader" role="status"><i /><span>{offline ? t('Trying to connect') : t('Loading')}</span></div>;
  if (duel.status === 'waiting') return <WaitingRoom duel={duel} />;

  const chat = <DuelChat duel={duel} draft={draft} onDraft={setDraft} onSay={connection.say} />;
  const round = duel.rounds.at(-1);
  const away = duel.others.filter((p) => p?.away).map(nameOf);
  // The last result stays up after the match ends, until the player moves on.
  const showResult = round?.location && (duel.status === 'playing' || (duel.ended === 'played' && played.current && seen < round.n));
  if (duel.status === 'finished' && !showResult) return <DuelResult duel={duel} countries={countries} units={units} awards={awards} chat={chat} />;

  return (
    <div className="game">
      <DuelHeader duel={duel} />
      {showResult ? (
        <StreetResult
          key={round.n}
          duel={duel}
          round={round}
          award={awards[round.n]}
          countries={countries}
          units={units}
          now={connection.now}
          chat={chat}
          onContinue={() => {
            setSeen(round.n);
            if (duel.status === 'playing') void act('duel_continue', { p_n: round.n });
          }}
        />
      ) : round
        ? <DuelStreet key={`${round.n}-${round.locationId}`} duel={duel} round={round} connection={connection} countries={countries} units={units} />
        : !duel.ranked && <div className="loader" role="status"><i /><span>{t('Loading')}</span></div>}
      {duel.ranked && duel.rounds.length <= 1 && !showResult && <MatchIntro duel={duel} startsAt={round?.startsAt ?? null} now={connection.now} />}
      {(offline || away.length > 0) && (
        <p className="notice duel-notice" role="status">
          {offline ? t('Connection lost. Trying again.') : t('{away} lost connection. They have 90 seconds to return.', { away: listed(away) })}
        </p>
      )}
    </div>
  );
}

function MatchIntro({ duel, startsAt, now }: { duel: Duel; startsAt: number | null; now: () => number }) {
  return <Versus duel={duel} countdown={useSecondsTo(startsAt, now)} />;
}

/** The rim matches the marks on the map. */
function Avatar({ player, rim }: { player: DuelPlayer | null; rim?: string }) {
  return <i className="dot" style={{ background: player?.avatarColor, borderColor: rim }} aria-hidden="true" />;
}

function WaitingRoom({ duel }: { duel: Duel }) {
  const [copied, setCopied] = useState(false);
  const [starting, setStarting] = useState(false);
  const [problem, setProblem] = useState('');
  const { hosting, others } = duel;
  const host = nameOf(others[0] ?? null);
  const here = useRef(others.length);
  useEffect(() => {
    if (others.length > here.current) play('rival');
    here.current = others.length;
  }, [others.length]);
  const link = `${location.origin}${import.meta.env.BASE_URL}#/join/${duel.code}`;
  const close = () => void rpc('leave_duel', { p_duel: duel.id }).catch(() => {}).then(exit);
  // The next poll shows the match.
  const start = () => {
    setStarting(true);
    setProblem('');
    rpc('start_duel', { p_duel: duel.id }).catch((e: Error) => {
      setProblem(e.message);
      setStarting(false);
    });
  };
  const copy = () => navigator.clipboard.writeText(link).then(() => setCopied(true), () => {});

  return (
    <Arena title={!duel.code ? duel.size > 2 ? t('Waiting for the others') : t('Waiting for your opponent') : hosting ? t('Your room is open') : t('The room of {host}', { host })}>
      <div className="arena-body duel-room">
        <Lineup duel={duel} />
        <p role="status">
          {!hosting ? t('The duel starts when {host} starts it, or when all {duel} places are taken. Keep this page open.', { host, duel: duel.size })
            : duel.size === 2 ? t('The match starts as soon as your opponent joins. Keep this page open.')
            : others.length ? t('{others} of {duel} players are here. Start now, or wait for more.', { others: others.length + 1, duel: duel.size })
            : duel.code ? t('Up to {duel} friends can join. Keep this page open.', { duel: duel.size - 1 })
            : t('The match starts when everybody has accepted. Keep this page open.')}
        </p>
        {problem && <p className="form-error" role="alert">{problem}</p>}
        {hosting && others.length > 0 && (
          <button className="btn primary arena-find" disabled={starting} onClick={start}>{t('Start with {others} players', { others: others.length + 1 })}</button>
        )}
        {duel.code && (
          <>
            <p className="room-code" aria-label={t('Room code {value}', { value: [...duel.code].join(' ') })}>{duel.code}</p>
            <div className="duel-link">
              <input readOnly aria-label={t('Invitation link')} value={link} onFocus={(e) => e.target.select()} />
              <button className={others.length && hosting ? 'btn' : 'btn primary'} onClick={copy}>{copied ? t('Link copied') : t('Copy link')}</button>
            </div>
          </>
        )}
        <p className="dim">
          {duel.bestOf === 3
            ? t('{mode}, {seconds} per round, match {match} in a best of three.', { mode: duelModeName(duel.mode), seconds: timeName(duel.seconds!), match: duel.match })
            : t('{mode}, {seconds} per round, one match.', { mode: duelModeName(duel.mode), seconds: timeName(duel.seconds!) })}
        </p>
        {duel.code && hosting && <InviteFriends duel={duel.id} joined={others.map(nameOf)} />}
        <button className="btn quiet" onClick={close}>{hosting ? t('Close the room') : t('Leave the room')}</button>
      </div>
    </Arena>
  );
}

const ANSWER_MS = 8000;

/** Friends to ask into the room, with their answers. */
function InviteFriends({ duel, joined }: { duel: string; joined: string[] }) {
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
      <h2>{t('Invite friends')}</h2>
      <p>{t('Friends who have StreetSeek open see your invitation. Send the others the link.')}</p>
      {problem && <p className="form-error" role="alert">{problem}</p>}
      <ul className="friend-picks">
        {list.toSorted((a, b) => Number(Boolean(b.invited)) - Number(Boolean(a.invited))).map((f) => (
          <li key={f.username}>
            <span className="friend-face"><CharacterArt character={readCharacter(f.character)} head /></span>
            <b>{f.username}</b>
            {joined.includes(f.username) ? <span role="status">{t('Here')}</span> : f.invited
              ? <span role="status">{f.invited === 'waiting' ? t('Invited') : t('Not now')}</span>
              : <button className="btn" onClick={() => invite(f.username)} aria-label={t('Invite {username}', { username: f.username })}>{t('Invite')}</button>}
          </li>
        ))}
      </ul>
    </section>
  );
}

function DuelHeader({ duel }: { duel: Duel }) {
  const [leaving, setLeaving] = useState(false);
  const group = duel.others.length > 1;
  const leave = () => void rpc('leave_duel', { p_duel: duel.id }).then(duel.ranked ? () => { location.hash = '#/ranked'; } : exit, () => setLeaving(false));
  return (
    <header className={`game-header duel-header${group ? ' duel-group' : ''}`}>
      {leaving ? (
        <>
          <button className="btn light" onClick={leave}>{t('Leave and lose')}</button>
          <button className="btn" autoFocus onClick={() => setLeaving(false)}>{t('Stay')}</button>
        </>
      ) : <button className="btn" onClick={() => setLeaving(true)}>{t('Leave')}</button>}
      <dl>
        <div className="duel-street"><dt>{thingOf(duel.mode)}</dt><dd>{t('{value} of {roundsPerGame}', { value: Math.max(1, duel.rounds.length), roundsPerGame: ROUNDS_PER_GAME })}</dd></div>
        {group && <div className="duel-place"><dt>{t('Place')}</dt><dd>{t('{duel} of {value}', { duel: placeIn(duel), value: 1 + duel.others.filter(stays).length })}</dd></div>}
        {[duel.me, ...duel.others].map((p, i) => (
          <div key={i} className={`duel-side${i && !stays(p) ? ' left' : ''}`} title={i ? stays(p) ? nameOf(p) : t('{name}, left', { name: nameOf(p) }) : undefined}><dt><Avatar player={p} rim={i ? RIVALS[i - 1] : COLORS.guess} />{i === 0 && <b className="duel-you">{t('You')}</b>}<span>{nameOf(p)}</span></dt><dd>{points(p?.total ?? 0)}</dd></div>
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
  units: Settings['units'];
}

function DuelStreet({ duel, round, connection, countries, units }: StreetProps) {
  const { act, now } = connection;
  const quiz = quizOf(duel.mode);
  const { canMove, canPan, video, satellite } = modeInfo(duel.mode as ModeId);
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
  const answer = async (call: string, args: Record<string, unknown>) => {
    if (guessed) return;
    setSent(true);
    await act(call, { p_n: round.n, ...args });
    // From here round.guessed tells whether it arrived, so a lost guess can be sent again.
    setSent(false);
  };
  const submit = () => { if (guess) void answer('duel_guess', { p_latitude: guess.lat, p_longitude: guess.lng }); };
  useEffect(() => {
    // A mark that was never locked in still counts when time is up.
    if (started && left === 0) submit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, started]);

  useEffect(() => {
    if (countdown === 0) play('start');
    else if (countdown !== null) play('tick');
  }, [countdown]);
  useEffect(() => {
    if (started && !guessed && left !== null && left > 0 && left <= 10) play('tick');
  }, [started, guessed, left]);
  const playing = round.rivals.map((r, i) => ({ ...r, player: duel.others[i] })).filter((r) => stays(r.player));
  const lockedIn = playing.filter((r) => r.guessed).length;
  useEffect(() => {
    if (lockedIn) play('rival');
  }, [lockedIn]);

  const opponent = soleRival(duel);
  const thinking = playing.filter((r) => !r.guessed).map((r) => nameOf(r.player));
  const waitingFor = opponent ?? (thinking.length > 2 ? t('{n} players', { n: thinking.length }) : listed(thinking) || t('the others'));
  const onReady = () => {
    setLoaded(true);
    const wait = introduced ? Math.max(0, INTRO_MS - (performance.now() - openedAt)) : 0;
    setTimeout(() => void act('duel_loaded', at), wait);
  };
  const onUnavailable = () => void act('duel_replace', at);
  return (
    <>
      <div inert={!started}>
        {quiz?.id === 'pixel' ? (
          <Suspense><PixelDuelStreet
            duelId={duel.id} n={round.n} cityId={round.locationId} countries={countries} paused={!started} open={started && !guessed} left={left}
            onAnswer={(args) => void answer('duel_guess', args)} onReady={onReady} onUnavailable={onUnavailable} onQuit={exit}
          /></Suspense>
        ) : quiz ? (
          <DuelQuestion
            quiz={quiz} round={round} countries={countries} units={units} seconds={duel.seconds!}
            left={started ? left : null} open={started && !guessed}
            onAnswer={(call, args) => void answer(call, args)} onReady={onReady} onUnavailable={onUnavailable}
          />
        ) : video ? (
          // The shared seed starts the video at the same moment for everybody.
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
          {quiz && round.n === 1 && <p className="duel-rules">{quiz.rules}</p>}
          {countdown !== null
            ? <p className="score" key={countdown}>{countdown}</p>
            : <p>{loaded ? t('Waiting for {opponent} to load the {mode}', { opponent: opponent ?? t('the others'), mode: lower(thingOf(duel.mode)) }) : t('Loading the {mode}', { mode: lower(thingOf(duel.mode)) })}</p>}
        </div>
      )}
      {started && left !== null && (
        <div className={`timer ${left <= (duel.ranked ? 15 : 10) ? 'urgent' : ''}`} role="timer">
          {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
        </div>
      )}
      {!quiz && started && !guessed && <GuessMap countries={countries} guess={guess} onChange={setGuess} onSubmit={submit} />}
      {started && (guessed || lockedIn > 0) && (
        <p className={`notice duel-status ${quiz && quiz.id !== 'pixel' ? 'duel-quiz-round' : ''}`} role="status">
          {guessed ? t('Locked in. Waiting for {waitingFor}.', { waitingFor })
            : opponent ? duel.ranked ? t('{opponent} has locked in. Finish your guess.', { opponent }) : t('{opponent} has locked in.', { opponent })
            : t('{lockedIn} of {playing} others {lockedIn|has|have} locked in.', { lockedIn, playing: playing.length })}
        </p>
      )}
    </>
  );
}

interface StreetResultProps {
  duel: Duel;
  round: DuelRound;
  /** What a city in Pixel Cities gave. */
  award?: Award;
  countries: Map<string, Country>;
  units: Settings['units'];
  now: () => number;
  chat: ReactNode;
  onContinue: () => void;
}

function StreetResult({ duel, round, award, countries, units, now, chat, onContinue }: StreetResultProps) {
  const mine = useMemo(() => [asRound(round, round.mine)], [round.n]); // eslint-disable-line react-hooks/exhaustive-deps
  const theirs = useMemo(() => round.rivals.map((r) => [asRound(round, r.result)]), [round.n]); // eslint-disable-line react-hooks/exhaustive-deps
  const thisRound = useMemo(() => [round], [round.n]); // eslint-disable-line react-hooks/exhaustive-deps
  const wait = useSecondsTo(duel.status === 'playing' ? round.nextAt : null, now);
  const [a, b] = [mine[0].score ?? 0, bestRival(round)];
  const last = duel.status === 'finished';

  useEffect(() => play(a > b ? 'great' : a < b ? 'miss' : 'good'), [a, b]);

  const quiz = quizOf(duel.mode);
  const thing = thingOf(duel.mode);
  const group = duel.others.length > 1;
  // In a group the best comes first. Those who left are not shown.
  const sides = [
    { player: duel.me as DuelPlayer | null, r: mine[0], result: round.mine, color: COLORS.guess },
    ...duel.others.map((player, i) => ({ player, r: theirs[i][0], result: round.rivals[i].result, color: RIVALS[i] })),
  ].filter((s, i) => !group || i === 0 || stays(s.player));
  if (group) sides.sort((x, y) => (y.r.score ?? 0) - (x.r.score ?? 0));
  const place = placeAmong(a, sides.map((s) => s.r.score ?? 0));
  const slow = duel.others.filter((p, i) => stays(p) && !round.rivals[i].continued).map(nameOf);

  return (
    <div className="results">
      {quiz?.id === 'pixel' ? <Suspense fallback={<div className="map" />}><PixelDuelMap rounds={thisRound} countries={countries} besidePanel /></Suspense>
        : quiz && quiz.id !== 'capitals'
        ? <div className="map duel-shapes beside"><QuizAnswer quiz={quiz} round={round} countries={countries} units={units} opponent={soleRival(duel)} /></div>
        : <ResultMap rounds={mine} rivals={theirs} besidePanel />}
      {a > b && <Confetti />}
      <section className="reveal" aria-live="polite">
        <div className="reveal-score">
          <h2>{a > b ? t('Your {thing}.', { thing: lower(thing) }) : group ? (place === 1 ? t('Shared first.') : t('You came {place}.', { place: ordinal(place) })) : a < b ? t('Their {thing}.', { thing: lower(thing) }) : t('Even.')}</h2>
          <p>{placeOf(round, quiz, countries)}</p>
          {award && <Suspense><PixelDuelBonus awards={[award]} /></Suspense>}
          {round.location!.videoBy && <p>{rich('Video by <0/>', {}, <VideoCredit place={round.location!} />)}</p>}
        </div>
        <div className="reveal-body">
          <dl className={`duel-guesses${group ? ' many' : ''}`}>
            {sides.map(({ player, r, result, color }) => (
              <div key={color}>
                <dt><i className="key" style={{ border: `4px solid ${color}` }} />{nameOf(player)}</dt>
                <dd>{points(r.score ?? 0)}</dd>
                <dd className="duel-detail">
                  {quiz && quiz.id !== 'capitals' ? describe(quiz, round, result, countries, units)
                    : r.distanceKm === null ? t('No guess')
                    : `${formatDistance(r.distanceKm, units)}, ${(r.guess?.country && countries.get(r.guess.country)?.name) ?? t('out at sea')}`}
                </dd>
              </div>
            ))}
          </dl>
          <div>
            {!last && round.continued
              ? <p role="status">{t('Waiting for {word}. Next {thing} in {wait} seconds at most.', { word: !group ? soleRival(duel) : slow.length > 2 ? t('{n} players', { n: slow.length }) : listed(slow) || t('the others'), thing: lower(thing), wait })}</p>
              : <button className="btn primary duel-next" ref={focusAtTop} onClick={onContinue}>{last ? t('See the result') : t('Next {thing} ({wait})', { thing: lower(thing), wait })}</button>}
          </div>
          {chat}
          {award && award.garments.length > 0 && <Suspense><PixelDuelGarments names={award.garments} /></Suspense>}
        </div>
      </section>
    </div>
  );
}

function headline(duel: Duel): string {
  const { ended, result, bestOf, seriesOver } = duel;
  if (ended === 'abandoned' || !result) return t('The duel stopped.');
  if (duel.others.length > 1 && ended === 'played' && result !== 'won') {
    return result === 'draw' ? t('You share first place.') : t('You came {duel}.', { duel: ordinal(placeIn(duel)) });
  }
  if (result === 'draw') return t('A draw.');
  const won = result === 'won';
  if (bestOf === 3 && !seriesOver) return won ? t('You won this match.') : t('You lost this match.');
  if (bestOf === 3 && ended === 'played') return won ? t('You won the last match.') : t('You lost the last match.');
  return won ? t('You won.') : t('You lost.');
}

function DuelResult({ duel, countries, units, awards, chat }: { duel: Duel; countries: Map<string, Country>; units: Settings['units']; awards: Record<number, Award>; chat: ReactNode }) {
  const { me, others, next, seriesOver } = duel;
  const opponent = soleRival(duel);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const over = useMemo(() => duel.rounds.filter((r) => r.location), [duel.rounds.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const mine = useMemo(() => over.map((r) => asRound(r, r.mine)), [over.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const theirs = useMemo(() => others.map((_, i) => over.map((r) => asRound(r, r.rivals[i].result))), [over.length]); // eslint-disable-line react-hooks/exhaustive-deps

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
  const detail = (round: DuelRound, result: Result | null) => {
    if (quiz && quiz.id !== 'capitals') return describe(quiz, round, result, countries, units);
    return result?.km == null ? t('No guess') : formatDistance(result.km, units);
  };
  const totalOf = (rounds: typeof mine) => rounds.reduce((sum, r) => sum + (r.score ?? 0), 0);
  /** Everybody in the order of the result. Those who left come last. */
  const ranking = [{ player: me as DuelPlayer | null, total: totalOf(mine), color: COLORS.guess, here: !me.left },
    ...others.map((player, i) => ({ player, total: totalOf(theirs[i]), color: RIVALS[i], here: stays(player) }))]
    .sort((x, y) => Number(y.here) - Number(x.here) || y.total - x.total);
  const missed = Boolean(next?.started && !next.joined);
  const label = seriesOver ? (next && !next.joined ? t('Accept the rematch') : t('Rematch')) : t('Next match');

  return (
    <div className="final">
      {quiz?.id === 'pixel' ? <Suspense fallback={<div className="map" />}><PixelDuelMap rounds={over} countries={countries} /></Suspense>
        : quiz && quiz.id !== 'capitals' ? <QuizAnswers quiz={quiz} rounds={over} countries={countries} opponent={opponent} />
        : over.length > 0 ? <ResultMap rounds={mine} rivals={theirs} /> : <div className="map" />}
      {duel.result === 'won' && <Confetti />}
      <section className="final-panel">
        <h1>{headline(duel)}</h1>
        {duel.ended === 'forfeit' && <p className="lede">{duel.result === 'won' ? t('{opponent} left the duel.', { opponent: opponent ?? t('Everybody else') }) : t('You left the duel.')}</p>}
        {duel.ended === 'abandoned' && <p className="lede">{opponent ? t('You were both away for too long, so nobody won.') : t('Everybody was away for too long, so nobody won.')}</p>}
        {after && before && (
          <p className="ranked-change">
            <LeagueShield league={after} />
            <span>
              <b>{t('{ratingChange} rank points', { ratingChange: signed(me.ratingChange ?? 0) })}</b>
              {after === before ? t('{league}, {points} {points|point|points}', { league: t(after.name), points: me.rating! + (me.ratingChange ?? 0) })
                : after.from > before.from ? t('Promoted to {after}', { after: t(after.name) }) : t('Down to {after}', { after: t(after.name) })}
            </span>
          </p>
        )}
        {!opponent && (
          <ol className="score-card duel-ranking">
            {ranking.map(({ player: p, total, color, here }) => (
              <li key={color} className={p === me ? 'own' : undefined}>
                <b>{here ? placeAmong(total, ranking.filter((x) => x.here).map((x) => x.total)) : ''}</b>
                <span className="duel-name"><Avatar player={p} rim={color} />{p ? <a href={`#/u/${p.username}`}>{p.username}</a> : nameOf(p)}</span>
                <span className="dim">{!here ? t('Left') : duel.bestOf === 3 && p ? t('{wins} won', { wins: p.wins }) : ''}</span>
                <b className="duel-points">{points(total)}</b>
              </li>
            ))}
          </ol>
        )}
        {opponent && <div className="score-card duel-card">
          {[me, others[0] ?? null].map((p, i) => (
            <div key={i}>
              <p className="duel-name"><Avatar player={p} rim={i ? RIVALS[0] : COLORS.guess} />{p ? <a href={`#/u/${p.username}`}>{p.username}</a> : nameOf(p)}</p>
              <p className="score"><CountUp to={totalOf(i ? theirs[0] : mine)} ms={1100} /></p>
              <p>{p && t('Level {level}', { level: levelOf(p.xp).level })}{duel.bestOf === 3 && p && t(', {wins} {wins|match|matches} won', { wins: p.wins })}</p>
            </div>
          ))}
        </div>}
        {Object.keys(awards).length > 0 && <Suspense><PixelDuelBonus awards={Object.values(awards)} /></Suspense>}
        <ol className="breakdown">
          {over.map((r, i) => {
            const [own, top] = [mine[i].score ?? 0, bestRival(r)];
            const best = r.rivals.findIndex((x) => (x.result?.score ?? 0) === top);
            return <li key={r.n}>
              <span>{placeOf(r, quiz, countries)}</span>
              <span className={own > top ? 'duel-better' : 'dim'} title={detail(r, r.mine)}>{!opponent && <Avatar player={me} rim={COLORS.guess} />}{points(own)}</span>
              <span className={top > own ? 'duel-better' : 'dim'} title={`${opponent ? '' : `${nameOf(others[best])}: `}${detail(r, r.rivals[best]?.result ?? null)}`}>
                {!opponent && <Avatar player={others[best]} rim={RIVALS[best]} />}{points(top)}
              </span>
            </li>;
          })}
        </ol>
        {chat}
        {missed && <p role="status" className="form-note">{t('The next match has started without you.')}</p>}
        {next && !next.joined && !missed && <p role="status" className="form-note">{seriesOver ? t('{name} wants a rematch.', { name: next.by ?? t('Somebody') }) : t('{name} is ready for the next match.', { name: next.by ?? t('Somebody') })}</p>}
        {problem && <p className="form-error" role="alert">{problem}</p>}
        <div className="row">
          {duel.ranked ? <a className="btn primary" href="#/ranked/find">{t('Find a new match')}</a>
            : duel.canGoOn && !missed && <button className="btn primary" disabled={busy} onClick={() => void again()}>{label}</button>}
          <a className="btn" href={duel.ranked ? '#/ranked' : '#/duel'}>{t('Leave')}</a>
        </div>
        <p className="duel-safety">
          {others.map((p) => p && <a key={p.username} href={`#/u/${p.username}/safety`}>{t('Report or block {username}', { username: p.username })}</a>)}
        </p>
      </section>
    </div>
  );
}
