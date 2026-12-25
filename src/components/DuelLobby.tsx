import { useEffect, useState } from 'react';
import type { Account } from '../lib/account';
import { DUEL_MINI_GAMES, DUEL_MODES, DUEL_TIMES, duelModeName, quizOf, ROOM_SIZE, type DuelMode, type DuelRecord } from '../lib/duel';
import { useFriendList } from '../lib/friends';
import { rpc } from '../lib/supabase';
import { SignIn } from './AccountPage';
import { Arena, ArenaFoot, FaceOff, RecentForm } from './Arena';

export const RESULTS = { won: 'Won', lost: 'Lost', draw: 'Draw' };
const enter = (id: string) => { location.hash = `#/duel/${id}`; };

const shortTime = (s: number) => (s < 120 ? `${s} s` : `${s / 60} min`);
export const timeName = (s: number) => (s < 120 ? `${s} seconds` : `${s / 60} minutes`);

/** Where a duel is set up: open a room, for a friend if one is named, or join one with a code or an invitation link. */
export function DuelLobby({ account, invitation, friend }: { account: Account; invitation?: string; friend?: string }) {
  if (account.status === 'loading') return <Arena title="Duel a friend"><p className="arena-wait" role="status">Loading your account</p></Arena>;
  if (!account.player) {
    return (
      <Arena title="Duel a friend">
        <div className="arena-body">
          <p className="lede">
            {invitation ? 'You are invited to a duel. Sign in or create an account to accept.' : 'Duels need an account, so everybody knows who they are up against.'}
          </p>
          <SignIn />
          <ArenaFoot />
        </div>
      </Arena>
    );
  }
  return <Rooms invitation={invitation} friend={friend} />;
}

function Rooms({ invitation, friend }: { invitation?: string; friend?: string }) {
  const friends = useFriendList();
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
    <form className="card form duel-join" onSubmit={go('join', () => rpc<string>('join_duel', { p_code: code }))}>
      <h2>{invitation ? 'You are invited' : 'Got a code?'}</h2>
      <div>
        <input
          className="room-code" required maxLength={8} autoComplete="off" autoCapitalize="characters" spellCheck={false}
          aria-label="Room code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())}
        />
        <button className={invitation ? 'btn primary' : 'btn'} disabled={busy}>{invitation ? 'Accept the duel' : 'Join'}</button>
      </div>
      {note('join')}
    </form>
  );

  return (
    <Arena title={friend ? `Invite ${friend}` : 'Duel a friend'}>
      <div className="arena-body duel-lobby">
        <FaceOff rival={friend && (friends?.list?.find((f) => f.username === friend)?.character ?? null)} />
        <p className="lede">Play with up to {ROOM_SIZE} people. Everybody gets the same five rounds and the same clock, and the most points win.</p>
        {record?.active && (
          <p className="duel-active">Your duel is still going. <a className="btn primary" href={`#/duel/${record.active}`}>Return to it</a></p>
        )}
        {invitation && join}
        <form
          className="card form"
          onSubmit={go('open', async () => {
            const id = await rpc<string>('create_duel', { p_mode: mode, p_seconds: seconds, p_best_of: bestOf, p_size: ROOM_SIZE });
            if (friend) await rpc('invite_friend', { p_duel: id, p_username: friend });
            return id;
          })}
        >
          <label className="field"><span>Game mode</span>
            <select value={mode} onChange={(e) => setMode(e.target.value as DuelMode)}>
              {DUEL_MODES.map((m) => <option key={m} value={m}>{duelModeName(m)}</option>)}
              <optgroup label="Mini-games">
                {DUEL_MINI_GAMES.map((m) => <option key={m} value={m}>{duelModeName(m)}</option>)}
              </optgroup>
            </select>
          </label>
          {quizOf(mode) && <p>{quizOf(mode)!.rules}</p>}
          <Pills legend="Time per round" value={seconds} onChange={setSeconds} options={DUEL_TIMES.map((s) => [s, shortTime(s), timeName(s)])} />
          <Pills legend="Length" value={bestOf} onChange={setBestOf} options={[[1, 'One match'], [3, 'Best of three']]} />
          {note('open')}
          <button className={invitation ? 'btn' : 'btn primary arena-find'} disabled={busy}>{friend ? `Invite ${friend}` : 'Open a room'}</button>
        </form>
        {!invitation && !friend && join}
        {!friend && record && record.recent.length > 0 && (
          <section className="arena-matches">
            <h2>Last duels</h2>
            <p className="arena-record">
              <RecentForm results={record.recent.map((d) => d.result)} />
              <span>{record.won} won, {record.lost} lost{record.drawn > 0 && `, ${record.drawn} drawn`}</span>
            </p>
            <div className="card table-scroll">
              <table>
                <thead>
                  <tr><th scope="col">Opponent</th><th scope="col" className="board-extra">Mode</th><th scope="col">Result</th><th scope="col">Points</th></tr>
                </thead>
                <tbody>
                  {record.recent.map((d) => (
                    <tr key={d.id}>
                      <th scope="row"><a href={`#/duel/${d.id}`}>{d.opponent ?? 'Deleted player'}</a>{d.more > 0 && ` and ${d.more} more`}</th>
                      <td className="board-extra">{duelModeName(d.mode)}</td>
                      <td>{RESULTS[d.result]}{d.ended === 'forfeit' && ', left early'}</td>
                      <td><b>{d.mine.toLocaleString('en')}</b> to {d.theirs.toLocaleString('en')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
        <ArenaFoot />
      </div>
    </Arena>
  );
}

/** A few choices next to each other. An option is a value, its text, and what a screen reader says if that differs. */
function Pills({ legend, value, options, onChange }: {
  legend: string; value: number; options: [number, string, string?][]; onChange: (value: number) => void;
}) {
  return (
    <fieldset className="pills">
      <legend>{legend}</legend>
      <div>
        {options.map(([option, text, spoken]) => (
          <label key={option}>
            <input type="radio" name={legend} checked={option === value} onChange={() => onChange(option)} aria-label={spoken} />{text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
