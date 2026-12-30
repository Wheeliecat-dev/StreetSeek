import { useContext, useEffect, useMemo, useState } from 'react';
import '../pixel.css';
import { useBackGuard } from '../lib/backGuard';
import { focusAtTop } from '../lib/focus';
import { formatDistance } from '../lib/format';
import { ROUNDS_PER_GAME } from '../lib/gameEngine';
import { LANGUAGE, listed, rich, t } from '../lib/language';
import { pixelChallengeLink, pixelShareText, type PixelChallenge } from '../lib/pixelChallenge';
import { MAX_ROUND_SCORE, rating } from '../lib/scoring';
import { freshest, loadPixel, savePixelGame, saveSeen, saveVisit, type PixelProgress } from '../lib/pixelProgress';
import { readCharacter } from '../lib/character';
import { play } from '../lib/sound';
import { tally } from '../lib/tally';
import { earnedGarments, wearing, type Garment } from '../lib/wardrobe';
import { heardIn } from '../pixel/ambience';
import { bonusOf, MAX_BONUS } from '../pixel/bonus';
import { CITIES, type City, type World } from '../pixel/cities';
import { cityOf, loadWorld, type MapCity } from '../pixel/map.mjs';
import { countryOf, isIn, type Region } from '../pixel/regions';
import { judge, type Judged } from '../pixel/score.mjs';
import type { Country, Settings } from '../types/game';
import { WhoContext } from './AccountMenu';
import { CharacterArt } from './CharacterArt';
import { Confetti, CountUp } from './Flair';
import { GameHeader } from './GameScreen';
import { Logo } from './Logo';
import { PixelChallengePage } from './PixelChallengePage';
import { PixelHome } from './PixelHome';
import { CityResultMap } from './PixelMaps';
import { PixelStreet } from './PixelStreet';
import { Report } from './Report';
import { RoundRings } from './RoundRings';
import { ShareResult } from './ShareResult';
import { SoundButton } from './SoundButton';

interface Props {
  /** What follows "#/pixel-cities/" in the address: somebody's challenge, or nothing. */
  link: string[];
  countries: Map<string, Country>;
  units: Settings['units'];
  /** Tells whether a game is going on, or the home screen shows. */
  onPlaying: (playing: boolean) => void;
  progress: PixelProgress;
  signedIn: boolean;
  /** Called when a guess has been saved, which may have earned a badge. */
  onProgress: () => void;
}

/** One city of a game. */
interface Stop {
  /** New for every visit, so that the same city can start again. */
  key: string;
  city: City;
  result: Result | null;
}
interface Result {
  key: string;
  city: City;
  guess: MapCity;
  answer: MapCity;
  judged: Judged;
  world: World;
  found: string[];
  /** The detective bonus, apart from the points for the city. */
  bonus: number;
  /** The first time that the player got this city right. */
  stamp: boolean;
  /** Clothes that this guess earned. */
  garments: Garment[];
}

const stopAt = (city: City): Stop => ({ key: crypto.randomUUID(), city, result: null });

/** A random city that this game has not shown yet, and if possible no earlier game either. On the dev server, ?city=porto in the address picks the first one. */
function pick(stops: Stop[], region: Region): City {
  if (import.meta.env.DEV && !stops.length) {
    const asked = CITIES.find((c) => c.id === new URLSearchParams(location.search).get('city'));
    if (asked) return asked;
  }
  const options = freshest(CITIES.filter((c) => isIn(c, region) && !stops.some((s) => s.city === c)));
  return options[Math.floor(Math.random() * options.length)];
}

