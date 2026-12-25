import type { Layer } from 'leaflet';
import { setWorkerUrl, type ExpressionSpecification, type StyleSpecification } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { maplibreGL } from '@maplibre/maplibre-gl-leaflet';
import { LANGUAGE } from './language';

const STYLE = 'https://tiles.openfreemap.org/styles/bright';
const ATTRIBUTION =
  '<a href="https://openfreemap.org" target="_blank" rel="noreferrer">OpenFreeMap</a> ' +
  '&copy; <a href="https://www.openmaptiles.org/" target="_blank" rel="noreferrer">OpenMapTiles</a> ' +
  'Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>';

/** The player's language where it exists, then English, then the local name in Latin letters, then whatever there is. */
const NAMES: ExpressionSpecification = [
  'coalesce', ...(LANGUAGE === 'en' ? [] : [['get', `name:${LANGUAGE}`] as ExpressionSpecification]), ['get', 'name_en'], ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name'],
];

let ready: Promise<StyleSpecification> | null = null;

/**
 * The library cannot find its own worker once the site is built. The worker is kept in
 * memory, because a new version of the site removes the file while tabs are still open.
 */
async function loadWorker(): Promise<void> {
  if (import.meta.env.DEV) return setWorkerUrl(workerUrl);
  const res = await fetch(workerUrl);
  if (!res.ok) throw new Error(`The map worker answered HTTP ${res.status}`);
  setWorkerUrl(URL.createObjectURL(await res.blob()));
}

async function loadStyle(): Promise<StyleSpecification> {
  const res = await fetch(STYLE, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`The map answered HTTP ${res.status}`);
  const loaded = (await res.json()) as StyleSpecification;
  for (const layer of loaded.layers) {
    if (layer.type !== 'symbol' || !layer.layout?.['text-field']) continue;
    // Road numbers keep their own text.
    if (JSON.stringify(layer.layout['text-field']).includes('name')) layer.layout['text-field'] = NAMES;
  }
  return loaded;
}

/** Fetches everything a map needs, once. After a failure the next call tries again. */
export function prepare(): Promise<StyleSpecification> {
  ready ??= Promise.all([loadStyle(), loadWorker()])
    .then(([style]) => style)
    .catch((error) => {
      ready = null;
      throw error;
    });
  return ready;
}

/** The regular street map, drawn in the browser so that its names can be in the player's language. */
export async function englishLayer(): Promise<Layer> {
  return maplibreGL({ style: await prepare(), attributionControl: { customAttribution: ATTRIBUTION } });
}
