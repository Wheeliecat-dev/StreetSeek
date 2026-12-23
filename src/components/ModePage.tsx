import type { Landing } from '../lib/landing';
import { Page } from './Page';

/** Opens one game mode, for people who come from a search engine. */
export function ModePage({ landing, busy, onPlay }: { landing: Landing; busy: boolean; onPlay: () => void }) {
  return (
    <Page title={landing.name}>
      <p className="lede">{landing.description}</p>
      <button className="btn primary challenge-play" disabled={busy} onClick={onPlay}>Play</button>
    </Page>
  );
}
