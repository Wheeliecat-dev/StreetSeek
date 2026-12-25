import { useEffect, useRef, useState } from 'react';
import type { Unlock } from '../lib/achievements';
import { PIXEL_BADGES } from '../lib/pixelBadges';
import { loadPixel, savePixelRegion, type PixelProgress } from '../lib/pixelProgress';
import { flagUrl } from '../lib/quizzes';
import { CITIES, type City } from '../pixel/cities';
import { openScenery, type Street } from '../pixel/engine';
import { countryOf, isIn, REGIONS, type Region } from '../pixel/regions';
import { BadgeArt } from './Badge';
import { Page } from './Page';

/** At least this many places for stamps, and always some that are still empty. */
const PLACES = 12;
const EMPTY_PLACES = 4;

/** The home screen of Pixel Cities: a living street, the choice of cities and the collection. */
export function PixelHome({ onPlay, badges }: { onPlay: (region: Region) => void; badges: Unlock[] }) {
  const [progress] = useState(loadPixel);
  const [region, setRegion] = useState(progress.region);
  const found = CITIES.filter((c) => progress.cities[c.id]?.right);
  const clues = Object.values(progress.cities).reduce((sum, v) => sum + v.clues, 0);
  const choose = (next: Region) => {
    setRegion(next);
    savePixelRegion(next);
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
        <p>Five cities per game. The right city is worth 5,000 points, and the right country or a city close by gives a part.</p>
      </section>
      <Collection progress={progress} found={found} clues={clues} />
      <Badges unlocks={badges} />
    </Page>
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

function Collection({ progress, found, clues }: { progress: PixelProgress; found: City[]; clues: number }) {
  const left = CITIES.length - found.length;
  const empty = Math.min(left, Math.max(EMPTY_PLACES, PLACES - found.length));
  return (
    <section className="pixel-collection">
      <h2>Your cities</h2>
      <p className="dim">
        {found.length ? `You found ${found.length} of ${CITIES.length} cities.` : `Guess a city right to get its stamp. There are ${CITIES.length} to find.`}
        {' '}Your progress is kept in this browser.
      </p>
      <progress value={found.length} max={CITIES.length} aria-label="Cities found" />
      {progress.games > 0 && (
        <dl>
          <div><dt>Best score</dt><dd>{progress.best.toLocaleString('en')}</dd></div>
          <div><dt>Games</dt><dd>{progress.games.toLocaleString('en')}</dd></div>
          <div><dt>Clues found</dt><dd>{clues.toLocaleString('en')}</dd></div>
        </dl>
      )}
      <ul className="stamps">
        {found.map((city) => {
          const { clues: seen, of } = progress.cities[city.id];
          const country = countryOf(city);
          return (
            <li key={city.id}>
              {country && <img src={flagUrl(country)} alt="" loading="lazy" />}
              <b>{city.name}</b>
              <span>{seen}/{of} clues</span>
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
