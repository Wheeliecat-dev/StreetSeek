import { useEffect, useState } from 'react';
import type { Account } from '../lib/account';
import { MAX_SCORE } from '../lib/challenge';
import { dayName, loadDaily, type Daily } from '../lib/daily';
import { ROUNDS_PER_GAME } from '../lib/gameEngine';
import { LANGUAGE, rich, t } from '../lib/language';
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
    <Arena title={t('Daily challenge')}>
      {problem || status === 'error' ? (
        <div className="arena-body">
          <p role="alert">{problem || t('Your account could not be loaded. Reload the page.')}</p>
          <button className="btn primary arena-find" onClick={() => (problem ? setAttempt(attempt + 1) : location.reload())}>{t('Try again')}</button>
        </div>
      ) : !daily ? <p className="arena-wait" role="status">{t('Loading today’s challenge')}</p>
        : <Today daily={daily} account={account} countries={countries} units={units} busy={busy} onPlay={onPlay} onRenew={() => setAttempt(attempt + 1)} />}
    </Arena>
  );
}

function Today({ daily, account, countries, units, busy, onPlay, onRenew }: Props & { daily: Daily; onRenew: () => void }) {
  const { day, mine } = daily;
  const profile = account.player?.profile ?? null;
  const score = profile ? (mine?.finished ? mine.score : null) : loadGuestDaily(day);
  const played = score !== null ? ROUNDS_PER_GAME : mine?.streets ?? 0;
  const date = new Date(`${day}T00:00:00Z`);
  const month = date.toLocaleDateString(LANGUAGE, { month: 'long', timeZone: 'UTC' });

  return (
    <div className="arena-body">
      <section className="daily-today">
        <div className="daily-page" role="img" aria-label={dayName(day)}><b>{month}</b><span>{date.getUTCDate()}</span></div>
        {score === null ? (
          <>
            <h2>{t('Five cities, one attempt')}</h2>
            <p>{t('Everyone gets the same five video walks today.')}</p>
          </>
        ) : (
          <>
            <h2>{t('Your score today')}</h2>
            <p className="score"><CountUp to={score} /></p>
            <p>{t('of {maxScore}', { maxScore: MAX_SCORE })}</p>
          </>
        )}
        <div className="daily-cities" role="img" aria-label={t('{played} of {roundsPerGame} cities played', { played, roundsPerGame: ROUNDS_PER_GAME })}>
          {Array.from({ length: ROUNDS_PER_GAME }, (_, i) => <i key={i} className={i < played ? 'done' : undefined} />)}
        </div>
        {score === null && (
          <button className="btn primary arena-find" disabled={busy} onClick={() => onPlay(daily)}>
            {mine ? t('Continue with city {streets}', { streets: Math.min(mine.streets + 1, ROUNDS_PER_GAME) }) : t('Play today’s five')}
          </button>
        )}
        <NextCities day={day} onRenew={onRenew} />
      </section>
      <section className="arena-matches">
        <h2>{t('Today’s ranking')}</h2>
        <Ranking board={daily.board} value={t('Score')} profile={profile} countries={countries} units={units} />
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

  if (left <= 0) return <p className="daily-next"><button className="btn" onClick={onRenew}>{t('Get the new cities')}</button></p>;
  const two = (n: number) => String(Math.floor(n)).padStart(2, '0');
  return <p className="daily-next" role="timer">{rich('New cities in <0>{left}:{left2}:{left3}</0>', { left: Math.floor(left / 3600), left2: two((left / 60) % 60), left3: two(left % 60) }, <b />)}</p>;
}
