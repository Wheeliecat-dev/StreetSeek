import type { LatLng } from '../../types/game';

export interface PanoramaTiles {
  columns: number;
  rows: number;
  tileWidth: number;
  tileHeight: number;
  url: (column: number, row: number) => string;
}

/** A full 360 by 180 degree equirectangular panorama. */
export interface Panorama {
  id: string;
  position: LatLng;
  /** Compass bearing at the horizontal centre of the image. */
  azimuth: number;
  /** Bearings the road takes from here, when the source knows them. */
  roads?: number[];
  /** Quick image, about 2048 px wide. */
  previewUrl: string;
  /** Sharper imagery, loaded only where the player looks. */
  tiles?: PanoramaTiles;
  /** Sharper single image, used when there are no tiles. */
  fullUrl?: string;
  attribution: { author: string; license: string; url: string };
}

export interface PanoramaLink {
  id: string;
  bearing: number;
  distance: number;
}

/**
 * The only contract between the game and an imagery source. Implement it and
 * register it in ./index.ts to add a source.
 */
export interface ImageryProvider {
  id: string;
  name: string;
  getPanorama(id: string, signal?: AbortSignal): Promise<Panorama>;
  /** Panoramas the player can step to. */
  getLinks(panorama: Panorama, signal?: AbortSignal): Promise<PanoramaLink[]>;
  /** Used when the location database was built with another provider. */
  findNear(position: LatLng, signal?: AbortSignal): Promise<string | null>;
}
