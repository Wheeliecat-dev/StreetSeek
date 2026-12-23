import L from 'leaflet';
import type { LatLng } from '../types/game';

const TILES = import.meta.env.VITE_MAP_TILES || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION =
  import.meta.env.VITE_MAP_ATTRIBUTION ||
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>';

/** Map overlay colours. Orchid is always the guess, Lamp always the real street, pink the opponent. */
export const COLORS = { guess: '#b99dff', actual: '#ffc145', rival: '#ff9ec4', caught: '#8fe3cb', line: '#f5f1ff' };

/** Creates a world map that keeps up with the size of its container. */
export function createMap(container: HTMLElement): { map: L.Map; destroy: () => void } {
  const map = L.map(container, {
    center: [20, 0], zoom: 1, minZoom: 1, worldCopyJump: true, zoomSnap: 0.5,
  });
  map.attributionControl.setPrefix(false);
  L.tileLayer(TILES, { attribution: ATTRIBUTION, maxZoom: 19 }).addTo(map);
  const observer = new ResizeObserver(() => map.invalidateSize({ animate: false }));
  observer.observe(container);
  return {
    map,
    destroy: () => {
      observer.disconnect();
      map.remove();
    },
  };
}

/** The guess is an orchid ring; the real street is a light that switches on. */
export function marker(position: LatLng, kind: 'guess' | 'actual' | 'rival', options: L.MarkerOptions = {}): L.Marker {
  return L.marker(position, {
    icon: L.divIcon({ className: `marker marker-${kind}`, html: '<i></i>', iconSize: [40, 40], iconAnchor: [20, 20] }),
    alt: { guess: 'Your guess', actual: 'Actual location', rival: 'Opponent’s guess' }[kind],
    ...options,
  });
}
