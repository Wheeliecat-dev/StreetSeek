import { useEffect, useRef } from 'react';
import { t } from '../lib/language';
import { play } from '../lib/sound';
import { loadWorld, pixelMap, type MapCity, type PixelMap } from '../pixel/map.mjs';
import type { Country } from '../types/game';
import { GuessFrame } from './GuessMap';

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
export function CityMap({ countries, guess, onChange, onHint, onSubmit }: CityMapProps) {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => mountMap(container.current!, countries, {
    onFail: () => onHint('', t('The map could not be loaded. Reload the page to try again.')),
    onPick: (city, map) => {
      if (!city) return onHint('', t('No city there. Zoom in to see more cities.'));
      play('pin');
      map.choose(city);
      onChange(city);
    },
  }), [countries, onChange, onHint]);
  return <GuessFrame container={container} ready={Boolean(guess)} label={guess ? t('Lock in {n}', { n: guess.n }) : t('Pick a city')} onSubmit={onSubmit} />;
}

/** One guess and the right city. In a duel, colour is the one of the player. */
export interface CityPair { guess: MapCity | null; answer: MapCity; colour?: string }

/** Shows guesses, right cities and the lines between them. */
export function CityResultMap({ rounds, countries, besidePanel }: { rounds: CityPair[]; countries: Map<string, Country>; besidePanel?: boolean }) {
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
        ...(guess ? [[guess.at[0], guess.at[1] + Math.round((answer.at[1] - guess.at[1]) / 360) * 360] as [number, number]] : []),
      ]);
      map.fitBounds(points, {
        paddingTopLeft: corner, paddingBottomRight: [50, 50], maxZoom: map.getZoom(), animate: false,
      });
    },
  }), [rounds, countries, besidePanel]);
  return <div ref={container} className="map" />;
}
