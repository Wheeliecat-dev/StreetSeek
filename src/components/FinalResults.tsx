import { useEffect } from 'react';
import { MAX_SCORE, challengeLink, shareText } from '../lib/challenge';
import { gameScore, modeInfo } from '../lib/gameEngine';
import { dailyLink, dayName } from '../lib/daily';
import { formatDistance, placeName } from '../lib/format';
import { rating } from '../lib/scoring';
import { play } from '../lib/sound';
import type { Country, Game, Settings } from '../types/game';
import { Donate } from './Donate';
import { Confetti, CountUp, TramRide } from './Flair';
import { Logo } from './Logo';
import { ResultMap } from './ResultMap';
import { RoundRings } from './RoundRings';
import { ShareResult } from './ShareResult';

interface Props {
  game: Game;
  countries: Map<string, Country>;
  units: Settings['units'];
  record: boolean;
  onAgain: () => void;
  onMenu: () => void;
}

export function FinalResults({ game, countries, units, record, onAgain, onMenu }: Props) {
  const { streak } = modeInfo(game.config.mode);
  const score = gameScore(game);
  const [one, many] = { country: ['country', 'countries'], continent: ['continent', 'continents'], distance: ['street', 'streets'] }[streak ?? 'country'];
  const unit = score === 1 ? one : many;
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
        <h1>{streak ? 'That’s your streak.' : 'That’s your five.'}</h1>
        <div className="score-card">
          <Logo />
          <p className="score"><CountUp to={score} ms={1100} /></p>
          <RoundRings rounds={game.rounds} />
          <p>
            {streak
              ? `${unit} in a row`
              : `of ${max.toLocaleString('en')}. ${rating(score, max)}.`}
          </p>
          <p className="mode-name">
            {daily ? `Daily challenge, ${dayName(daily)}` : modeName}
            {record && <mark>New personal best</mark>}
          </p>
          {toBeat !== undefined && (
            <p className="verdict">
              {lead > 0 ? `You beat ${toBeat.toLocaleString('en')} by ${lead.toLocaleString('en')}.`
                : lead < 0 ? `${(-lead).toLocaleString('en')} short of ${toBeat.toLocaleString('en')}.`
                  : `A draw at ${score.toLocaleString('en')}.`}
            </p>
          )}
          <TramRide />
        </div>
        <ol className="breakdown">
          {game.rounds.map((round) => (
            <li key={round.locationId}>
              <span>{placeName(round.location!, countries)}</span>
              {streak
                ? <b>{round.correct ? 'Right' : 'Wrong'}</b>
                : <><span className="dim">{round.distanceKm === null ? 'No guess' : formatDistance(round.distanceKm, units)}</span><b>{(round.score ?? 0).toLocaleString('en')}</b></>}
            </li>
          ))}
        </ol>
        {!streak && <p className="dim">Total distance: {formatDistance(distance, units)}</p>}
        <div className="row">
          {daily
            ? <button className="btn primary" autoFocus onClick={onMenu}>See today’s ranking</button>
            : <button className="btn primary" autoFocus onClick={onAgain}>Play again</button>}
          <button className="btn" onClick={() => { if (daily) location.hash = '#/'; onMenu(); }}>Back to menu</button>
        </div>
        <ShareResult text={shareText(game, modeName, unit)} url={daily ? dailyLink() : challengeLink(game)} />
        <Donate />
      </section>
    </div>
  );
}
