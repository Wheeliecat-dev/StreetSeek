import type { LatLng } from '../../types/game';
import { boxAround, distanceKm } from '../../lib/geo';
import { getJson } from './http';
import type { ImageryProvider, Panorama, PanoramaTiles } from './ImageryProvider';
import { chooseLinks, roadBearings, type Neighbour } from './links';

const API = import.meta.env.VITE_PANORAMAX_API || 'https://api.panoramax.xyz/api';
const ONLY_360 = `filter=${encodeURIComponent('field_of_view = 360')}`;

interface Item {
  id: string;
  collection?: string;
  geometry: GeoJSON.Point;
  links: { rel: string; id?: string; geometry?: GeoJSON.Point }[];
  assets: Record<string, { href: string } | undefined>;
  asset_templates?: { tiles?: { href: string } };
  properties: {
    license?: string;
    'geovisio:producer'?: string;
    'view:azimuth'?: number;
    'tiles:tile_matrix_sets'?: {
      geovisio?: {
        tileMatrix: { tileWidth: number; tileHeight: number; matrixWidth: number; matrixHeight: number }[];
      };
    };
  };
}

const toLatLng = ({ coordinates: [lng, lat] }: GeoJSON.Point): LatLng => ({ lat, lng });

const search = async (query: string, signal?: AbortSignal): Promise<Item[]> =>
  (await getJson<{ features: Item[] }>(`${API}/search?${query}`, signal)).features;

/** Previous and next picture of the same drive or walk. */
const adjacentTo = (item: Item): Neighbour[] =>
  item.links.flatMap((l) =>
    (l.rel === 'prev' || l.rel === 'next') && l.id && l.geometry
      ? [{ id: l.id, position: toLatLng(l.geometry), sameDrive: true }]
      : [],
  );

const roadsAt = (item: Item): number[] =>
  roadBearings(toLatLng(item.geometry), adjacentTo(item).map((n) => n.position));

function tilesOf(item: Item): PanoramaTiles | undefined {
  const matrix = item.properties['tiles:tile_matrix_sets']?.geovisio?.tileMatrix[0];
  const template = item.asset_templates?.tiles?.href;
  if (!matrix || !template) return undefined;
  return {
    columns: matrix.matrixWidth,
    rows: matrix.matrixHeight,
    tileWidth: matrix.tileWidth,
    tileHeight: matrix.tileHeight,
    url: (c, r) => template.replace('{TileCol}', String(c)).replace('{TileRow}', String(r)),
  };
}

/** Panoramax: open, federated street-level imagery. No key or account needed. */
export class PanoramaxProvider implements ImageryProvider {
  id = 'panoramax';
  name = 'Panoramax';
  /** The drive or walk each opened panorama belongs to. */
  private drives = new Map<string, { collection?: string; adjacent: Neighbour[] }>();

  async getPanorama(id: string, signal?: AbortSignal): Promise<Panorama> {
    const [item] = await search(`limit=1&ids=${encodeURIComponent(id)}`, signal);
    const preview = item?.assets.sd?.href;
    if (!preview) throw new Error('This panorama is no longer available');
    this.drives.set(id, { collection: item.collection, adjacent: adjacentTo(item) });
    return {
      id: item.id,
      position: toLatLng(item.geometry),
      azimuth: item.properties['view:azimuth'] ?? 0,
      roads: roadsAt(item),
      previewUrl: preview,
      tiles: tilesOf(item),
      fullUrl: item.assets.hd?.href,
      attribution: {
        author: item.properties['geovisio:producer'] ?? 'Panoramax contributor',
        license: item.properties.license ?? 'open license',
        url: `https://api.panoramax.xyz/?focus=pic&pic=${item.id}`,
      },
    };
  }

  async getLinks(panorama: Panorama, signal?: AbortSignal) {
    const nearby = await search(`limit=150&${ONLY_360}&bbox=${boxAround(panorama.position, 30)}`, signal);
    const drive = this.drives.get(panorama.id);
    const neighbours: Neighbour[] = nearby.map((i) => ({
      id: i.id,
      position: toLatLng(i.geometry),
      sameDrive: i.collection !== undefined && i.collection === drive?.collection,
      roads: roadsAt(i),
    }));
    const links = chooseLinks(panorama.position, neighbours, 45, panorama.roads);
    // Sparse sequences have their next picture further away than the search box.
    return links.length ? links : chooseLinks(panorama.position, drive?.adjacent ?? [], 200);
  }

  async findNear(position: LatLng, signal?: AbortSignal) {
    const items = await search(`limit=20&${ONLY_360}&bbox=${boxAround(position, 500)}`, signal);
    const distance = (i: Item) => distanceKm(position, toLatLng(i.geometry));
    return items.sort((a, b) => distance(a) - distance(b))[0]?.id ?? null;
  }
}
