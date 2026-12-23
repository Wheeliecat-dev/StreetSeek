import type { Panorama } from '../providers/imagery';
import { positionOf } from './data';

const PROJECT = import.meta.env.VITE_SUPABASE_URL;

/** The game's own pictures are in Supabase Storage. Without a project there are none. */
export const picturesAvailable = Boolean(PROJECT);

const pictureUrl = (kind: 'panoramax' | 'satellite', id: string): string =>
  `${PROJECT}/storage/v1/object/public/pictures/${kind}/${id}.webp`;

/** The surroundings of a street from above, made by scripts/build-satellite.mjs. */
export const satelliteUrl = (id: string): string => pictureUrl('satellite', id);

/** What the copies in public/data/panoramas.json need besides the picture. */
interface Saved {
  azimuth: number;
  roads: number[];
  author: string;
  license: string;
}

let list: Promise<Record<string, Saved>> | undefined;

/**
 * The game's smaller copy of a street in the location database, for when Panoramax is
 * slow or refuses. Null when there is none.
 */
export async function savedPanorama(id: string): Promise<Panorama | null> {
  const position = positionOf(id);
  if (!picturesAvailable || !position) return null;
  list ??= fetch(`${import.meta.env.BASE_URL}data/panoramas.json`).then((res) => {
    if (!res.ok) throw new Error(`Could not load the saved panoramas (HTTP ${res.status})`);
    return res.json() as Promise<Record<string, Saved>>;
  });
  const saved = (await list.catch(() => { list = undefined; return undefined; }))?.[id];
  return saved ? {
    id, position, azimuth: saved.azimuth, roads: saved.roads, previewUrl: pictureUrl('panoramax', id),
    attribution: {
      author: saved.author, license: `${saved.license}, resized`,
      url: `https://api.panoramax.xyz/?focus=pic&pic=${id}`,
    },
  } : null;
}
