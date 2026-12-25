import { useContext, type ReactNode } from 'react';
import { readCharacter } from '../lib/character';
import type { Duel, Outcome } from '../lib/duel';
import { landingFor } from '../lib/landing';
import { rich, t } from '../lib/language';
import { useRoute } from '../lib/route';
import { About } from './About';
import { AccountMenu, WhoContext } from './AccountMenu';
import { CharacterArt } from './CharacterArt';
import { LanguageSelect } from './LanguageSelect';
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
          {rich('<0/>Home', {}, <svg viewBox="0 0 24 24" aria-hidden="true"><path className="line" d="M14 5l-7 7 7 7" /></svg>)}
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
      <footer className="page-footer"><a href="/privacy.html">{t('Privacy')}</a><Report /><LanguageSelect /></footer>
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
    <ul className="lineup" aria-label={t('{players} of {duel} players are here', { players: players.length, duel: duel.size })}>
      {players.map((p, i) => (
        <li key={p?.username ?? i}>
          <span><CharacterArt character={readCharacter(p?.character)} /></span>
          <b>{i ? p?.username ?? t('Deleted player') : t('You')}</b>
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

const WORDS: Record<Outcome, string> = { won: t('won'), lost: t('lost'), draw: t('drawn') };
const LAST = 5;

/** The last five results, newest first. Matches not played yet stay empty. */
export function RecentForm({ results }: { results: Outcome[] }) {
  const shown = results.slice(0, LAST);
  const label = shown.length ? t('Last matches, newest first: {value}', { value: shown.map((r) => WORDS[r]).join(', ') }) : t('No ranked matches yet');
  return (
    <span className="recent-form" role="img" aria-label={label}>
      {Array.from({ length: LAST }, (_, i) => <i key={i} className={shown[i]}>{shown[i] && WORDS[shown[i]][0].toUpperCase()}</i>)}
    </span>
  );
}
