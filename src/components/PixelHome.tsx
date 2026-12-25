import { useContext, useEffect, useRef, useState } from 'react';
import type { Unlock } from '../lib/achievements';
import { readCharacter } from '../lib/character';
import { PIXEL_BADGES } from '../lib/pixelBadges';
import { loadRegion, saveRegion, type PixelProgress } from '../lib/pixelProgress';
import { flagUrl } from '../lib/quizzes';
import { accountsEnabled } from '../lib/supabase';
import { earnedGarments, GARMENTS, placeOf, WARDROBE, wearing } from '../lib/wardrobe';
import type { Country } from '../types/game';
import { CITIES, type City } from '../pixel/cities';
import { openScenery, type Street } from '../pixel/engine';
import { countryOf, isIn, REGIONS, type Region } from '../pixel/regions';
import { WhoContext } from './AccountMenu';
import { BadgeArt } from './Badge';
import { CharacterArt } from './CharacterArt';
import { Page } from './Page';

/** At least this many places for stamps, and always some that are still empty. */
const PLACES = 12;
const EMPTY_PLACES = 4;

interface Props {
  onPlay: (region: Region) => void;
  /** Walks through a city from the collection again. */
  onVisit: (city: City) => void;
  progress: PixelProgress;
  signedIn: boolean;
  countries: Map<string, Country>;
}

/** The home screen of Pixel Cities: a living street, the choice of cities and the collection. */
export function PixelHome({ onPlay, onVisit, progress, signedIn, countries }: Props) {
  const [region, setRegion] = useState(loadRegion);
  const found = CITIES.filter((c) => progress.cities[c.id]?.right);
  const clues = Object.values(progress.cities).reduce((sum, v) => sum + v.clues, 0);
  const choose = (next: Region) => {
    setRegion(next);
    saveRegion(next);
  };
  return (
    <Page title="Pixel Cities">
      <Scenery found={found} />
      <p className="lede pixel-lede">Walk through a small pixel city, find the clues, and pick the city on the map.</p>
      <section className="pixel-start" aria-label="New game">
        <div className="picks" role="group" aria-label="Cities">
          {REGIONS.map(([id, name]) => {
            const cities = CITIES.filter((c) => isIn(c, id));
            return (
              <button key={id} aria-pressed={id === region} onClick={() => choose(id)}>
                {name} <small>{cities.filter((c) => found.includes(c)).length}/{cities.length}</small>
              </button>
            );
          })}
        </div>
        <button className="btn primary pixel-play" onClick={() => onPlay(region)}>Play</button>
        <p>Five cities per game. The right city is worth 5,000 points, and the right country or a city close by gives a part. Every clue you find adds to a separate detective bonus.</p>
      </section>
      <Collection progress={progress} found={found} clues={clues} signedIn={signedIn} onVisit={onVisit} />
      <Wardrobe progress={progress} countries={countries} />
      <Badges unlocks={progress.badges} />
    </Page>
  );
}

