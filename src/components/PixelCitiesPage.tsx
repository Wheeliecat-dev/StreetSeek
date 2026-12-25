import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import '../pixel.css';
import { formatDistance } from '../lib/format';
import { ROUNDS_PER_GAME } from '../lib/gameEngine';
import { MAX_ROUND_SCORE, rating } from '../lib/scoring';
import { freshest, loadPixel, savePixelGame, saveVisit, type PixelProgress } from '../lib/pixelProgress';
import { readCharacter } from '../lib/character';
import { play } from '../lib/sound';
import { tally } from '../lib/tally';
import { earnedGarments, wearing, type Garment } from '../lib/wardrobe';
import { CITIES, type City, type Clue, type World } from '../pixel/cities';
import { openStreet, type Street } from '../pixel/engine';
import { cityOf, loadWorld, pixelMap, type MapCity, type PixelMap } from '../pixel/map.mjs';
import { isIn, type Region } from '../pixel/regions';
import { judge, type Judged } from '../pixel/score.mjs';
import type { Country, Settings } from '../types/game';
import { WhoContext } from './AccountMenu';
import { CharacterArt } from './CharacterArt';
import { Confetti, CountUp } from './Flair';
import { GameHeader } from './GameScreen';
import { GuessFrame } from './GuessMap';
import { Logo } from './Logo';
import { PixelHome } from './PixelHome';
import { Report } from './Report';
import { RoundRings } from './RoundRings';
import { ViewControls } from './ViewControls';

