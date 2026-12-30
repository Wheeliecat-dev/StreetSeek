import { useMemo, useState } from 'react';
import { useBackGuard } from '../lib/backGuard';
import { placeName } from '../lib/format';
import { distanceKm } from '../lib/geo';
import { playableCountries } from '../lib/gameEngine';
import { t } from '../lib/language';
import { draw } from '../lib/quizzes';
import { play } from '../lib/sound';
import type { GameData, GameLocation } from '../types/game';
import { Page } from './Page';
import { PanoramaViewer } from './PanoramaViewer';
import { useBest } from './QuizResult';
import { Confetti } from './Flair';

/** How often two different countries come from the same part of the world, which is harder. */
const CLOSE_SHARE = 0.7;
/** Two streets in one country are at least this far apart, where there is a choice. */
const APART_KM = 100;
/** Streets that do not load are swapped, but not for ever. */
const MAX_SWAPS = 3;

type Pair = [GameLocation, GameLocation];

const at = (l: GameLocation) => ({ lat: l.latitude, lng: l.longitude });

/** Two streets: as often in one country as in two. */
function drawPair(data: GameData, codes: string[]): Pair {
  const streetsIn = (code: string) => data.locations.filter((l) => l.country === code);
  const [code] = draw(codes, 1);
  const [first] = draw(streetsIn(code), 1);
  if (Math.random() < 0.5) {
    const rest = streetsIn(code).filter((l) => l !== first);
    const far = rest.filter((l) => distanceKm(at(l), at(first)) >= APART_KM);
    return [first, draw(far.length ? far : rest, 1)[0]];
  }
  const place = data.countries.get(code);
  const others = codes.filter((c) => c !== code);
  const close = others.filter((c) => data.countries.get(c)?.region === place?.region);
  const [other] = draw(close.length && Math.random() < CLOSE_SHARE ? close : others, 1);
  return [first, draw(streetsIn(other), 1)[0]];
}

/** Two streets side by side, until the first miss. */
export function SamePage({ data }: { data: GameData }) {
  const codes = useMemo(() => playableCountries(data.locations), [data]);
  const [pair, setPair] = useState(() => drawPair(data, codes));
  const [ready, setReady] = useState<ReadonlySet<string>>(new Set());
  const [swaps, setSwaps] = useState(0);
  const [streak, setStreak] = useState(0);
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const { best, record, start, finish } = useBest('same');
  useBackGuard(streak > 0 && verdict !== false);

  const same = pair[0].country === pair[1].country;
  const loaded = pair.every((l) => ready.has(l.id));
  const failed = swaps > MAX_SWAPS;
  const show = (next: Pair) => {
    setPair(next);
    setReady(new Set());
    setVerdict(null);
  };

  const answer = (guess: boolean) => {
    if (!streak) start();
    const right = guess === same;
    play(right ? 'good' : 'miss');
    setVerdict(right);
    if (right) setStreak(streak + 1);
    else finish(streak);
  };
  const next = () => {
    if (!verdict) setStreak(0);
    setSwaps(0);
    show(drawPair(data, codes));
  };
  const swap = () => {
    setSwaps((n) => n + 1);
    if (swaps < MAX_SWAPS) show(drawPair(data, codes));
  };

  return (
    <Page title={t('Same country, or not?')}>
      {verdict === false && record && <Confetti />}
      <div className="same-views">
        {pair.map((l) => (
          <figure key={l.id}>
            <div>
              {!failed && (
                <PanoramaViewer
                  panoramaId={l.id} heading={l.heading} canMove={false} canPan
                  onReady={() => setReady((done) => new Set(done).add(l.id))} onUnavailable={swap}
                />
              )}
            </div>
            <figcaption>{verdict === null ? ' ' : placeName(l, data.countries)}</figcaption>
          </figure>
        ))}
      </div>
      <div className="same-answer" aria-live="polite">
        {failed ? (
          <>
            <p role="alert">{t('These streets did not load. Wait a moment, then try again.')}</p>
            <button className="btn primary" onClick={() => { setSwaps(0); show(drawPair(data, codes)); }}>{t('Try again')}</button>
          </>
        ) : verdict === null ? (
          <>
            <p className="dim">{t('{streak} in a row{best}', { streak, best: best > 0 && t(', your best is {best}', { best }) })}</p>
            <div className="row">
              <button className="btn primary" data-sound="none" disabled={!loaded} onClick={() => answer(true)}>{t('Same country')}</button>
              <button className="btn light" data-sound="none" disabled={!loaded} onClick={() => answer(false)}>{t('Different countries')}</button>
            </div>
          </>
        ) : (
          <>
            <h2>{verdict ? t('Right.') : t('Wrong, they are {word}.', { word: same ? t('in the same country') : t('in different countries') })}</h2>
            <p>{verdict ? t('That makes {streak} in a row.', { streak }) : t('You had {streak} in a row.', { streak })}</p>
            {!verdict && (record ? <p className="mode-name"><mark>{t('New personal best')}</mark></p> : best > 0 && <p>{t('Your best is {best}.', { best })}</p>)}
            <button className="btn primary" autoFocus onClick={next}>{verdict ? t('Next pair') : t('Play again')}</button>
          </>
        )}
      </div>
      <p className="dim challenge-note">{t('Drag to look around, and scroll or pinch to zoom. The arrow keys turn both views at once. This game does not count for statistics or badges.')}</p>
    </Page>
  );
}
