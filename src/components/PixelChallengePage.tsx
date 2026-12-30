import { LANGUAGE, t } from '../lib/language';
import { readPixelChallenge, type PixelChallenge } from '../lib/pixelChallenge';
import { Page } from './Page';

interface Props {
  /** What follows "#/pixel-cities/" in the link. */
  link: string[];
  onPlay: (challenge: PixelChallenge) => void;
}

/** Where the link under somebody's result in Pixel Cities leads. */
export function PixelChallengePage({ link, onPlay }: Props) {
  const challenge = readPixelChallenge(link);
  if (!challenge) {
    return (
      <Page title={t('This challenge does not work')}>
        <p className="lede">{t('The link is incomplete, or one of its places is no longer in the game.')}</p>
        <a className="btn primary challenge-play" href="#/pixel-cities">{t('Play another game')}</a>
      </Page>
    );
  }
  return (
    <Page title={t('Can you beat this?')}>
      <section className="score-card challenge">
        <p>{t('Score to beat')}</p>
        <p className="score">{challenge.score.toLocaleString(LANGUAGE)}</p>
        <p className="mode-name">{t('Pixel Cities')}</p>
      </section>
      <p className="lede">{t('You get the same five pixel cities in the same order. Walk around, find the clues, and pick each city on the map.')}</p>
      <button className="btn primary challenge-play" onClick={() => onPlay(challenge)}>{t('Play')}</button>
      <p className="dim challenge-note">{t('Free, no account needed. Challenges do not count for stamps, clothes or badges.')}</p>
    </Page>
  );
}