/** The clothes of every region, worn by the player's own character. */
function Wardrobe({ progress, countries }: { progress: PixelProgress; countries: Map<string, Country> }) {
  const profile = useContext(WhoContext)?.player.profile;
  const model = readCharacter(profile?.character);
  const earned = earnedGarments(progress);
  return (
    <section className="pixel-wardrobe">
      <h2>Your clothes</h2>
      <p className="dim">
        {earned.size} of {GARMENTS.length} earned. Guess the place under a piece right to get it.
        {accountsEnabled && <>{' '}<a href={profile ? `#/u/${profile.username}` : '#/account'}>{profile ? 'Wear them on your profile' : 'Sign in to wear them'}</a></>}
      </p>
      <div>
        {WARDROBE.map(([region, garments]) => (
          <section key={region}>
            <h3>{region}</h3>
            <ul>
              {garments.map((g) => (
                <li key={g.name} className={earned.has(g) ? undefined : 'locked'}>
                  <CharacterArt character={wearing(model, g)} head={g.part === 'hat'} />
                  <b>{g.name}</b>
                  <span>{placeOf(g, countries)}{!earned.has(g) && <i>, not earned yet</i>}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}

function Badges({ unlocks }: { unlocks: Unlock[] }) {
  const tierOf = (id: string) => Math.max(0, ...unlocks.filter((u) => u.id === id).map((u) => u.tier));
  return (
    <section className="pixel-badges">
      <h2>Your badges</h2>
      <p className="dim">{PIXEL_BADGES.filter((a) => tierOf(a.id)).length} of {PIXEL_BADGES.length} earned. <a href="#/badges">See how to earn them</a></p>
      <ul>
        {PIXEL_BADGES.map((a) => {
          const tier = tierOf(a.id);
          const label = tier ? a.name : `${a.secret ? 'Secret badge' : a.name}, not earned yet`;
          return <li key={a.id} role="img" aria-label={label} title={label}><BadgeArt achievement={a} tier={tier} /></li>;
        })}
      </ul>
    </section>
  );
}

function Collection({ progress, found, clues, signedIn, onVisit }: { progress: PixelProgress; found: City[]; clues: number; signedIn: boolean } & Pick<Props, 'onVisit'>) {
  const left = CITIES.length - found.length;
  const empty = Math.min(left, Math.max(EMPTY_PLACES, PLACES - found.length));
  return (
    <section className="pixel-collection">
      <h2>Your cities</h2>
      <p className="dim">
        {found.length ? `You found ${found.length} of ${CITIES.length} cities.` : `Guess a city right to get its stamp. There are ${CITIES.length} to find.`}
        {' '}{signedIn ? 'Your progress is kept in your account.'
          : accountsEnabled ? <>Your progress is kept in this browser. <a href="#/account">Sign in</a> to keep it in an account.</> : 'Your progress is kept in this browser.'}
      </p>
      <progress value={found.length} max={CITIES.length} aria-label="Cities found" />
      {progress.games > 0 && (
        <dl>
          <div><dt>Best score</dt><dd>{progress.best.toLocaleString('en')}</dd></div>
          <div><dt>Best detective bonus</dt><dd>{(progress.bonus ?? 0).toLocaleString('en')}</dd></div>
          <div><dt>Games</dt><dd>{progress.games.toLocaleString('en')}</dd></div>
          <div><dt>Clues found</dt><dd>{clues.toLocaleString('en')}</dd></div>
        </dl>
      )}
      {found.length > 0 && <p className="dim pixel-again">Tap a stamp to walk there again and look for the clues you missed.</p>}
      <ul className="stamps">
        {found.map((city) => {
          const { clues: seen, of } = progress.cities[city.id];
          const country = countryOf(city);
          return (
            <li key={city.id}>
              <button type="button" onClick={() => onVisit(city)} title={`Walk through ${city.name} again`}>
                {country && <img src={flagUrl(country)} alt="" loading="lazy" />}
                <b>{city.name}</b>
                <span>{seen >= of ? 'All clues found' : `${seen}/${of} clues`}</span>
              </button>
            </li>
          );
        })}
        {Array.from({ length: empty }, (_, i) => <li key={i} className="empty" aria-hidden="true">?</li>)}
      </ul>
      {left > empty && <p className="dim">And {left - empty} more.</p>}
    </section>
  );
}

/** A street behind the top of the page. One the player already found, or for a new player Lisbon, as a first taste. */
function Scenery({ found }: { found: City[] }) {
  const container = useRef<HTMLDivElement>(null);
  const [city] = useState(() => found[Math.floor(Math.random() * found.length)] ?? CITIES[0]);
  useEffect(() => {
    let street: Street | undefined;
    let gone = false;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Drawing stops while the street is out of sight.
    const observer = new IntersectionObserver(([entry]) => street?.pause(calm || !entry.isIntersecting));
    city.load().then((world) => {
      if (gone) return;
      street = openScenery(container.current!, world);
      observer.observe(container.current!);
    }).catch(() => {
      // Without WebGL or a connection the page keeps its plain sky.
    });
    return () => {
      gone = true;
      observer.disconnect();
      street?.destroy();
    };
  }, [city]);
  return <div ref={container} className="pixel-scenery" aria-hidden="true" />;
}
