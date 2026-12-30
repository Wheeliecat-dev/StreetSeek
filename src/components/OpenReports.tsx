import { useEffect, useState } from 'react';
import { rpc } from '../lib/supabase';
import { useAction } from '../lib/useAction';

interface PlayerReport {
  id: string;
  reason: string;
  note: string;
  at: string;
  by: string;
  username: string;
  bio: string;
  /** From the moment of the report. The player may have changed these since. */
  reportedName: string;
  reportedBio: string;
  bot: boolean;
}

const REASONS: Record<string, string> = {
  name: 'Offensive username', text: 'Offensive text', cheating: 'Cheating', behaviour: 'Bad behaviour', other: 'Something else',
};

/** What players reported, for the owner. English only, like the rest of that page. */
export function OpenReports() {
  const [reports, setReports] = useState<PlayerReport[] | null>(null);
  const [failed, setFailed] = useState(false);
  const { busy, run, note } = useAction();
  const load = async () => setReports(await rpc<PlayerReport[] | null>('open_reports'));
  useEffect(() => { load().catch(() => setFailed(true)); }, []);

  const settle = (report: PlayerReport, reset: boolean) => run(async () => {
    await rpc('settle_report', { p_report: report.id, p_reset: reset });
    await load();
    return reset ? `${report.username} now has a neutral name and no text.` : `Reports about ${report.username} are closed.`;
  });

  return (
    <section className="card wide">
      <h2>Reported players</h2>
      {failed ? <p role="alert">The reports could not be loaded.</p> : reports?.length === 0 && <p className="dim">No open reports</p>}
      <ul className="reports">
        {reports?.map((r) => (
          <li key={r.id}>
            <p><b>{r.username}</b>{r.reportedName !== r.username && ` (was ${r.reportedName})`}{r.bot && ', a computer player'}: {REASONS[r.reason] ?? r.reason}</p>
            {r.reportedBio && <p>Text on the profile: “{r.reportedBio}”{r.bio !== r.reportedBio && ' (changed since)'}</p>}
            {r.note && <p>What happened: “{r.note}”</p>}
            <p className="dim">By {r.by}, {new Date(r.at).toLocaleDateString('en', { day: 'numeric', month: 'long' })}</p>
            <div className="row">
              <button className="btn" disabled={busy} onClick={() => void settle(r, false)}>Close, nothing wrong</button>
              {!r.bot && <button className="btn" disabled={busy} onClick={() => void settle(r, true)}>Reset name and text</button>}
            </div>
          </li>
        ))}
      </ul>
      {note}
    </section>
  );
}
