import { useEffect, useState } from 'react';
import type { Account } from '../lib/account';
import { DUEL_MINI_GAMES, DUEL_MODES, DUEL_TIMES, duelModeName, quizOf, ROOM_SIZE, type DuelMode, type DuelRecord } from '../lib/duel';
import { useFriendList } from '../lib/friends';
import { rich, t } from '../lib/language';
import { rpc } from '../lib/supabase';
import { SignIn } from './AccountPage';
import { Arena, ArenaFoot, FaceOff, RecentForm } from './Arena';

export const RESULTS = { won: t('Won'), lost: t('Lost'), draw: t('Draw') };
const enter = (id: string) => { location.hash = `#/duel/${id}`; };

const shortTime = (s: number) => (s < 120 ? t('{s} s', { s }) : t('{s} min', { s: s / 60 }));
export const timeName = (s: number) => (s < 120 ? t('{s} seconds', { s }) : t('{s} minutes', { s: s / 60 }));

/** Where a duel is set up: open a room, for a friend if one is named, or join one with a code or an invitation link. */
export function DuelLobby({ account, invitation, friend }: { account: Account; invitation?: string; friend?: string }) {
  if (account.status === 'loading') return <Arena title={t('Duel a friend')}><p className="arena-wait" role="status">{t('Loading your account')}</p></Arena>;
  if (!account.player) {
    return (
      <Arena title={t('Duel a friend')}>
        <div className="arena-body">
          <p className="lede">
            {invitation ? t('You are invited to a duel. Sign in or create an account to accept.') : t('Duels need an account, so everybody knows who they are up against.')}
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
      <h2>{invitation ? t('You are invited') : t('Got a code?')}</h2>
      <div>
        <input
          className="room-code" required maxLength={8} autoComplete="off" autoCapitalize="characters" spellCheck={false}
          aria-label={t('Room code')} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())}
        />
        <button className={invitation ? 'btn primary' : 'btn'} disabled={busy}>{invitation ? t('Accept the duel') : t('Join')}</button>
      </div>
      {note('join')}
    </form>
  );

  return (
    <Arena title={friend ? t('Invite {friend}', { friend }) : t('Duel a friend')}>
      <div className="arena-body duel-lobby">
        <FaceOff rival={friend && (friends?.list?.find((f) => f.username === friend)?.character ?? null)} />
        <p className="lede">{t('Play with up to {roomSize} people. Everybody gets the same five rounds and the same clock, and the most points win.', { roomSize: ROOM_SIZE })}</p>
        {record?.active && (
          <p className="duel-active">{rich('Your duel is still going. <0>Return to it</0>', {}, <a className="btn primary" href={`#/duel/${record.active}`} />)}</p>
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
          <label className="field"><span>{t('Game mode')}</span>
            <select value={mode} onChange={(e) => setMode(e.target.value as DuelMode)}>
              {DUEL_MODES.map((m) => <option key={m} value={m}>{duelModeName(m)}</option>)}
              <optgroup label={t('Mini-games')}>
                {DUEL_MINI_GAMES.map((m) => <option key={m} value={m}>{duelModeName(m)}</option>)}
              </optgroup>
            </select>
          </label>
          {quizOf(mode) && <p>{quizOf(mode)!.rules}</p>}
          <Pills legend={t('Time per round')} value={seconds} onChange={setSeconds} options={DUEL_TIMES.map((s) => [s, shortTime(s), timeName(s)])} />
          <Pills legend={t('Length')} value={bestOf} onChange={setBestOf} options={[[1, t('One match')], [3, t('Best of three')]]} />
          {note('open')}
          <button className={invitation ? 'btn' : 'btn primary arena-find'} disabled={busy}>{friend ? t('Invite {friend}', { friend }) : t('Open a room')}</button>
        </form>
        {!invitation && !friend && join}
        {!friend && record && record.recent.length > 0 && (
          <section className="arena-matches">
            <h2>{t('Last duels')}</h2>
            <p className="arena-record">
              <RecentForm results={record.recent.map((d) => d.result)} />
              <span>{t('{won} won, {lost} lost{drawn}', { won: record.won, lost: record.lost, drawn: record.drawn > 0 && t(', {drawn} drawn', { drawn: record.drawn }) })}</span>
            </p>
            <div className="card table-scroll">
              <table>
                <thead>
                  <tr><th scope="col">{t('Opponent')}</th><th scope="col" className="board-extra">{t('Mode')}</th><th scope="col">{t('Result')}</th><th scope="col">{t('Points')}</th></tr>
                </thead>
                <tbody>
                  {record.recent.map((d) => (
                    <tr key={d.id}>
                      <th scope="row"><a href={`#/duel/${d.id}`}>{d.opponent ?? t('Deleted player')}</a>{d.more > 0 && t(' and {more} more', { more: d.more })}</th>
                      <td className="board-extra">{duelModeName(d.mode)}</td>
                      <td>{RESULTS[d.result]}{d.ended === 'forfeit' && t(', left early')}</td>
                      <td>{rich('<0>{mine}</0> to {theirs}', { mine: d.mine, theirs: d.theirs }, <b />)}</td>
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
