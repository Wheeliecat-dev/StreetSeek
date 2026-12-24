import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { wrapLng } from '../lib/geo';
import { COLORS, marker } from '../lib/leaflet';
import { cornersOf, isTiny } from '../lib/mainland';
import type { Country, LatLng } from '../types/game';

const LAND = '#4a3590';
const WORLD: L.LatLngBoundsExpression = [[-52, -165], [74, 178]];

/** Leaflet can still hold a frame to draw when its map is already gone, which would throw. */
const SafeCanvas = L.Canvas.extend({
  _redraw(this: { _ctx?: object }) {
    if (this._ctx) (L.Canvas.prototype as unknown as { _redraw(): void })._redraw.call(this);
  },
}) as unknown as new () => L.Canvas;

/** A country that stands out. The label shows when the player points at it. */
export interface Mark { color: string; label?: string }

const NO_MARKS: ReadonlyMap<string, Mark> = new Map();

/** Marks groups of countries, given by code. In more than one group, the last one counts. */
export const lightUp = (countries: Map<string, Country>, groups: [Iterable<string>, string][]): Map<string, Mark> =>
  new Map(groups.flatMap(([codes, color]) => [...codes].map((code) => [code, { color, label: countries.get(code)?.name }])));

interface Props {
  countries: Map<string, Country>;
  marks?: ReadonlyMap<string, Mark>;
  /** Points to keep in sight. Without any, the whole world. */
  view?: LatLng[] | null;
  /** Makes the map listen for clicks. */
  onPin?: (at: LatLng) => void;
  pin?: LatLng | null;
  answer?: LatLng | null;
  label: string;
}

/** Borders without a single name, because the names are what these games ask for. */
export function QuizMap({ countries, marks = NO_MARKS, view, onPin, pin, answer, label }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map>(null);
  const layers = useRef(new Map<string, L.GeoJSON>());
  const pinned = useRef(onPin);
  useEffect(() => { pinned.current = onPin; });

  useEffect(() => {
    const created = L.map(container.current!, {
      zoomSnap: 0.25, minZoom: 0.5, maxZoom: 9, attributionControl: false, renderer: new SafeCanvas(),
      maxBounds: [[-85, -220], [88, 220]],
    });
    map.current = created;
    created.fitBounds(WORLD, { animate: false });
    const shapes = layers.current;
    for (const { code, geometry } of countries.values()) {
      if (code !== 'AQ') shapes.set(code, L.geoJSON(geometry, { style: { color: '#180b34', weight: 1, fillColor: LAND, fillOpacity: 1 } }).addTo(created));
    }
    created.on('click', ({ latlng }) => pinned.current?.({ lat: latlng.lat, lng: wrapLng(latlng.lng) }));
    const observer = new ResizeObserver(() => created.invalidateSize({ animate: false }));
    observer.observe(container.current!);
    return () => {
      observer.disconnect();
      shapes.clear();
      map.current = null;
      created.remove();
    };
  }, [countries]);

  useEffect(() => {
    const extra = L.layerGroup().addTo(map.current!);
    const undo: L.GeoJSON[] = [];
    for (const [code, { color, label: text }] of marks) {
      const layer = layers.current.get(code);
      const country = countries.get(code);
      if (!layer || !country) continue;
      layer.setStyle({ fillColor: color });
      undo.push(layer);
      const targets: L.Layer[] = [layer];
      if (isTiny(country)) {
        const [a, b] = cornersOf([country]);
        targets.push(L.circleMarker([(a.lat + b.lat) / 2, (a.lng + b.lng) / 2], { radius: 7, color: '#180b34', weight: 2, fillColor: color, fillOpacity: 1 }).addTo(extra));
      }
      if (text) {
        const tip = document.createElement('span');
        tip.textContent = text;
        for (const target of targets) target.bindTooltip(tip, { sticky: true });
      }
    }
    return () => {
      extra.remove();
      for (const layer of undo) layer.setStyle({ fillColor: LAND }).unbindTooltip();
    };
  }, [marks, countries]);

  useEffect(() => {
    // A flight stops when the map is removed, unlike the usual zoom animation.
    const flight = { duration: 0.6, animate: !matchMedia('(prefers-reduced-motion: reduce)').matches };
    if (view?.length) map.current!.flyToBounds(L.latLngBounds(view.map((p) => [p.lat, p.lng])), { ...flight, padding: [36, 36], maxZoom: 6 });
    else map.current!.flyToBounds(WORLD, flight);
  }, [view, countries]);

  useEffect(() => {
    const shown = L.layerGroup().addTo(map.current!);
    if (pin && answer) {
      // The short way round when the two lie on either side of the date line.
      const lng = pin.lng + (answer.lng - pin.lng > 180 ? 360 : answer.lng - pin.lng < -180 ? -360 : 0);
      L.polyline([[pin.lat, lng], [answer.lat, answer.lng]], { color: COLORS.line, weight: 3, dashArray: '2 8', interactive: false }).addTo(shown);
    }
    if (pin) marker(pin, 'guess', { interactive: false }).addTo(shown);
    if (answer) marker(answer, 'actual', { interactive: false }).addTo(shown);
    return () => void shown.remove();
  }, [pin, answer, countries]);

  // Leaflet adds its own classes to this element, so ours must never change.
  return <div ref={container} className="map quiz-map" data-pin={onPin ? '' : undefined} role="application" aria-label={label} />;
}
