import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { t } from '../lib/language';
import { COLORS, createMap, marker, RIVALS } from '../lib/leaflet';
import type { Country, Round } from '../types/game';

interface Props {
  rounds: Round[];
  /** The same rounds for each of the others, in a duel. */
  rivals?: Round[][];
  /** Outlines the right country or continent, for streaks. */
  highlight?: Country[];
  /** Keeps the points clear of the panel floating over the left side. */
  besidePanel?: boolean;
}

/** Shows guesses, actual locations and the lines between them. */
export function ResultMap({ rounds, rivals, highlight, besidePanel }: Props) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const { map, destroy } = createMap(container.current!);
    map.zoomControl.setPosition('bottomright');
    const bounds = L.latLngBounds([]);
    if (highlight) {
      const color = rounds[0]?.correct ? COLORS.caught : COLORS.actual;
      L.featureGroup(highlight.map((c) => L.geoJSON(c.geometry, {
        interactive: false,
        style: { color, weight: 2, fillColor: color, fillOpacity: 0.3 },
      }))).addTo(map);
    }
    rounds.forEach(({ location, guess: own }, i) => {
      if (!location) return;
      const actual = L.latLng(location.latitude, location.longitude);
      const title = rounds.length > 1 ? t('Street {i}', { i: i + 1 }) : undefined;
      bounds.extend(actual);
      const guesses = [
        ...(rivals ?? []).map((rival, who) => ({ kind: 'rival' as const, guess: rival[i]?.guess, color: RIVALS[who] })),
        { kind: 'guess' as const, guess: own, color: undefined },
      ];
      for (const { kind, guess, color } of guesses) {
        if (!guess) continue;
        // Draw the short way round when the two points straddle the date line.
        let { lng } = guess;
        if (lng - actual.lng > 180) lng -= 360;
        if (lng - actual.lng < -180) lng += 360;
        const guessed = L.latLng(guess.lat, lng);
        bounds.extend(guessed);
        L.polyline([guessed, actual], { color: color ?? COLORS.line, weight: 3, dashArray: '2 8', className: 'guess-line' }).addTo(map);
        marker(guessed, kind, { title, interactive: false }, color).addTo(map);
      }
      marker(actual, 'actual', { title, interactive: false, zIndexOffset: 1000 }).addTo(map);
    });
    const panel = besidePanel && matchMedia('(min-width: 761px)').matches ? Math.min(480, innerWidth - 420) : 0;
    map.fitBounds(bounds, {
      paddingTopLeft: [panel + 50, 80], paddingBottomRight: [50, 50], maxZoom: 10, animate: false,
    });
    return destroy;
  }, [rounds, rivals, highlight, besidePanel]);

  return <div ref={container} className="map" />;
}
