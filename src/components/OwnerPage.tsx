import { useEffect, useState } from 'react';
import type { Account } from '../lib/account';
import { MODES } from '../lib/gameEngine';
import { LANDINGS } from '../lib/landing';
import { rpc } from '../lib/supabase';
import { OpenReports } from './OpenReports';
import { Page } from './Page';
import { ScoreTrend } from './ScoreTrend';

interface Day {
  day: string;
  visitors: number;
  views: number;
  starts: number;
  finishes: number;
}
type Measure = Exclude<keyof Day, 'day'>;

interface SiteStats {
  days: Day[];
  details: { event: string; detail: string; total: number }[];
  players: number;
  newPlayers: number;
  activePlayers: number;
  duels: number;
  ranked: number;
}

const PERIODS = [
  { days: 1, name: 'Today' }, { days: 7, name: 'Last 7 days' }, { days: 30, name: 'Last 30 days' },
  { days: 90, name: 'Last 90 days' }, { days: 0, name: 'All time' },
];
const MEASURES: Record<Measure, string> = {
  visitors: 'Visitors', views: 'Page views', starts: 'Games started', finishes: 'Games finished',
};
const GAMES: Record<string, string> = {
  ...Object.fromEntries(MODES.map((m) => [m.id, m.name])),
  outlines: 'Outlines', flags: 'Guess the flag', anthems: 'Guess the anthem', route: 'Border route', warmer: 'Warmer, colder',
  whoami: 'Who am I?', same: 'Same country?', capitals: 'Capitals', neighbours: 'Neighbours', landmarks: 'Landmarks', daily: 'Daily challenge', challenge: 'Challenge from a friend', 'pixel-challenge': 'Pixel Cities from a friend',
};
const PAGES: Record<string, string> = {
  ...Object.fromEntries(LANDINGS.map((l) => [l.route, l.name])),
  home: 'Home', help: 'How to play', stats: 'Statistics', badges: 'Badges', duel: 'Duel', join: 'Duel invitation', ranked: 'Ranked',
  leaderboards: 'Leaderboards', account: 'Sign in and settings', u: 'Player profiles', play: 'Challenge from a friend',
};
const DEVICES: Record<string, string> = { phone: 'Phone', tablet: 'Tablet', computer: 'Computer', unknown: 'Unknown' };
const BROWSERS: Record<string, string> = {
  chrome: 'Chrome', safari: 'Safari', firefox: 'Firefox', edge: 'Edge', opera: 'Opera', samsung: 'Samsung Internet', unknown: 'Unknown',
};
const CLICKS: Record<string, string> = { share: 'Challenge a friend', 'ko-fi': 'Ko-fi', paypal: 'PayPal' };

/** "flags.typeerror" is an error of the kind TypeError on the flag page. */
const crashName = (detail: string) => {
  const [where, ...kind] = detail.split('.');
  const place = { app: 'Whole site', start: 'Loading the site' }[where] ?? GAMES[where] ?? PAGES[where] ?? where;
  return kind.length ? `${place} (${kind.join('.')})` : place;
};

/** Names codes like "nl" in English. */
const named = (type: 'region' | 'language', rows: SiteStats['details']) => {
  const names = new Intl.DisplayNames('en', { type });
  return Object.fromEntries(rows.map(({ detail }) => [detail,
    detail === 'unknown' ? 'Unknown' : detail === 'other' ? 'Other' : names.of(type === 'region' ? detail.toUpperCase() : detail) ?? detail]));
};

const count = (n: number) => Math.round(n).toLocaleString('en');
const percent = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : 'None yet');
const dayLabel = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en', { day: 'numeric', month: 'short', timeZone: 'UTC' });
/** An even number of at least 2, so that the middle of the axis is a whole number too. */
const axisTop = (n: number) => {
  const step = 10 ** Math.floor(Math.log10(Math.max(1, n)));
  return Math.max(2, [1, 2, 4, 6, 8, 10].map((m) => m * step).find((top) => top >= n)!);
};

