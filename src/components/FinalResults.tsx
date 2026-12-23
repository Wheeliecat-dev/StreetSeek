import { useEffect } from 'react';
import { ROUNDS_PER_GAME, gameScore, modeInfo } from '../lib/gameEngine';
import { formatDistance, placeName } from '../lib/format';
import { MAX_ROUND_SCORE, rating } from '../lib/scoring';
import { play } from '../lib/sound';
import type { Country, Game, Settings } from '../types/game';
import { Confetti, CountUp, TramRide } from './Flair';
import { Logo } from './Logo';
import { ResultMap } from './ResultMap';
import { RoundRings } from './RoundRings';

/** The donation page. Without one there is no link. */
const DONATE_URL = import.meta.env.VITE_DONATE_URL;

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
  const max = ROUNDS_PER_GAME * MAX_ROUND_SCORE;
  const distance = game.rounds.reduce((sum, r) => sum + (r.distanceKm ?? 0), 0);
  const celebrate = record || (!streak && score >= max * 0.6);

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
            {game.config.country ? countries.get(game.config.country)?.name : modeInfo(game.config.mode).name}
            {record && <mark>New personal best</mark>}
          </p>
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
          <button className="btn primary" autoFocus onClick={onAgain}>Play again</button>
          <button className="btn" onClick={onMenu}>Back to menu</button>
        </div>
        {DONATE_URL && (
          <p className="donate dim">
            Enjoying StreetSeek? <a href={DONATE_URL} target="_blank" rel="noreferrer">Buy me a coffee</a>
          </p>
        )}
      </section>
    </div>
  );
}