/** The home screen of Pixel Cities and its games. Results are saved in this browser, and from there in the account. */
export default function PixelCitiesPage({ link, countries, units, onPlaying, progress, signedIn, onProgress }: Props) {
  const [region, setRegion] = useState<Region>('all');
  const [stops, setStops] = useState<Stop[]>([]);
  const [upcoming, setUpcoming] = useState<City | null>(null);
  const [over, setOver] = useState(false);
  /** The game of somebody else that this one follows. The answers may be known, so nothing is saved. */
  const [rival, setRival] = useState<PixelChallenge | null>(null);
  /** A city from the collection to walk through again. */
  const [visiting, setVisiting] = useState<City | null>(null);
  const start = (where: Region) => {
    setRegion(where);
    setRival(null);
    setStops([stopAt(pick([], where))]);
    setOver(false);
    tally('start', 'pixel-cities');
  };
  const accept = (challenge: PixelChallenge) => {
    setRival(challenge);
    setStops([stopAt(challenge.cities[0])]);
    setOver(false);
    tally('start', 'pixel-challenge');
    // Quitting leads to the home screen. The back button returns to the challenge.
    location.hash = '#/pixel-cities';
  };
  const quit = () => {
    setStops([]);
    setOver(false);
    setVisiting(null);
    window.scrollTo(0, 0);
  };
  const active = Boolean(visiting) || (stops.length > 0 && !over);
  useEffect(() => {
    onPlaying(active);
    return () => onPlaying(false);
  }, [active, onPlaying]);
  useBackGuard(stops.length > 0 && !over, quit);
  const finish = (result: Result) => {
    const done = stops.map((s, i) => (i === stops.length - 1 ? { ...s, result } : s));
    setStops(done);
    if (done.length >= ROUNDS_PER_GAME) {
      if (!rival) {
        savePixelGame(done.reduce((sum, s) => sum + (s.result?.judged.total ?? 0), 0), done.reduce((sum, s) => sum + (s.result?.bonus ?? 0), 0));
        onProgress();
      }
      tally('finish', rival ? 'pixel-challenge' : 'pixel-cities');
      return;
    }
    if (!rival) onProgress();
    // The next city loads while the player reads the result.
    const next = rival?.cities[done.length] ?? pick(done, region);
    setUpcoming(next);
    next.load().catch(() => {});
  };
  const next = () => {
    if (stops.length >= ROUNDS_PER_GAME) setOver(true);
    else setStops([...stops, stopAt(upcoming ?? pick(stops, region))]);
  };

  const stop = stops.at(-1);
  const results = useMemo(() => stops.flatMap((s) => s.result ?? []), [stops]);
  if (visiting) return <PixelVisit city={visiting} progress={progress} countries={countries} onProgress={onProgress} onQuit={quit} />;
  if (!stop && link[0]) return <PixelChallengePage link={link} onPlay={accept} />;
  if (!stop) return <PixelHome onPlay={start} onVisit={setVisiting} progress={progress} signedIn={signedIn} countries={countries} />;
  if (over) return <PixelFinal results={results} toBeat={rival?.score} countries={countries} units={units} onAgain={() => start(region)} onMenu={quit} />;
  return (
    <div className="game pixel-game">
      <GameHeader what={t('City')} round={stops.length} score={results.reduce((sum, r) => sum + r.judged.total, 0)} />
      <PixelRound
        key={stop.key}
        stop={stop}
        first={stops.length === 1}
        last={stops.length >= ROUNDS_PER_GAME}
        counts={!rival}
        countries={countries}
        units={units}
        onProgress={onProgress}
        onFinish={finish}
        onNext={next}
        onQuit={quit}
      />
    </div>
  );
}

interface RoundProps {
  stop: Stop;
  first: boolean;
  last: boolean;
  /** Whether the guess and the clues go to the collection. */
  counts: boolean;
  countries: Map<string, Country>;
  units: Settings['units'];
  onProgress: () => void;
  onFinish: (result: Result) => void;
  onNext: () => void;
  onQuit: () => void;
}

/** A phone has no keys to walk with. */
const WELCOME = {
  title: t('Where are you?'),
  text: matchMedia('(hover: none) and (pointer: coarse)').matches
    ? t('Drag to look around. Tap the ground to walk. Tap anything that looks like a clue.')
    : t('Drag to look around. Tap the ground to walk, or use W A S D. Tap anything that looks like a clue.'),
};

function PixelRound({ stop, first, last, counts, countries, units, onProgress, onFinish, onNext, onQuit }: RoundProps) {
  const { city, result } = stop;
  const [world, setWorld] = useState<World | null>(null);
  const [found, setFound] = useState<string[]>([]);
  const [guess, setGuess] = useState<MapCity | null>(null);
  /** After the guess the player can walk through the city once more. */
  const [looking, setLooking] = useState(false);

  const submit = async () => {
    if (!world || !guess || result) return;
    const answer = cityOf(await loadWorld(countries), world.ANSWER);
    const judged = judge(guess, answer);
    const before = earnedGarments(loadPixel());
    const stamp = counts && saveVisit(city.id, judged, found, world.CLUES.length);
    const garments = [...earnedGarments(loadPixel())].filter((g) => !before.has(g));
    onFinish({ key: stop.key, city, guess, answer, judged, world, found, bonus: bonusOf(found.length, world.CLUES.length), stamp, garments });
  };

  return (
    <PixelStreet
      city={city}
      countries={countries}
      paused={Boolean(result) && !looking}
      hint={first ? WELCOME : undefined}
      guessing={result ? undefined : { guess, onChange: setGuess, onSubmit: () => void submit() }}
      onOpen={(opened) => {
        setWorld(opened);
        play('start');
      }}
      // The points and the notebook of the round stay as they were at the guess. Later finds go to the collection.
      onFound={(all, { CLUES }) => {
        if (!result) return setFound(all);
        if (!counts) return;
        saveSeen(city.id, all, CLUES.length);
        onProgress();
      }}
      onQuit={onQuit}
    >
      {result && looking && <button className="btn light pixel-return" onClick={() => setLooking(false)}>{t('Back to the result')}</button>}
      {result && !looking && (
        <PixelResults result={result} last={last} countries={countries} units={units} onLook={() => setLooking(true)} onNext={onNext} />
      )}
    </PixelStreet>
  );
}

