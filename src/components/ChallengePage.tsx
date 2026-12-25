import { useEffect, useState } from 'react';
import { readChallenge, type Challenge } from '../lib/challenge';
import { loadVideoPlaces } from '../lib/data';
import { modeInfo } from '../lib/gameEngine';
import { LANGUAGE, t } from '../lib/language';
import type { GameData } from '../types/game';
import { Page } from './Page';

interface Props {
  /** What follows "#/play/" in the link. */
  link: string[];
  data: GameData;
  busy: boolean;
  onPlay: (challenge: Challenge, data: GameData) => void;
}

/** Where the link under somebody's result leads. */
export function ChallengePage({ link, data, busy, onPlay }: Props) {
  const { video } = modeInfo(link[0] as Challenge['config']['mode']);
  const [places, setPlaces] = useState<GameData | null>(video ? null : data);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    if (!video) return;
    let current = true;
    loadVideoPlaces().then(
      (locations) => current && setPlaces({ ...data, locations }),
      (e: Error) => current && setProblem(e.message),
    );
    return () => { current = false; };
  }, [video, data]);

  if (problem) return <Page title={t('Challenge')}><p role="alert">{problem}</p></Page>;
  if (!places) return <Page title={t('Challenge')}><p role="status">{t('Loading the challenge')}</p></Page>;

  const challenge = readChallenge(link, places);
  if (!challenge) {
    return (
      <Page title={t('This challenge does not work')}>
        <p className="lede">{t('The link is incomplete, or one of its places is no longer in the game.')}</p>
        <a className="btn primary challenge-play" href="#/">{t('Play another game')}</a>
      </Page>
    );
  }

  const { config, score } = challenge;
  const mode = modeInfo(config.mode);
  return (
    <Page title={t('Can you beat this?')}>
      <section className="score-card challenge">
        <p>{mode.streak ? t('Streak to beat') : t('Score to beat')}</p>
        <p className="score">{score.toLocaleString(LANGUAGE)}</p>
        <p className="mode-name">{config.country ? data.countries.get(config.country)?.name : mode.name}</p>
      </section>
      <p className="lede">
        {t('You get the same places in the same order. Look around, then put your pin where you think you are.')}
      </p>
      <button className="btn primary challenge-play" disabled={busy} onClick={() => onPlay(challenge, places)}>{t('Play')}</button>
      <p className="dim challenge-note">{t('Free, no account needed. Challenges do not count for statistics or badges.')}</p>
    </Page>
  );
}
