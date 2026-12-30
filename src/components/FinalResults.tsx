import { useEffect } from 'react';
import { MAX_SCORE, challengeLink, inARow, shareText } from '../lib/challenge';
import { gameScore, modeInfo } from '../lib/gameEngine';
import { dailyLink, dayName } from '../lib/daily';
import { focusAtTop } from '../lib/focus';
import { formatDistance, placeName } from '../lib/format';
import { LANGUAGE, t } from '../lib/language';
import { MAX_ROUND_SCORE, rating } from '../lib/scoring';
import { play } from '../lib/sound';
import type { Country, Game, Settings } from '../types/game';
import { Donate } from './Donate';
import { Confetti, CountUp, TramRide } from './Flair';
import { Logo } from './Logo';
import { Report } from './Report';
import { ResultMap } from './ResultMap';
import { RoundRings } from './RoundRings';
import { ShareResult } from './ShareResult';
import { SignInNote } from './SignInNote';

interface Props {
  game: Game;
  countries: Map<string, Country>;
  units: Settings['units'];
  record: boolean;
  onAgain: () => void;
  onMenu: () => void;
  /** Closes the results, for a link to another page. */
  onLeave: () => void;
}

export function FinalResults({ game, countries, units, record, onAgain, onMenu, onLeave }: Props) {
  const { streak } = modeInfo(game.config.mode);
  const score = gameScore(game);
  const max = MAX_SCORE;
  const { toBeat, daily } = game;
  const lead = toBeat === undefined ? 0 : score - toBeat;
  const modeName = (game.config.country && countries.get(game.config.country)?.name) || modeInfo(game.config.mode).name;
  const distance = game.rounds.reduce((sum, r) => sum + (r.distanceKm ?? 0), 0);
  const celebrate = record || lead > 0 || (!streak && score >= max * 0.6);

  useEffect(() => play(celebrate ? 'win' : 'finish'), [celebrate]);

  return (
    <div className="final">
      <ResultMap rounds={game.rounds} />
      {celebrate && <Confetti />}
      <section className="final-panel">
        <h1>{streak ? t('That’s your streak.') : t('That’s your five.')}</h1>
        <div className="score-card">
          <Logo />
          <p className="score"><CountUp to={score} ms={1100} /></p>
          <RoundRings rounds={game.config.mode === 'country'
            ? game.rounds.map((r) => ({ ...r, countryCorrect: (r.score ?? 0) >= MAX_ROUND_SCORE / 2 })) : game.rounds} />
          <p>
            {streak
              ? inARow(streak, score)
              : `${t('of {maxScore}', { maxScore: max })}. ${rating(score, max)}.`}
          </p>
          <p className="mode-name">
            {daily ? t('Daily challenge, {daily}', { daily: dayName(daily) }) : modeName}
            {record && <mark>{t('New personal best')}</mark>}
          </p>
          {toBeat !== undefined && (
            <p className="verdict">
              {lead > 0 ? t('You beat {toBeat} by {lead}.', { toBeat, lead })
                : lead < 0 ? t('{value} short of {toBeat}.', { value: -lead, toBeat })
                  : t('A draw at {score}.', { score })}
            </p>
          )}
          <TramRide />
        </div>
        <ol className="breakdown">
          {game.rounds.map((round) => (
            <li key={round.locationId}>
              <span>{placeName(round.location!, countries)}</span>
              {streak
                ? <b>{round.correct ? t('Right') : t('Wrong')}</b>
                : <><span className="dim">{round.distanceKm === null ? t('No guess') : formatDistance(round.distanceKm, units)}</span><b>{(round.score ?? 0).toLocaleString(LANGUAGE)}</b></>}
            </li>
          ))}
        </ol>
        {!streak && <p className="dim">{t('Total distance: {distance}', { distance: formatDistance(distance, units) })}</p>}
        <div className="row">
          {daily
            ? <button className="btn primary" ref={focusAtTop} onClick={onLeave}>{t('See today’s ranking')}</button>
            : <button className="btn primary" ref={focusAtTop} onClick={onAgain}>{t('Play again')}</button>}
          <button className="btn" onClick={onMenu}>{t('Back to menu')}</button>
        </div>
        {toBeat === undefined
          ? <SignInNote action={t('Sign in to save your results')} onLeave={onLeave}>{t('This result is only kept in this browser.')}</SignInNote>
          : <SignInNote action={t('Sign in to play with your friends')} href="#/duel" onLeave={onLeave}>{t('In a duel you play the same streets at the same time.')}</SignInNote>}
        <ShareResult text={shareText(game, modeName)} url={daily ? dailyLink() : challengeLink(game)} />
        <Donate />
        <Report />
      </section>
    </div>
  );
}