interface Props {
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
  guess: MapCity;
  answer: MapCity;
  judged: Judged;
  world: World;
  found: string[];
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
export default function PixelCitiesPage({ countries, units, onPlaying, progress, signedIn, onProgress }: Props) {
  const [region, setRegion] = useState<Region>('all');
  const [stops, setStops] = useState<Stop[]>([]);
  const [upcoming, setUpcoming] = useState<City | null>(null);
  const [over, setOver] = useState(false);
  const start = (where: Region) => {
    setRegion(where);
    setStops([stopAt(pick([], where))]);
    setOver(false);
    tally('start', 'pixel-cities');
  };
  const quit = () => {
    setStops([]);
    setOver(false);
  };
  const active = stops.length > 0 && !over;
  useEffect(() => {
    onPlaying(active);
    return () => onPlaying(false);
  }, [active, onPlaying]);
  const finish = (result: Result) => {
    const done = stops.map((s, i) => (i === stops.length - 1 ? { ...s, result } : s));
    setStops(done);
    if (done.length >= ROUNDS_PER_GAME) {
      savePixelGame(done.reduce((sum, s) => sum + (s.result?.judged.total ?? 0), 0));
      onProgress();
      tally('finish', 'pixel-cities');
      return;
    }
    onProgress();
    // The next city loads while the player reads the result.
    const next = pick(done, region);
    setUpcoming(next);
    next.load().catch(() => {});
  };
  const next = () => {
    if (stops.length >= ROUNDS_PER_GAME) setOver(true);
    else setStops([...stops, stopAt(upcoming ?? pick(stops, region))]);
  };

  const stop = stops.at(-1);
  const results = useMemo(() => stops.flatMap((s) => s.result ?? []), [stops]);
  if (!stop) return <PixelHome onPlay={start} progress={progress} signedIn={signedIn} countries={countries} />;
  if (over) return <PixelFinal results={results} countries={countries} units={units} onAgain={() => start(region)} onMenu={quit} />;
  return (
    <div className="game pixel-game">
      <GameHeader what="City" round={stops.length} score={results.reduce((sum, r) => sum + r.judged.total, 0)} onQuit={quit} />
      <PixelRound
        key={stop.key}
        stop={stop}
        first={stops.length === 1}
        last={stops.length >= ROUNDS_PER_GAME}
        countries={countries}
        units={units}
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
  countries: Map<string, Country>;
  units: Settings['units'];
  onFinish: (result: Result) => void;
  onNext: () => void;
  onQuit: () => void;
}

function PixelRound({ stop, first, last, countries, units, onFinish, onNext, onQuit }: RoundProps) {
  const { city, result } = stop;
  const container = useRef<HTMLDivElement>(null);
  const street = useRef<Street>(null);
  const [world, setWorld] = useState<World | null>(null);
  const [error, setError] = useState('');
  const [found, setFound] = useState<string[]>([]);
  const [guess, setGuess] = useState<MapCity | null>(null);
  const [away, setAway] = useState(false);
  const [notice, setNotice] = useState<{ title: string; text: string } | null>(null);
  const [ring, setRing] = useState<{ x: number; y: number; id: string } | null>(null);
  /** After the guess the player can walk through the city once more. */
  const [looking, setLooking] = useState(false);
  const paused = Boolean(result) && !looking;
  const timer = useRef(0);

  const tell = useCallback((title: string, text: string, ms = 4500) => {
    setNotice({ title, text });
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice(null), ms);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    let gone = false;
    city.load().then(
      (loaded) => { if (!gone) setWorld(loaded); },
      () => { if (!gone) setError('The city could not be loaded. You may be offline, or the site was just updated.'); },
    );
    return () => { gone = true; };
  }, [city]);

  useEffect(() => {
    if (!world) return;
    const collected: string[] = [];
    try {
      const opened = openStreet(container.current!, world, {
        onFound: (clue, x, y) => {
          collected.push(clue.id);
          setFound([...collected]);
          setRing({ x, y, id: clue.id });
          play('start');
          tell(`${clue.name}, clue ${collected.length} of ${world.CLUES.length}`, clue.see, 6000);
        },
        onNotice: tell,
        onAway: setAway,
        onLost: () => setError('The browser stopped drawing the street.'),
      });
      street.current = opened;
      play('start');
      if (first) tell('Where are you?', 'Drag to look around. Tap the ground to walk, or use W A S D. Tap anything that looks like a clue.', 9000);
      return () => {
        street.current = null;
        opened.destroy();
      };
    } catch (e) {
      setError(`${(e as Error).message}, so it cannot show the street.`);
      return undefined;
    }
    // A round shows one city. Being the first round does not change during it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world, city, tell]);

  useEffect(() => street.current?.pause(paused), [paused, world]);

  const submit = async () => {
    if (!world || !guess || result) return;
    const answer = cityOf(await loadWorld(countries), world.ANSWER);
    setNotice(null);
    const judged = judge(guess, answer);
    const before = earnedGarments(loadPixel());
    const stamp = saveVisit(city.id, judged, found.length, world.CLUES.length);
    const garments = [...earnedGarments(loadPixel())].filter((g) => !before.has(g));
    onFinish({ key: stop.key, guess, answer, judged, world, found, stamp, garments });
  };

  if (error) {
    return (
      <div className="message">
        <h2>The street is not showing</h2>
        <p>{error}</p>
        <div className="row">
          <button className="btn primary" onClick={() => location.reload()}>Reload</button>
          <button className="btn" onClick={onQuit}>Back</button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div ref={container} className="panorama can-pan" role="img" aria-label="A street in a pixel city" />
      {!world && <div className="loader" role="status"><i />Walking to the next city</div>}
      {world && !paused && (
        <>
          {ring && <i key={ring.id} className="pixel-ring" style={{ left: ring.x, top: ring.y }} />}
          <ViewControls
            canPan
            onZoomIn={() => street.current?.zoomBy(1.6)}
            onZoomOut={() => street.current?.zoomBy(1 / 1.6)}
            onReturn={away ? () => street.current?.returnToStart() : undefined}
          />
          <Notebook clues={world.CLUES} found={found} />
        </>
      )}
      <p className={`pixel-notice ${notice && !paused ? '' : 'off'}`} role="status">
        {notice && <>{notice.title && <b>{notice.title}</b>}{notice.text}</>}
      </p>
      {world && !result && <CityMap countries={countries} guess={guess} onChange={setGuess} onHint={tell} onSubmit={() => void submit()} />}
      {result && looking && <button className="btn light pixel-return" onClick={() => setLooking(false)}>Back to the result</button>}
      {result && !looking && (
        <PixelResults result={result} last={last} countries={countries} units={units} onLook={() => setLooking(true)} onNext={onNext} />
      )}
    </>
  );
}

function Notebook({ clues, found }: { clues: Clue[]; found: string[] }) {
  const [open, setOpen] = useState(false);
  const notes = found.flatMap((id) => clues.find((c) => c.id === id) ?? []);
  return (
    <div className="notebook">
      {open && (
        <section aria-label="Notebook">
          <h2>Notebook</h2>
          {notes.length
            ? <ol>{notes.map((c) => <li key={c.id}><b>{c.name}</b>{c.see}</li>)}</ol>
            : <p>Empty. Tap anything in the street that looks like a clue.</p>}
        </section>
      )}
      <button className="btn" aria-expanded={open} onClick={() => setOpen(!open)}>Clues <b>{found.length}/{clues.length}</b></button>
    </div>
  );
}

interface MapEvents {
  onReady?: (map: PixelMap) => void;
  onPick?: (city: MapCity | null, map: PixelMap) => void;
  onFail?: () => void;
}

/** Puts a pixel map in the container as soon as it has loaded. Returns what removes it. */
function mountMap(container: HTMLElement, countries: Map<string, Country>, { onReady, onPick, onFail }: MapEvents) {
  let gone = false;
  let shown: PixelMap | null = null;
  // Loading first, so that a container that is gone by then never gets a map.
  loadWorld(countries).then(async () => {
    if (gone) return;
    // Its own box: in development React mounts twice, and Leaflet wants an empty one.
    const box = document.createElement('div');
    box.className = 'map pixel-map';
    container.replaceChildren(box);
    const map = await pixelMap(box, countries, onPick && { pick: (city) => shown && onPick(city, shown) });
    if (gone) return map.remove();
    shown = map;
    onReady?.(map);
  }).catch(() => { if (!gone) onFail?.(); });
  return () => {
    gone = true;
    shown?.remove();
  };
}

interface CityMapProps {
  countries: Map<string, Country>;
  guess: MapCity | null;
  onChange: (city: MapCity) => void;
  onHint: (title: string, text: string) => void;
  onSubmit: () => void;
}

/** The guessing map: a click picks a whole city. */
function CityMap({ countries, guess, onChange, onHint, onSubmit }: CityMapProps) {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => mountMap(container.current!, countries, {
    onFail: () => onHint('', 'The map could not be loaded. Reload the page to try again.'),
    onPick: (city, map) => {
      if (!city) return onHint('', 'No city there. Zoom in to see more cities.');
      play('pin');
      map.choose(city);
      onChange(city);
    },
  }), [countries, onChange, onHint]);
  return <GuessFrame container={container} ready={Boolean(guess)} label={guess ? `Lock in ${guess.n}` : 'Pick a city'} onSubmit={onSubmit} />;
}

/** Shows guesses, right cities and the lines between them. */
function CityResultMap({ rounds, countries, besidePanel }: { rounds: Result[]; countries: Map<string, Country>; besidePanel?: boolean }) {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => mountMap(container.current!, countries, {
    onReady: ({ map, results }) => {
      map.zoomControl.setPosition('bottomright');
      results(rounds);
      if (!besidePanel) return;
      // Clear of the panel over the left side, or on a phone of the header. Lines go the short way round the world.
      const corner: [number, number] = matchMedia('(min-width: 761px)').matches ? [Math.min(480, innerWidth - 420) + 50, 80] : [50, 130];
      const points = rounds.flatMap(({ guess, answer }) => [
        answer.at,
        [guess.at[0], guess.at[1] + Math.round((answer.at[1] - guess.at[1]) / 360) * 360] as [number, number],
      ]);
      map.fitBounds(points, {
        paddingTopLeft: corner, paddingBottomRight: [50, 50], maxZoom: map.getZoom(), animate: false,
      });
    },
  }), [rounds, countries, besidePanel]);
  return <div ref={container} className="map" />;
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
  const { guess, answer, judged, world, found, stamp, garments } = result;
  const model = readCharacter(useContext(WhoContext)?.player.profile?.character);
  const { right, near, total, land, close } = judged;
  const rounds = useMemo(() => [result], [result]);
  const distance = formatDistance(judged.km ?? 0, units);
  const headline = right ? 'Right city.' : near === 'same' ? 'Right country.' : near === 'neighbour' ? 'One country off.' : `${distance} off.`;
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
          {stamp && <p>New stamp for your collection.</p>}
          {!right && <p>{land > 0 && `${land.toLocaleString('en')} for ${near === 'same' ? 'the right country' : 'a neighbouring country'}, `}{close.toLocaleString('en')} for being {distance} away.</p>}
        </div>
        <div className="reveal-body">
          <dl>
            <div><dt><i className="key key-actual" />The city</dt><dd>{place(answer)}</dd></div>
            <div><dt><i className="key key-guess" />Your guess</dt><dd>{place(guess)}</dd></div>
          </dl>
          <div className="row">
            <button className="btn primary" ref={focusFirst} onClick={onNext}>{last ? 'See results' : 'Next city'}</button>
            <button className="btn" onClick={onLook}>Look around</button>
          </div>
          {garments.length > 0 && (
            <section className="new-garments">
              <h3>New for your wardrobe</h3>
              <ul>
                {garments.map((g) => <li key={g.name}><CharacterArt character={wearing(model, g)} head={g.part === 'hat'} /><b>{g.name}</b></li>)}
              </ul>
            </section>
          )}
          <section className="clue-list">
            <h3>What the clues meant</h3>
            <p className="dim">You found {found.length} of {world.CLUES.length}.</p>
            <ul>
              {world.CLUES.map((c) => (
                <li key={c.id} className={found.includes(c.id) ? undefined : 'missed'}>
                  <b>{c.name}{!found.includes(c.id) && <small> missed</small>}</b>{c.tell}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </section>
    </div>
  );
}

interface FinalProps {
  results: Result[];
  countries: Map<string, Country>;
  units: Settings['units'];
  onAgain: () => void;
  onMenu: () => void;
}

function PixelFinal({ results, countries, units, onAgain, onMenu }: FinalProps) {
  const score = results.reduce((sum, r) => sum + r.judged.total, 0);
  const max = ROUNDS_PER_GAME * MAX_ROUND_SCORE;
  const celebrate = score >= max * 0.6;
  const found = results.reduce((sum, r) => sum + r.found.length, 0);
  const all = results.reduce((sum, r) => sum + r.world.CLUES.length, 0);
  useEffect(() => play(celebrate ? 'win' : 'finish'), [celebrate]);

  return (
    <div className="final">
      <CityResultMap rounds={results} countries={countries} />
      {celebrate && <Confetti />}
      <section className="final-panel">
        <h1>That’s your five.</h1>
        <div className="score-card">
          <Logo />
          <p className="score"><CountUp to={score} ms={1100} /></p>
          <RoundRings rounds={results.map((r) => ({ locationId: r.key, countryCorrect: r.judged.right }))} goal="city" />
          <p>of {max.toLocaleString('en')}. {rating(score, max)}.</p>
          <p className="mode-name">Pixel Cities, {found} of {all} clues found</p>
        </div>
        <ol className="breakdown">
          {results.map(({ key, answer, judged }) => (
            <li key={key}>
              <span>{answer.n}</span>
              <span className="dim">{judged.right ? 'Right city' : formatDistance(judged.km ?? 0, units)}</span>
              <b>{judged.total.toLocaleString('en')}</b>
            </li>
          ))}
        </ol>
        <div className="row">
          <button className="btn primary" autoFocus onClick={onAgain}>Play again</button>
          <button className="btn" onClick={onMenu}>Back</button>
        </div>
        <Report />
      </section>
    </div>
  );
}