/** Visitor numbers. The server only gives them to the owner of the site. */
export function OwnerPage({ account }: { account: Account }) {
  const [days, setDays] = useState(30);
  const [measure, setMeasure] = useState<Measure>('visitors');
  const [stats, setStats] = useState<SiteStats | null>();
  const [problem, setProblem] = useState('');
  const { status } = account;

  useEffect(() => {
    if (status !== 'signed-in') return;
    let current = true;
    setProblem('');
    rpc<SiteStats | null>('site_stats', { p_days: days })
      .then((s) => current && setStats(s), (e: Error) => current && setProblem(e.message));
    return () => { current = false; };
  }, [status, days]);

  if (status === 'guest') return <Page title="Site numbers"><p>Sign in with the owner’s account to see this page.</p></Page>;
  if (problem || status === 'error') return <Page title="Site numbers"><p role="alert">{problem || 'Your account could not be loaded. Reload the page.'}</p></Page>;
  if (stats === undefined) return <Page title="Site numbers"><p role="status">Loading</p></Page>;
  if (!stats) return <Page title="Site numbers"><p>Only the owner of the site can see this page.</p></Page>;

  const sum = (key: Measure) => stats.days.reduce((total, d) => total + d[key], 0);
  const of = (event: string) => stats.details.filter((d) => d.event === event);
  const finished = new Map(of('finish').map((d) => [d.detail, d.total]));
  const crashes = of('crash');
  const joined = new Map(of('joined').map((d) => [d.detail, d.total]));
  const figures: [string, string][] = [
    ['Visitors', count(sum('visitors'))], ['Page views', count(sum('views'))],
    ['Games started', count(sum('starts'))], ['Games finished', count(sum('finishes'))],
    ['Started games that are finished', percent(sum('finishes'), sum('starts'))],
    ['Crashes', count(crashes.reduce((total, c) => total + c.total, 0))],
    ['Duels', count(stats.duels)], ['Ranked matches', count(stats.ranked)],
    ['New accounts', count(stats.newPlayers)], ['Accounts that played', count(stats.activePlayers)],
    ['Accounts in total', count(stats.players)],
  ];

  return (
    <Page title="Site numbers">
      <div className="filters">
        <label className="field"><span>Period</span>
          <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
            {PERIODS.map((p) => <option key={p.days} value={p.days}>{p.name}</option>)}
          </select>
        </label>
      </div>
      <div className="stats-grid">
        <OpenReports />

        <section className="card wide">
          <h2>Totals</h2>
          <dl className="figures four">
            {figures.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
        </section>

        <section className="card wide">
          <h2>Day by day</h2>
          <label className="field"><span>Show</span>
            <select value={measure} onChange={(e) => setMeasure(e.target.value as Measure)}>
              {Object.entries(MEASURES).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
            </select>
          </label>
          <ScoreTrend
            key={`${measure} ${stats.days.length}`}
            points={stats.days.map((d) => ({ label: dayLabel(d.day), value: d[measure] }))}
            max={axisTop(Math.max(...stats.days.map((d) => d[measure])))} format={count}
          />
        </section>

        <section className="card wide">
          <h2>Games</h2>
          <div className="table-scroll">
            <table>
              <thead><tr><th>Game</th><th>Started</th><th>Finished</th><th>Share finished</th></tr></thead>
              <tbody>
                {of('start').map((d) => (
                  <tr key={d.detail}>
                    <th scope="row">{GAMES[d.detail] ?? d.detail}</th><td>{count(d.total)}</td>
                    <td>{count(finished.get(d.detail) ?? 0)}</td><td>{percent(finished.get(d.detail) ?? 0, d.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!of('start').length && <p className="dim">None yet</p>}
        </section>

        <section className="card wide">
          <h2>First page of the day</h2>
          <div className="table-scroll">
            <table>
              <thead><tr><th>Page</th><th>Visitors</th><th>New accounts</th><th>Share with a new account</th></tr></thead>
              <tbody>
                {of('entry').map((d) => (
                  <tr key={d.detail}>
                    <th scope="row">{PAGES[d.detail] ?? d.detail}</th><td>{count(d.total)}</td>
                    <td>{count(joined.get(d.detail) ?? 0)}</td><td>{percent(joined.get(d.detail) ?? 0, d.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!of('entry').length && <p className="dim">None yet</p>}
        </section>

        <List title="Countries" rows={of('country')} names={named('region', of('country'))} />
        <List title="Languages" rows={of('language')} names={named('language', of('language'))} />
        <List title="Devices" rows={of('device')} names={DEVICES} />
        <List title="Browsers" rows={of('browser')} names={BROWSERS} />
        <List title="Pages" rows={of('view')} names={PAGES} />
        <List title="Where visitors come from" rows={of('source')} names={{ direct: 'Unknown or typed address' }} />
        <List title="Clicks" rows={of('click')} names={CLICKS} />
        <List title="Crashes" rows={crashes} names={Object.fromEntries(crashes.map((c) => [c.detail, crashName(c.detail)]))} />

        <section className="card wide">
          <h2>Every day</h2>
          <div className="table-scroll">
            <table>
              <thead><tr><th>Day</th>{Object.values(MEASURES).map((name) => <th key={name}>{name}</th>)}</tr></thead>
              <tbody>
                {stats.days.toReversed().map((d) => (
                  <tr key={d.day}>
                    <th scope="row">{dayLabel(d.day)}</th>
                    {(Object.keys(MEASURES) as Measure[]).map((key) => <td key={key}>{count(d[key])}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
      <p className="dim">
        Days start at midnight UTC. Somebody who visits on two days counts as two visitors. Your own visits do not count
        while you are signed in. Duels and accounts come from the game’s own records, so those also cover the time before
        this page existed. Countries, languages, devices, browsers and first pages are counted since 24 December 2026.
        Countries are a guess from the internet address, and most iPads count as computers.
      </p>
    </Page>
  );
}

function List({ title, rows, names }: { title: string; rows: SiteStats['details']; names: Record<string, string> }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      {rows.length ? (
        <ul className="breakdown">
          {rows.slice(0, 15).map((r) => <li key={r.detail}><span>{names[r.detail] ?? r.detail}</span><b>{count(r.total)}</b></li>)}
        </ul>
      ) : <p className="dim">None yet</p>}
    </section>
  );
}
