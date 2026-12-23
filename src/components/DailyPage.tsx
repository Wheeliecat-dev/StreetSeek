import { useEffect, useState } from 'react';
import type { Account } from '../lib/account';
import { MAX_SCORE } from '../lib/challenge';
import { dayName, loadDaily, type Daily } from '../lib/daily';
import { ROUNDS_PER_GAME } from '../lib/gameEngine';
import { loadGuestDaily } from '../lib/storage';
import type { Country, Settings } from '../types/game';
import { Page } from './Page';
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

  if (problem || status === 'error') {
    return (
      <Page title="Daily challenge">
        <p role="alert">{problem || 'Your account could not be loaded. Reload the page.'}</p>
        <button className="btn primary challenge-play" onClick={() => (problem ? setAttempt(attempt + 1) : location.reload())}>Try again</button>
      </Page>
    );
  }
  if (!daily) return <Page title="Daily challenge"><p role="status">Loading today’s challenge</p></Page>;

  const { mine } = daily;
  const profile = account.player?.profile ?? null;
  const score = profile ? (mine?.finished ? mine.score : null) : loadGuestDaily(daily.day);

  return (
    <Page title="Daily challenge">
      <p className="lede">
        Five video walks, the same for everyone on {dayName(daily.day)}. You get one attempt. New cities arrive at midnight UTC.
      </p>
      {score === null ? (
        <button className="btn primary challenge-play" disabled={busy} onClick={() => onPlay(daily)}>
          {mine ? `Continue with city ${Math.min(mine.streets + 1, ROUNDS_PER_GAME)}` : 'Play today’s five'}
        </button>
      ) : (
        <section className="score-card challenge">
          <p>Your score today</p>
          <p className="score">{score.toLocaleString('en')}</p>
          <p>of {MAX_SCORE.toLocaleString('en')}. Come back tomorrow for five new cities.</p>
        </section>
      )}
      <h2>Today’s ranking</h2>
      <Ranking board={daily.board} value="Score" profile={profile} countries={countries} units={units} />
    </Page>
  );
}