/** A walk through a city from the collection, to find the clues that were missed. There is nothing to guess. */
function PixelVisit({ city, progress, countries, onProgress, onQuit }: { city: City; onQuit: () => void } & Pick<Props, 'progress' | 'countries' | 'onProgress'>) {
  const [{ seen, clues, of }] = useState(() => ({ seen: [], ...progress.cities[city.id] }));
  const country = countries.get(countryOf(city) ?? '')?.name;
  const missing = of - seen.length;
  const hint = {
    title: t('Back in {city}', { city: city.name }),
    text: !missing ? t('You found every clue here. Enjoy the walk.')
      : seen.length ? t('{missing} {missing|clue|clues} left to find.', { missing })
      : clues ? t('Your notebook starts empty here, because it did not keep earlier clues. From now on it does.')
      : t('There are {of} clues to find.', { of }),
  };
  return (
    <div className="game pixel-game">
      <header className="game-header">
        <button className="btn" onClick={onQuit}>{t('Back')}</button>
        <dl><div><dt>{country}</dt><dd>{city.name}</dd></div></dl>
        <SoundButton />
      </header>
      <PixelStreet
        city={city} countries={countries} known={seen} hint={hint} explain onQuit={onQuit}
        onFound={(all, { CLUES }) => {
          saveSeen(city.id, all, CLUES.length);
          onProgress();
          if (all.length === CLUES.length) play('win');
        }}
      />
    </div>
  );
}

interface ResultsProps {
  result: Result;
  last: boolean;
  countries: Map<string, Country>;
  units: Settings['units'];
  onLook: () => void;
  onNext: () => void;
}

/** Ready for the Enter key. The list of clues makes the page long, so it must not scroll there. */
const focusFirst = (button: HTMLButtonElement | null) => button?.focus({ preventScroll: true });

function PixelResults({ result, last, countries, units, onLook, onNext }: ResultsProps) {
  const { city, guess, answer, judged, world, found, bonus, stamp, garments } = result;
  const model = readCharacter(useContext(WhoContext)?.player.profile?.character);
  const { right, near, total, land, close } = judged;
  const rounds = useMemo(() => [result], [result]);
  const distance = formatDistance(judged.km ?? 0, units);
  const headline = right ? t('Right city.') : near === 'same' ? t('Right country.') : near === 'neighbour' ? t('One country off.') : t('{distance} off.', { distance });
  const place = (city: MapCity) => `${city.n}, ${countries.get(city.c)?.name ?? city.c}`;

  useEffect(() => play(right ? 'great' : near !== 'none' ? 'good' : 'miss'), [right, near]);

  return (
    <div className="results">
      <CityResultMap rounds={rounds} countries={countries} besidePanel />
      {right && <Confetti />}
      <section className="reveal" aria-live="polite">
        <div className="reveal-score">
          <h2>{headline}</h2>
          <p className="score"><CountUp to={total} /></p>
          {stamp && <p>{t('New stamp for your collection.')}</p>}
          {!right && <p>{land > 0
            ? near === 'same'
              ? t('{land} for the right country, {close} for being {distance} away.', { land, close, distance })
              : t('{land} for a neighbouring country, {close} for being {distance} away.', { land, close, distance })
            : t('{close} for being {distance} away.', { close, distance })}</p>}
          <p className="pixel-bonus">{rich('<0>+{bonus}</0> detective bonus, for {found} of {clues} clues', { bonus, found: found.length, clues: world.CLUES.length }, <b />)}</p>
        </div>
        <div className="reveal-body">
          <dl>
            <div><dt>{rich('<0/>The city', {}, <i className="key key-actual" />)}</dt><dd>{place(answer)}</dd></div>
            <div><dt>{rich('<0/>Your guess', {}, <i className="key key-guess" />)}</dt><dd>{place(guess)}</dd></div>
          </dl>
          <div className="row">
            <button className="btn primary" ref={focusFirst} onClick={onNext}>{last ? t('See results') : t('Next city')}</button>
            <button className="btn" onClick={onLook}>{t('Look around')}</button>
          </div>
          {garments.length > 0 && (
            <section className="new-garments">
              <h3>{t('New for your wardrobe')}</h3>
              <ul>
                {garments.map((g) => <li key={g.name}><CharacterArt character={wearing(model, g)} head={g.part === 'hat'} /><b>{t(g.name)}</b></li>)}
              </ul>
            </section>
          )}
          <section className="clue-list">
            <h3>{t('What the clues meant')}</h3>
            <p className="dim">{t('You found {found} of {clues}. All of them give a bonus of {maxBonus}, which stays apart from your score.', { found: found.length, clues: world.CLUES.length, maxBonus: MAX_BONUS })}</p>
            <ul>
              {world.CLUES.map((c) => (
                <li key={c.id} className={found.includes(c.id) ? undefined : 'missed'}>
                  <b>{c.name}{!found.includes(c.id) && <small>{t(' missed')}</small>}</b>{c.tell}
                </li>
              ))}
            </ul>
            <p className="dim">{t('You could also hear {sounds}.', { sounds: listed(heardIn(city.id).map((sound) => t(sound))) })}</p>
          </section>
        </div>
      </section>
    </div>
  );
}

