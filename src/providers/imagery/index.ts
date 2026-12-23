import type { ImageryProvider } from './ImageryProvider';
import { MapillaryProvider } from './MapillaryProvider';
import { PanoramaxProvider } from './PanoramaxProvider';

function createProvider(): ImageryProvider {
  const token = import.meta.env.VITE_MAPILLARY_TOKEN;
  if (import.meta.env.VITE_IMAGERY_PROVIDER === 'mapillary') {
    if (token) return new MapillaryProvider(token);
    console.warn('VITE_MAPILLARY_TOKEN is missing, so Panoramax is used instead.');
  }
  return new PanoramaxProvider();
}

export const imagery = createProvider();
export type { ImageryProvider, Panorama, PanoramaLink } from './ImageryProvider';
