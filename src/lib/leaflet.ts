import L from 'leaflet';
import type { LatLng } from '../types/game';
import { t } from './language';

const TILES = import.meta.env.VITE_MAP_TILES;
const OSM_TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const OSM = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>';

/** Map overlay colours. Orchid is always the guess, Lamp always the real street, pink the first opponent. */
export const COLORS = { guess: '#b99dff', actual: '#ffc145', rival: '#ff9ec4', caught: '#8fe3cb', line: '#f5f1ff' };
/** One colour for each of the others in a duel, on the map and next to their names. */
export const RIVALS = [COLORS.rival, '#6fc3ff', '#8fe3cb', '#ff8f5e'];

/**
 * Fetches the English map ahead of the first round. A tab that stays open while a new
 * version of the site goes live could not fetch it later, and would show local names.
 */
export function preloadMap(): void {
  // Without it, createMap tries again and has its own fallback.
  if (!TILES) import('./englishMap').then(({ prepare }) => prepare()).catch(() => {});
}

/** Creates a world map that keeps up with the size of its container. */
export function createMap(container: HTMLElement): { map: L.Map; destroy: () => void } {
  const map = L.map(container, {
    center: [20, 0], zoom: 1, minZoom: 1, worldCopyJump: true, zoomSnap: 0.5,
  });
  map.attributionControl.setPrefix(false);
  map.setMaxZoom(19);
  let removed = false;
  const addTiles = (url: string) =>
    L.tileLayer(url, { attribution: import.meta.env.VITE_MAP_ATTRIBUTION || OSM, maxZoom: 19 }).addTo(map);
  if (TILES) addTiles(TILES);
  else {
    // Loaded apart, because the menu and the panorama do not need it.
    import('./englishMap')
      .then(({ englishLayer }) => englishLayer())
      .then((layer) => {
        if (removed) return;
        try {
          layer.addTo(map);
        } catch (error) {
          // Without WebGL the layer stops halfway, and its own clean-up fails on what is missing.
          layer.onRemove = () => layer;
          layer.remove();
          throw error;
        }
      })
      // Local names are better than no map.
      .catch(() => { if (!removed) addTiles(OSM_TILES); });
  }
  const observer = new ResizeObserver(() => map.invalidateSize({ animate: false }));
  observer.observe(container);
  return {
    map,
    destroy: () => {
      removed = true;
      observer.disconnect();
      map.remove();
    },
  };
}

/** The guess is an orchid ring; the real street is a light that switches on. */
export function marker(position: LatLng, kind: 'guess' | 'actual' | 'rival', options: L.MarkerOptions = {}, color?: string): L.Marker {
  return L.marker(position, {
    icon: L.divIcon({ className: `marker marker-${kind}`, html: color ? `<i style="--rival:${color}"></i>` : '<i></i>', iconSize: [40, 40], iconAnchor: [20, 20] }),
    alt: { guess: t('Your guess'), actual: t('Actual location'), rival: t('Opponent’s guess') }[kind],
    ...options,
  });
}
