import { useEffect, useState } from 'react';
import type { Account } from '../lib/account';
import { DUEL_MINI_GAMES, DUEL_MODES, DUEL_TIMES, duelModeName, type DuelMode, type DuelRecord } from '../lib/duel';
import { rpc } from '../lib/supabase';
import { SignIn } from './AccountPage';
import { Page } from './Page';

export const RESULTS = { won: 'Won', lost: 'Lost', draw: 'Draw' };
const enter = (id: string) => { location.hash = `#/duel/${id}`; };

export const timeName = (s: number) => (s < 120 ? `${s} seconds` : `${s / 60} minutes`);

/** Where a duel is set up: open a room, for a friend if one is named, or join one with a code or an invitation link. */
export function DuelLobby({ account, invitation, friend }: { account: Account; invitation?: string; friend?: string }) {
  if (account.status === 'loading') return <Page title="Duel"><p role="status">Loading your account</p></Page>;
  if (!account.player) {
    return (
      <Page title="Duel a friend">
        <p className="lede">
          {invitation ? 'You are invited to a duel. Sign in or create an account to accept.' : 'Duels need an account, so both players know who they are up against.'}
        </p>
        <SignIn />
      </Page>
    );
  }
  return <Rooms invitation={invitation} friend={friend} />;
}

function Rooms({ invitation, friend }: { invitation?: string; friend?: string }) {
  const [mode, setMode] = useState<DuelMode>(DUEL_MODES[0]);
  const [seconds, setSeconds] = useState(90);
  const [bestOf, setBestOf] = useState(1);
  const [code, setCode] = useState(invitation ?? '');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<{ form: 'open' | 'join'; text: string } | null>(null);
  const [record, setRecord] = useState<DuelRecord | null>(null);

  useEffect(() => {
    let current = true;
    // The record is a bonus. Playing does not depend on it.
    rpc<DuelRecord>('my_duels').then((r) => current && setRecord(r), () => {});
    return () => { current = false; };
  }, []);

  const go = (form: 'open' | 'join', request: () => Promise<string>) => async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setProblem(null);
    try {
      enter(await request());
    } catch (error) {
      setProblem({ form, text: (error as Error).message });
      setBusy(false);
    }
  };
  const note = (form: 'open' | 'join') => problem?.form === form && <p className="form-error" role="alert">{problem.text}</p>;

  const join = (
    <form className="card form" onSubmit={go('join', () => rpc<string>('join_duel', { p_code: code }))}>
      <h2>{invitation ? 'You are invited' : 'Join a room'}</h2>
      <label className="field"><span>Room code</span>
        <input
          className="room-code" required maxLength={8} autoComplete="off" autoCapitalize="characters" spellCheck={false}
          value={code} onChange={(e) => setCode(e.target.value.toUpperCase())}
        />
      </label>
      {note('join')}
      <button className="btn primary" disabled={busy}>{invitation ? 'Accept the duel' : 'Join'}</button>
    </form>
  );

  return (
    <Page title={friend ? `Invite ${friend}` : 'Duel a friend'}>
      <p className="lede">You both get the same five rounds and the same clock. The most points win.</p>
      {record?.active && (
        <p className="duel-active">Your duel is still going. <a className="btn primary" href={`#/duel/${record.active}`}>Return to it</a></p>
      )}
      <div className="duel-setup">
        {invitation && join}
        <form
          className="card form"
          onSubmit={go('open', async () => {
            const id = await rpc<string>('create_duel', { p_mode: mode, p_seconds: seconds, p_best_of: bestOf });
            if (friend) await rpc('invite_friend', { p_duel: id, p_username: friend });
            return id;
          })}
        >
          <h2>Open a room</h2>
          <label className="field"><span>Game mode</span>
            <select value={mode} onChange={(e) => setMode(e.target.value as DuelMode)}>
              {DUEL_MODES.map((m) => <option key={m} value={m}>{duelModeName(m)}</option>)}
              <optgroup label="Mini-games">
                {DUEL_MINI_GAMES.map((m) => <option key={m} value={m}>{duelModeName(m)}</option>)}
              </optgroup>
            </select>
          </label>
          <label className="field"><span>Time per round</span>
            <select value={seconds} onChange={(e) => setSeconds(Number(e.target.value))}>
              {DUEL_TIMES.map((s) => <option key={s} value={s}>{timeName(s)}</option>)}
            </select>
          </label>
          <label className="field"><span>Length</span>
            <select value={bestOf} onChange={(e) => setBestOf(Number(e.target.value))}>
              <option value={1}>One match</option>
              <option value={3}>Best of three matches</option>
            </select>
          </label>
          {note('open')}
          <button className={invitation ? 'btn' : 'btn primary'} disabled={busy}>{friend ? `Open room and invite ${friend}` : 'Open room'}</button>
        </form>
        {!invitation && !friend && join}
      </div>
      {!friend && record && record.recent.length > 0 && (
        <>
          <h2>{record.won} won, {record.lost} lost{record.drawn > 0 && `, ${record.drawn} drawn`}</h2>
          <div className="card table-scroll">
            <table>
              <thead>
                <tr><th scope="col">Opponent</th><th scope="col" className="board-extra">Mode</th><th scope="col">Result</th><th scope="col">Points</th></tr>
              </thead>
              <tbody>
                {record.recent.map((d) => (
                  <tr key={d.id}>
                    <th scope="row"><a href={`#/duel/${d.id}`}>{d.opponent ?? 'Deleted player'}</a></th>
                    <td className="board-extra">{duelModeName(d.mode)}</td>
                    <td>{RESULTS[d.result]}{d.ended === 'forfeit' && ', left early'}</td>
                    <td><b>{d.mine.toLocaleString('en')}</b> to {d.theirs.toLocaleString('en')}</td>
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
