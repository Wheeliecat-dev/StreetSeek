import type { ReactNode } from 'react';
import type { Outcome } from '../lib/duel';
import { AccountMenu } from './AccountMenu';
import '../arena.css';

/** The sky and the planet behind ranked, from the league to the start of a match. */
export function ArenaSky() {
  return <div className="arena-sky" aria-hidden="true"><i /><i /><b /></div>;
}

/** The ranked screen: everything in the middle, with the home screen to its left. */
export function Arena({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="arena">
      <ArenaSky />
      <header className="arena-header">
        <a className="btn arena-back" href="#/">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path className="line" d="M14 5l-7 7 7 7" /></svg>Home
        </a>
        <h1>{title}</h1>
        <AccountMenu />
      </header>
      {children}
    </main>
  );
}

const LETTERS: Record<Outcome, [string, string]> = { won: ['W', 'won'], lost: ['L', 'lost'], draw: ['D', 'drawn'] };
const LAST = 5;

/** The last five results, newest first. Matches not played yet stay empty. */
export function RecentForm({ results }: { results: Outcome[] }) {
  const shown = results.slice(0, LAST);
  const label = shown.length ? `Last matches, newest first: ${shown.map((r) => LETTERS[r][1]).join(', ')}` : 'No ranked matches yet';
  return (
    <span className="recent-form" role="img" aria-label={label}>
      {Array.from({ length: LAST }, (_, i) => <i key={i} className={shown[i]}>{shown[i] && LETTERS[shown[i]][0]}</i>)}
    </span>
  );
}
