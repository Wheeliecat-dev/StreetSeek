import { useEffect, useState } from 'react';
import { readCharacter } from '../lib/character';
import { duelModeName } from '../lib/duel';
import type { Friends } from '../lib/friends';
import { t } from '../lib/language';
import { play } from '../lib/sound';
import { rpc } from '../lib/supabase';
import { CharacterArt } from './CharacterArt';
import { timeName } from './DuelLobby';
import '../friends.css';

/** A friend is waiting in a room and asks you to join. */
export function InviteToast({ friends }: { friends: Friends }) {
  const invite = friends.invites[0];
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const id = invite?.duel;

  useEffect(() => {
    setProblem('');
    if (id) play('badge');
  }, [id]);

  if (!invite) return null;
  const join = async () => {
    setBusy(true);
    setProblem('');
    try {
      const duel = await rpc<string>('join_duel', { p_code: invite.code });
      friends.dismiss(invite, false);
      location.hash = `#/duel/${duel}`;
    } catch (e) {
      setProblem((e as Error).message);
    }
    setBusy(false);
  };

  return (
    <div className="toast invite-toast" role="alert" key={invite.duel}>
      <span className="friend-face"><CharacterArt character={readCharacter(invite.character)} head /></span>
      <div>
        <h3>{t('{from} invites you to a duel', { from: invite.from })}</h3>
        <p>{t('{mode}, {seconds} per round{bestOf}', { mode: duelModeName(invite.mode), seconds: timeName(invite.seconds), bestOf: invite.bestOf === 3 && t(', best of three') })}</p>
        {problem && <p>{problem}</p>}
        <div className="row">
          <button className="btn primary" disabled={busy} onClick={() => void join()}>{t('Join')}</button>
          <button className="btn quiet" onClick={() => friends.dismiss(invite, true)}>{t('Not now')}</button>
        </div>
      </div>
    </div>
  );
}