interface FinalProps {
  results: Result[];
  /** The score of whoever sent the challenge. */
  toBeat?: number;
  countries: Map<string, Country>;
  units: Settings['units'];
  onAgain: () => void;
  onMenu: () => void;
}

function PixelFinal({ results, toBeat, countries, units, onAgain, onMenu }: FinalProps) {
  const score = results.reduce((sum, r) => sum + r.judged.total, 0);
  const max = ROUNDS_PER_GAME * MAX_ROUND_SCORE;
  const lead = toBeat === undefined ? 0 : score - toBeat;
  const celebrate = lead > 0 || score >= max * 0.6;
  const found = results.reduce((sum, r) => sum + r.found.length, 0);
  const bonus = results.reduce((sum, r) => sum + r.bonus, 0);
  const all = results.reduce((sum, r) => sum + r.world.CLUES.length, 0);
  useEffect(() => play(celebrate ? 'win' : 'finish'), [celebrate]);

  return (
    <div className="final">
      <CityResultMap rounds={results} countries={countries} />
      {celebrate && <Confetti />}
      <section className="final-panel">
        <h1>{t('That’s your five.')}</h1>
        <div className="score-card">
          <Logo />
          <p className="score"><CountUp to={score} ms={1100} /></p>
          <RoundRings rounds={results.map((r) => ({ locationId: r.key, countryCorrect: r.judged.right }))} />
          <p>{t('of {max}. {score}.', { max, score: rating(score, max) })}</p>
          <p className="pixel-bonus">{rich('<0>+{bonus}</0> detective bonus, for {found} of {all} clues', { bonus, found, all }, <b />)}</p>
          <p className="mode-name">{t('Pixel Cities')}</p>
          {toBeat !== undefined && (
            <p className="verdict">
              {lead > 0 ? t('You beat {toBeat} by {lead}.', { toBeat, lead })
                : lead < 0 ? t('{value} short of {toBeat}.', { value: -lead, toBeat })
                  : t('A draw at {score}.', { score })}
            </p>
          )}
        </div>
        <ol className="breakdown">
          {results.map(({ key, answer, judged }) => (
            <li key={key}>
              <span>{answer.n}</span>
              <span className="dim">{judged.right ? t('Right city') : formatDistance(judged.km ?? 0, units)}</span>
              <b>{judged.total.toLocaleString(LANGUAGE)}</b>
            </li>
          ))}
        </ol>
        <div className="row">
          <button className="btn primary" ref={focusAtTop} onClick={onAgain}>{t('Play again')}</button>
          <button className="btn" onClick={onMenu}>{t('Back')}</button>
        </div>
        <ShareResult text={pixelShareText(results.map((r) => r.judged.total), found, all)} url={pixelChallengeLink(results.map((r) => r.city), score)} />
        <Report />
      </section>
    </div>
  );
}
