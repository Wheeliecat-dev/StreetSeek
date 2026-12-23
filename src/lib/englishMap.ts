import type { Layer } from 'leaflet';
import { setWorkerUrl, type ExpressionSpecification, type StyleSpecification } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { maplibreGL } from '@maplibre/maplibre-gl-leaflet';

// The library cannot find its own worker once the site is built.
setWorkerUrl(workerUrl);

const STYLE = 'https://tiles.openfreemap.org/styles/bright';
const ATTRIBUTION =
  '<a href="https://openfreemap.org" target="_blank" rel="noreferrer">OpenFreeMap</a> ' +
  '&copy; <a href="https://www.openmaptiles.org/" target="_blank" rel="noreferrer">OpenMapTiles</a> ' +
  'Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>';

/** English where it exists, then the local name in Latin letters, then whatever there is. */
const ENGLISH: ExpressionSpecification = [
  'coalesce', ['get', 'name_en'], ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name'],
];

let style: Promise<StyleSpecification> | null = null;

async function loadStyle(): Promise<StyleSpecification> {
  const res = await fetch(STYLE, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`The map answered HTTP ${res.status}`);
  const loaded = (await res.json()) as StyleSpecification;
  for (const layer of loaded.layers) {
    if (layer.type !== 'symbol' || !layer.layout?.['text-field']) continue;
    // Road numbers keep their own text.
    if (JSON.stringify(layer.layout['text-field']).includes('name')) layer.layout['text-field'] = ENGLISH;
  }
  return loaded;
}

/** The regular street map, drawn in the browser so that its names can be in English. */
export async function englishLayer(): Promise<Layer> {
  style ??= loadStyle();
  try {
    return maplibreGL({ style: await style, attributionControl: { customAttribution: ATTRIBUTION } });
  } catch (error) {
    style = null;
    throw error;
  }
}
