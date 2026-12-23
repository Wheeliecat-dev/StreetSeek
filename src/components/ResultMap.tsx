import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { COLORS, createMap, marker } from '../lib/leaflet';
import type { Country, Round } from '../types/game';

interface Props {
  rounds: Round[];
  /** The opponent's side of the same rounds, in a duel. */
  rivals?: Round[];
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
      const title = rounds.length > 1 ? `Street ${i + 1}` : undefined;
      bounds.extend(actual);
      for (const [kind, guess] of [['rival', rivals?.[i]?.guess], ['guess', own]] as const) {
        if (!guess) continue;
        // Draw the short way round when the two points straddle the date line.
        let { lng } = guess;
        if (lng - actual.lng > 180) lng -= 360;
        if (lng - actual.lng < -180) lng += 360;
        const guessed = L.latLng(guess.lat, lng);
        bounds.extend(guessed);
        L.polyline([guessed, actual], { color: kind === 'rival' ? COLORS.rival : COLORS.line, weight: 3, dashArray: '2 8', className: 'guess-line' }).addTo(map);
        marker(guessed, kind, { title, interactive: false }).addTo(map);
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
