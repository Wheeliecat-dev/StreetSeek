import { useEffect, useState } from 'react';
import type { Account } from '../lib/account';
import { readCharacter } from '../lib/character';
import { LANGUAGE, rich, t } from '../lib/language';
import { LEAGUES, leagueOf, signed, type RankedRecord } from '../lib/league';
import { rpc } from '../lib/supabase';
import { SignIn } from './AccountPage';
import { Arena, ArenaFoot, RecentForm } from './Arena';
import { CharacterArt } from './CharacterArt';
import { RESULTS } from './DuelLobby';
import { LeagueShield } from './LeagueShield';

const POLL_MS = 1000;
/** Seconds from searching to playing: at most 15 to find an opponent, then the first street loads. */
const AVERAGE_WAIT = 20;
/** Replaces the search in the history, so Back does not start another one. */
const enter = (id: string) => location.replace(`#/duel/${id}`);

export function RankedPage({ account, searching }: { account: Account; searching: boolean }) {
  const { player, status } = account;
  return (
    <Arena title={player && searching ? t('Finding an opponent') : t('Ranked')}>
      {status === 'loading' ? <p className="arena-wait" role="status">{t('Loading your account')}</p>
        : !player ? (
          <div className="arena-body">
            <p className="lede">{t('Climb from Bronze to Diamond. Ranked needs an account to keep your league.')}</p>
            <SignIn />
            <ArenaFoot />
          </div>
        ) : searching ? <Search character={player.profile?.character} /> : <Standing />}
    </Arena>
  );
}

function Search({ character }: { character?: string | null }) {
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
    <div className="arena-body arena-search">
      <div className="radar" aria-hidden="true">
        <i /><i /><i />
        <u /><u /><u />
        <span><CharacterArt character={readCharacter(character)} head /></span>
      </div>
      <p className="score" role="timer">0:{String(Math.min(59, waited)).padStart(2, '0')}</p>
      <p role="status">{offline ? t('Connection lost. Trying again.') : t('Looking for someone near your league. Keep this page open.')}</p>
      <p className="dim">{t('Average wait time: {averageWait} seconds', { averageWait: AVERAGE_WAIT })}</p>
      <button className="btn" onClick={() => void cancel()}>{t('Cancel')}</button>
    </div>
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
    return <p className={problem ? 'arena-wait form-error' : 'arena-wait'} role={problem ? 'alert' : 'status'}>{problem || t('Loading your league')}</p>;
  }
  const { rating } = record;
  const league = leagueOf(rating);
  const next = LEAGUES[LEAGUES.indexOf(league) + 1];

  return (
    <div className="arena-body">
      <section className="arena-league">
        <LeagueShield league={league} />
        <h2>{t(league.name)}</h2>
        <p>{rich('<0>{rating}</0> rank points', { rating }, <b />)}{next && t(', {points} to {league}', { points: next.from - rating, league: t(next.name) })}</p>
        {next && <div className="xp-bar"><i style={{ width: `${((rating - league.from) / (next.from - league.from)) * 100}%`, background: league.colour }} /></div>}
        {record.active
          ? <a className="btn primary arena-find" href={`#/duel/${record.active}`}>{t('Return to your match')}</a>
          : <a className="btn primary arena-find" href="#/ranked/find">{t('Find a match')}</a>}
        <p className="arena-record">
          <RecentForm results={record.recent.map((m) => m.result)} />
          <span>{t('{won} won, {lost} lost{drawn}', { won: record.won, lost: record.lost, drawn: record.drawn > 0 && t(', {drawn} drawn', { drawn: record.drawn }) })}</span>
        </p>
      </section>
      <p className="arena-rules">
        {t('Five streets anywhere in the world, and you can walk around. There is no time limit, but once one of you locks in, the other has 15 seconds.')}
      </p>
      <ol className="ranked-ladder" aria-label={t('Leagues')}>
        {LEAGUES.map((l) => (
          <li key={l.name} aria-current={l === league || undefined}>
            <LeagueShield league={l} /><b>{t(l.name)}</b><span>{l.from.toLocaleString(LANGUAGE)}</span>
          </li>
        ))}
      </ol>
      {record.recent.length > 0 && (
        <section className="arena-matches">
          <h2>{t('Last matches')}</h2>
          <div className="card table-scroll">
            <table>
              <thead><tr><th scope="col">{t('Opponent')}</th><th scope="col">{t('Result')}</th><th scope="col">{t('Rank points')}</th></tr></thead>
              <tbody>
                {record.recent.map((m) => (
                  <tr key={m.id}>
                    <th scope="row"><a href={`#/duel/${m.id}`}>{m.opponent ?? t('Deleted player')}</a></th>
                    <td>{RESULTS[m.result]}{m.ended === 'forfeit' && t(', left early')}</td>
                    <td><b>{signed(m.change)}</b></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <ArenaFoot />
    </div>
  );
}
