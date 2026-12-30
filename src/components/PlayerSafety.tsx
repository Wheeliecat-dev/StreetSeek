import { useEffect, useRef, useState } from 'react';
import { useFriendList } from '../lib/friends';
import { t } from '../lib/language';
import { useRoute } from '../lib/route';
import { rpc } from '../lib/supabase';
import { useAction } from '../lib/useAction';

const REASONS = {
  name: t('Offensive username'), text: t('Offensive text on the profile'), cheating: t('Cheating'),
  behaviour: t('Harassment or other bad behaviour'), other: t('Something else'),
};

/** Reporting and blocking somebody, on their profile page. Only for players with an account. */
export function PlayerSafety({ username }: { username: string }) {
  const [blocked, setBlocked] = useState<boolean | null>(null);
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState<keyof typeof REASONS>('name');
  const [note, setNote] = useState('');
  const { busy, run, note: outcome } = useAction();
  const friends = useFriendList();
  const section = useRef<HTMLElement>(null);
  /** Links that say Report or block come straight here, below the badges of a profile. */
  const asked = useRoute()[2] === 'safety';

  useEffect(() => { if (asked) section.current?.scrollIntoView({ block: 'center' }); }, [asked]);

  useEffect(() => {
    let current = true;
    rpc<string[]>('my_blocks').then(
      (names) => current && setBlocked(names.some((n) => n.toLowerCase() === username.toLowerCase())),
      () => current && setBlocked(false),
    );
    return () => { current = false; };
  }, [username]);

  const block = () => run(async () => {
    await rpc('block_player', { p_username: username });
    setBlocked(true);
    void friends?.reload();
    return t('You have blocked {username}. They are not told.', { username });
  });
  const unblock = () => run(async () => {
    await rpc('unblock_player', { p_username: username });
    setBlocked(false);
    return t('You have unblocked {username}.', { username });
  });
  const report = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      await rpc('report_player', { p_username: username, p_reason: reason, p_note: note });
      setReporting(false);
      setNote('');
      return t('Thank you. We will look at your report.');
    });
  };

  return (
    <section ref={section} className="card form">
      <h2>{t('Report or block')}</h2>
      <p>{t('After blocking, you cannot be friends, join each other’s rooms or meet in ranked.')}</p>
      {reporting ? (
        <form className="form" onSubmit={report}>
          <label className="field"><span>{t('What is wrong?')}</span>
            <select value={reason} onChange={(e) => setReason(e.target.value as keyof typeof REASONS)}>
              {Object.entries(REASONS).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
          <label className="field"><span>{t('What happened? (not required)')}</span>
            <textarea maxLength={500} rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <div className="row form-actions">
            <button className="btn primary" disabled={busy}>{t('Send report')}</button>
            <button type="button" className="btn quiet" onClick={() => setReporting(false)}>{t('Cancel')}</button>
          </div>
        </form>
      ) : (
        <div className="row form-actions">
          <button className="btn" onClick={() => setReporting(true)}>{t('Report {username}', { username })}</button>
          <button className="btn" disabled={busy || blocked === null} onClick={() => void (blocked ? unblock() : block())}>
            {blocked ? t('Unblock {username}', { username }) : t('Block {username}', { username })}
          </button>
        </div>
      )}
      {outcome}
    </section>
  );
}

/** In Settings, once there is somebody to unblock. */
export function BlockedPlayers() {
  const [names, setNames] = useState<string[]>([]);
  const { busy, run, note } = useAction();
  useEffect(() => {
    let current = true;
    rpc<string[]>('my_blocks').then((all) => current && setNames(all), () => {});
    return () => { current = false; };
  }, []);
  if (!names.length && !note) return null;
  const unblock = (username: string) => run(async () => {
    await rpc('unblock_player', { p_username: username });
    setNames((all) => all.filter((n) => n !== username));
    return t('You have unblocked {username}.', { username });
  });
  return (
    <section className="card form">
      <h2>{t('Blocked players')}</h2>
      <ul className="blocked">
        {names.map((username) => (
          <li key={username}>
            <a href={`#/u/${username}`}>{username}</a>
            <button className="btn quiet" disabled={busy} onClick={() => void unblock(username)} aria-label={t('Unblock {username}', { username })}>{t('Unblock')}</button>
          </li>
        ))}
      </ul>
      {note}
    </section>
  );
}
