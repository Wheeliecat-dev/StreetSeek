import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import '../pixel.css';
import { rich, t } from '../lib/language';
import { play } from '../lib/sound';
import { openAmbience, setStreetSound, useStreetSound, type Ambience } from '../pixel/ambience';
import type { City, Clue, World } from '../pixel/cities';
import { openStreet, type Street } from '../pixel/engine';
import type { MapCity } from '../pixel/map.mjs';
import type { Country } from '../types/game';
import { CityMap } from './PixelMaps';
import { ViewControls } from './ViewControls';

interface Props {
  city: City;
  countries: Map<string, Country>;
  /** Stands still and silent, for example behind a result. */
  paused?: boolean;
  /** Clues that are in the notebook from the start. Only the first value counts. */
  known?: string[];
  /** What to say when the street opens. */
  hint?: { title: string; text: string };
  /** The notebook also tells what the clues mean, for cities the player already knows. */
  explain?: boolean;
  /** The map to guess on. Without it there is nothing to guess. */
  guessing?: { guess: MapCity | null; onChange: (city: MapCity) => void; onSubmit: () => void };
  onOpen?: (world: World) => void;
  /** Every clue in the notebook, after a new one was found. */
  onFound?: (found: string[], world: World) => void;
  /** Called instead of showing a message when the street cannot be shown. */
  onFail?: () => void;
  onQuit: () => void;
  children?: ReactNode;
}

/** A pixel city to walk through, with its sounds, its clues and the notebook. Mounted fresh for every visit. */
export function PixelStreet({ city, countries, paused = false, known, hint, explain, guessing, onOpen, onFound, onFail, onQuit, children }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const street = useRef<Street>(null);
  const ambience = useRef<Ambience>(null);
  const [world, setWorld] = useState<World | null>(null);
  const [error, setError] = useState('');
  const [found, setFound] = useState<string[]>(known ?? []);
  const [away, setAway] = useState(false);
  const [notice, setNotice] = useState<{ title: string; text: string; brief: boolean } | null>(null);
  const [ring, setRing] = useState<{ x: number; y: number; id: string } | null>(null);
  const timer = useRef(0);
  const calls = useRef({ onOpen, onFound, onFail });
  useEffect(() => {
    calls.current = { onOpen, onFound, onFail };
  });

  const tell = useCallback((title: string, text: string, ms = 3500) => {
    // A message that is gone in a moment needs no button to close it.
    setNotice({ title, text, brief: ms < 2000 });
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice(null), ms);
  }, []);
  const dismiss = () => {
    clearTimeout(timer.current);
    setNotice(null);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  const fail = useCallback((text: string) => {
    if (calls.current.onFail) calls.current.onFail();
    else setError(text);
  }, []);

  useEffect(() => {
    let gone = false;
    city.load().then(
      (loaded) => { if (!gone) setWorld(loaded); },
      () => { if (!gone) fail(t('The city could not be loaded. You may be offline, or the site was just updated.')); },
    );
    return () => { gone = true; };
  }, [city, fail]);

  useEffect(() => {
    if (!world) return;
    const collected = [...known ?? []];
    try {
      const opened = openStreet(container.current!, world, {
        onFound: (clue, x, y) => {
          collected.push(clue.id);
          setFound([...collected]);
          setRing({ x, y, id: clue.id });
          play('start');
          tell(t('{clue}, clue {found} of {clues}', { clue: clue.name, found: collected.length, clues: world.CLUES.length }), clue.see, 4500);
          calls.current.onFound?.([...collected], world);
        },
        onNotice: tell,
        onAway: setAway,
        onLost: () => fail(t('The browser stopped drawing the street.')),
      }, { known });
      street.current = opened;
      const sounds = openAmbience(city.id);
      ambience.current = sounds;
      if (hint) tell(hint.title, hint.text, 6000);
      calls.current.onOpen?.(world);
      return () => {
        street.current = null;
        ambience.current = null;
        sounds.stop();
        opened.destroy();
      };
    } catch (e) {
      fail(t('{message}, so it cannot show the street.', { message: (e as Error).message }));
      return undefined;
    }
    // A visit shows one city. What it starts with does not change during it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world, city, tell, fail]);

  useEffect(() => {
    street.current?.pause(paused);
    ambience.current?.pause(paused);
    if (paused) setNotice(null);
  }, [paused, world]);

  if (error) {
    return (
      <div className="message">
        <h2>{t('The street is not showing')}</h2>
        <p>{error}</p>
        <div className="row">
          <button className="btn primary" onClick={() => location.reload()}>{t('Reload')}</button>
          <button className="btn" onClick={onQuit}>{t('Back')}</button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div ref={container} className="panorama can-pan" role="img" aria-label={t('A street in a pixel city')} />
      {!world && <div className="loader" role="status">{<><i />{guessing ? t('Walking to the next city') : t('Walking to the city')}</>}</div>}
      {world && !paused && (
        <>
          {ring && <i key={ring.id} className="pixel-ring" style={{ left: ring.x, top: ring.y }} />}
          <ViewControls
            canPan
            onZoomIn={() => street.current?.zoomBy(1.6)}
            onZoomOut={() => street.current?.zoomBy(1 / 1.6)}
            onReturn={away ? () => street.current?.returnToStart() : undefined}
          >
            <StreetSoundButton />
          </ViewControls>
          <Notebook clues={world.CLUES} found={found} explain={explain} />
        </>
      )}
      <div className={`pixel-notice ${notice && !paused ? '' : 'off'} ${notice?.brief ? 'brief' : ''}`}>
        <p role="status">{notice && <>{notice.title && <b>{notice.title}</b>}{notice.text}</>}</p>
        {notice && !notice.brief && <button type="button" onClick={dismiss} aria-label={t('Dismiss')}>&times;</button>}
      </div>
      {world && guessing && <CityMap countries={countries} {...guessing} onHint={tell} />}
      {children}
    </>
  );
}

/** Only the sounds of the street. The button in the header silences the whole game. */
function StreetSoundButton() {
  const on = useStreetSound();
  return (
    <button
      type="button" className="round-btn" data-sound="none" aria-pressed={on}
      aria-label={t('Street sounds')} title={on ? t('Turn street sounds off') : t('Turn street sounds on')} onClick={() => setStreetSound(!on)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path className="line" d={`M6 16v-5a6 6 0 0 1 12 0v5l2 2H4ZM10.5 21h3${on ? '' : 'M3 3l18 18'}`} />
      </svg>
    </button>
  );
}

function Notebook({ clues, found, explain }: { clues: Clue[]; found: string[]; explain?: boolean }) {
  const [open, setOpen] = useState(false);
  const notes = found.flatMap((id) => clues.find((c) => c.id === id) ?? []);
  return (
    <div className="notebook">
      {open && (
        <section aria-label={t('Notebook')}>
          <h2>{t('Notebook')}</h2>
          {notes.length
            ? <ol>{notes.map((c) => <li key={c.id}><b>{c.name}</b>{explain ? c.tell : c.see}</li>)}</ol>
            : <p>{t('Empty. Tap anything in the street that looks like a clue.')}</p>}
        </section>
      )}
      <button className="btn" aria-expanded={open} onClick={() => setOpen(!open)}>{rich('Clues <0>{notes}/{clues}</0>', { notes: notes.length, clues: clues.length }, <b />)}</button>
    </div>
  );
}
