import { useContext, type ReactNode } from 'react';
import { readCharacter } from '../lib/character';
import type { Duel, Outcome } from '../lib/duel';
import { landingFor } from '../lib/landing';
import { useRoute } from '../lib/route';
import { About } from './About';
import { AccountMenu, WhoContext } from './AccountMenu';
import { CharacterArt } from './CharacterArt';
import { Report } from './Report';
import '../arena.css';

/** The sky and the planet behind the daily challenge, duels and ranked. */
export function ArenaSky() {
  return <div className="arena-sky" aria-hidden="true"><i /><i /><b /></div>;
}

/** The frame of the daily challenge, duels and ranked: everything in the middle, with the home screen to its left. */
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

/** Below everything: what the game is, on pages that search engines can find, and the footer. */
export function ArenaFoot() {
  const landing = landingFor(useRoute());
  return (
    <>
      {landing && <About landing={landing} />}
      <footer className="page-footer"><a href="/privacy.html">Privacy</a><Report /></footer>
    </>
  );
}

/** The player facing a friend, or a shadow with a question mark for somebody unknown. */
export function FaceOff({ rival }: { rival?: string | null }) {
  const own = useContext(WhoContext)?.player.profile?.character;
  return (
    <div className="face-off" aria-hidden="true">
      <span><CharacterArt character={readCharacter(own)} /></span>
      <b>VS</b>
      {rival === undefined
        ? <span className="unknown"><CharacterArt character={readCharacter(null)} /><i>?</i></span>
        : <span><CharacterArt character={readCharacter(rival)} /></span>}
    </div>
  );
}

/** Everybody in a room that has not started, and a shadow for every free place. */
export function Lineup({ duel }: { duel: Duel }) {
  const players = [duel.me, ...duel.others];
  const free = Math.max(0, duel.size - players.length);
  return (
    <ul className="lineup" aria-label={`${players.length} of ${duel.size} players are here`}>
      {players.map((p, i) => (
        <li key={p?.username ?? i}>
          <span><CharacterArt character={readCharacter(p?.character)} /></span>
          <b>{i ? p?.username ?? 'Deleted player' : 'You'}</b>
        </li>
      ))}
      {Array.from({ length: free }, (_, i) => (
        <li key={`free-${i}`} className="unknown" aria-hidden="true">
          <span><CharacterArt character={readCharacter(null)} /><i>?</i></span>
        </li>
      ))}
    </ul>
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
