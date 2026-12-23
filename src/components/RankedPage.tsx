import { useEffect, useState } from 'react';
import type { Account } from '../lib/account';
import { LEAGUES, leagueOf, signed, type RankedRecord } from '../lib/league';
import { streetViewAvailable } from '../lib/streetView';
import { rpc } from '../lib/supabase';
import { SignIn } from './AccountPage';
import { RESULTS } from './DuelLobby';
import { LeagueShield } from './LeagueShield';
import { Page } from './Page';

const POLL_MS = 1000;
/** Replaces the search in the history, so Back does not start another one. */
const enter = (id: string) => location.replace(`#/duel/${id}`);

export function RankedPage({ account, searching }: { account: Account; searching: boolean }) {
  if (account.status === 'loading') return <Page title="Ranked"><p role="status">Loading your account</p></Page>;
  if (!account.player) {
    return (
      <Page title="Ranked">
        <p className="lede">Climb from Bronze to Diamond. Ranked needs an account to keep your league.</p>
        <SignIn />
      </Page>
    );
  }
  return searching && streetViewAvailable() ? <Search /> : <Standing />;
}

function Search() {
  const [waited, setWaited] = useState(0);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    let timer = 0;
    let stopped = false;
    let matched = false;
    const ask = async () => {
      try {
        const found = await rpc<{ duel: string | null; waited?: number }>('find_ranked');
        if (stopped) return;
        setOffline(false);
        setWaited(found.waited ?? 0);
        if (found.duel) {
          matched = true;
          return enter(found.duel);
        }
      } catch {
        if (stopped) return;
        setOffline(true);
      }
      timer = window.setTimeout(ask, POLL_MS);
    };
    void ask();
    return () => {
      stopped = true;
      clearTimeout(timer);
      if (!matched) void rpc('stop_ranked').catch(() => {});
    };
  }, []);

  const cancel = async () => {
    // An opponent may have turned up just now. Leaving them would cost points.
    const match = await rpc<string | null>('stop_ranked').catch(() => null);
    if (match) enter(match);
    else location.replace('#/ranked');
  };

  return (
    <Page title="Finding an opponent">
      <section className="card form ranked-search">
        <div className="loader small" aria-hidden="true"><i /></div>
        <p role="status">{offline ? 'Connection lost. Trying again.' : 'Looking for someone near your league. Keep this page open.'}</p>
        <p className="score" role="timer">0:{String(Math.min(59, waited)).padStart(2, '0')}</p>
        <button className="btn" onClick={() => void cancel()}>Cancel</button>
      </section>
    </Page>
  );
}

function Standing() {
  const [record, setRecord] = useState<RankedRecord | null>(null);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    let current = true;
    rpc<RankedRecord>('my_ranked').then((r) => current && setRecord(r), (e: Error) => current && setProblem(e.message));
    return () => { current = false; };
  }, []);

  if (!record) {
    return <Page title="Ranked">{problem ? <p className="form-error" role="alert">{problem}</p> : <p role="status">Loading your league</p>}</Page>;
  }
  const { rating } = record;
  const league = leagueOf(rating);
  const next = LEAGUES[LEAGUES.indexOf(league) + 1];

  return (
    <Page title="Ranked">
      <p className="lede">
        Five streets anywhere in the world, and you can walk around. There is no time limit, but once one of you locks in, the other has 15 seconds.
      </p>
      <section className="card ranked-card">
        <LeagueShield league={league} />
        <div>
          <h2>{league.name}</h2>
          <p><b>{rating.toLocaleString('en')}</b> rank points{next && `, ${next.from - rating} to ${next.name}`}</p>
          {next && <div className="xp-bar"><i style={{ width: `${((rating - league.from) / (next.from - league.from)) * 100}%`, background: league.colour }} /></div>}
          <p className="dim">{record.won} won, {record.lost} lost{record.drawn > 0 && `, ${record.drawn} drawn`}</p>
        </div>
        {record.active
          ? <a className="btn primary" href={`#/duel/${record.active}`}>Return to your match</a>
          : streetViewAvailable() ? <a className="btn primary" href="#/ranked/find">Find a match</a>
            : <p role="status">Google Street View is not available right now. Try again later.</p>}
      </section>
      <ol className="ranked-ladder" aria-label="Leagues">
        {LEAGUES.map((l) => (
          <li key={l.name} aria-current={l === league || undefined}>
            <LeagueShield league={l} /><b>{l.name}</b><span>{l.from.toLocaleString('en')}</span>
          </li>
        ))}
      </ol>
      {record.recent.length > 0 && (
        <>
          <h2>Last matches</h2>
          <div className="card table-scroll">
            <table>
              <thead><tr><th scope="col">Opponent</th><th scope="col">Result</th><th scope="col">Rank points</th></tr></thead>
              <tbody>
                {record.recent.map((m) => (
                  <tr key={m.id}>
                    <th scope="row"><a href={`#/duel/${m.id}`}>{m.opponent ?? 'Deleted player'}</a></th>
                    <td>{RESULTS[m.result]}{m.ended === 'forfeit' && ', left early'}</td>
                    <td><b>{signed(m.change)}</b></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Page>
  );
}
