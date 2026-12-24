import { useEffect, useState } from 'react';
import type { Account } from '../lib/account';
import { MAX_SCORE } from '../lib/challenge';
import { dayName, loadDaily, type Daily } from '../lib/daily';
import { ROUNDS_PER_GAME } from '../lib/gameEngine';
import { loadGuestDaily } from '../lib/storage';
import type { Country, Settings } from '../types/game';
import { Arena, ArenaFoot } from './Arena';
import { CountUp } from './Flair';
import { Ranking } from './Ranking';

interface Props {
  account: Account;
  countries: Map<string, Country>;
  units: Settings['units'];
  busy: boolean;
  onPlay: (daily: Daily) => void;
}

/** The five video walks of today, once per player, and how everybody did. */
export function DailyPage({ account, countries, units, busy, onPlay }: Props) {
  const [daily, setDaily] = useState<Daily | null>(null);
  const [problem, setProblem] = useState('');
  const [attempt, setAttempt] = useState(0);
  const { status } = account;

  useEffect(() => {
    if (status === 'loading') return;
    let current = true;
    setDaily(null);
    setProblem('');
    loadDaily().then((d) => current && setDaily(d), (e: Error) => current && setProblem(e.message));
    return () => { current = false; };
  }, [status, attempt]);

  return (
    <Arena title="Daily challenge">
      {problem || status === 'error' ? (
        <div className="arena-body">
          <p role="alert">{problem || 'Your account could not be loaded. Reload the page.'}</p>
          <button className="btn primary arena-find" onClick={() => (problem ? setAttempt(attempt + 1) : location.reload())}>Try again</button>
        </div>
      ) : !daily ? <p className="arena-wait" role="status">Loading today’s challenge</p>
        : <Today daily={daily} account={account} countries={countries} units={units} busy={busy} onPlay={onPlay} onRenew={() => setAttempt(attempt + 1)} />}
    </Arena>
  );
}

function Today({ daily, account, countries, units, busy, onPlay, onRenew }: Props & { daily: Daily; onRenew: () => void }) {
  const { day, mine } = daily;
  const profile = account.player?.profile ?? null;
  const score = profile ? (mine?.finished ? mine.score : null) : loadGuestDaily(day);
  const played = score !== null ? ROUNDS_PER_GAME : mine?.streets ?? 0;
  const [date, month] = dayName(day).split(' ');

  return (
    <div className="arena-body">
      <section className="daily-today">
        <div className="daily-page" role="img" aria-label={dayName(day)}><b>{month}</b><span>{date}</span></div>
        {score === null ? (
          <>
            <h2>Five cities, one attempt</h2>
            <p>Everyone gets the same five video walks today.</p>
          </>
        ) : (
          <>
            <h2>Your score today</h2>
            <p className="score"><CountUp to={score} /></p>
            <p>of {MAX_SCORE.toLocaleString('en')}</p>
          </>
        )}
        <div className="daily-cities" role="img" aria-label={`${played} of ${ROUNDS_PER_GAME} cities played`}>
          {Array.from({ length: ROUNDS_PER_GAME }, (_, i) => <i key={i} className={i < played ? 'done' : undefined} />)}
        </div>
        {score === null && (
          <button className="btn primary arena-find" disabled={busy} onClick={() => onPlay(daily)}>
            {mine ? `Continue with city ${Math.min(mine.streets + 1, ROUNDS_PER_GAME)}` : 'Play today’s five'}
          </button>
        )}
        <NextCities day={day} onRenew={onRenew} />
      </section>
      <section className="arena-matches">
        <h2>Today’s ranking</h2>
        <Ranking board={daily.board} value="Score" profile={profile} countries={countries} units={units} />
      </section>
      <ArenaFoot />
    </div>
  );
}

/** Counts down to midnight UTC, when the next day starts. */
function NextCities({ day, onRenew }: { day: string; onRenew: () => void }) {
  const end = Date.parse(`${day}T00:00:00Z`) + 86_400_000;
  const secondsLeft = () => Math.ceil((end - Date.now()) / 1000);
  const [left, setLeft] = useState(secondsLeft);
  useEffect(() => {
    const timer = setInterval(() => setLeft(secondsLeft()), 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [end]);

  if (left <= 0) return <p className="daily-next"><button className="btn" onClick={onRenew}>Get the new cities</button></p>;
  const two = (n: number) => String(Math.floor(n)).padStart(2, '0');
  return <p className="daily-next" role="timer">New cities in <b>{Math.floor(left / 3600)}:{two((left / 60) % 60)}:{two(left % 60)}</b></p>;
}
