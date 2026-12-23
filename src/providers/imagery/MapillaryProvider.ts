import type { LatLng } from '../../types/game';
import { boxAround, distanceKm } from '../../lib/geo';
import { getJson } from './http';
import type { ImageryProvider, Panorama } from './ImageryProvider';
import { chooseLinks } from './links';

const API = 'https://graph.mapillary.com';

interface MapillaryImage {
  id: string;
  geometry: GeoJSON.Point;
  computed_geometry?: GeoJSON.Point;
  compass_angle?: number;
  computed_compass_angle?: number;
  thumb_2048_url?: string;
  thumb_original_url?: string;
  creator?: { username: string };
}

const positionOf = (image: MapillaryImage): LatLng => {
  const [lng, lat] = (image.computed_geometry ?? image.geometry).coordinates;
  return { lat, lng };
};

/** Mapillary: worldwide community imagery. Needs a free client token. */
export class MapillaryProvider implements ImageryProvider {
  id = 'mapillary';
  name = 'Mapillary';
  private token: string;

  constructor(token: string) {
    this.token = token;
  }

  private get<T>(path: string, params: Record<string, string>, signal?: AbortSignal) {
    return getJson<T>(`${API}/${path}?${new URLSearchParams({ access_token: this.token, ...params })}`, signal);
  }

  private async near(position: LatLng, metres: number, signal?: AbortSignal) {
    const { data } = await this.get<{ data: MapillaryImage[] }>('images', {
      fields: 'id,geometry,computed_geometry',
      is_pano: 'true',
      limit: '150',
      bbox: boxAround(position, metres),
    }, signal);
    return data.map((i) => ({ id: i.id, position: positionOf(i) }));
  }

  async getPanorama(id: string, signal?: AbortSignal): Promise<Panorama> {
    const image = await this.get<MapillaryImage>(id, {
      fields:
        'id,geometry,computed_geometry,compass_angle,computed_compass_angle,thumb_2048_url,thumb_original_url,creator',
    }, signal);
    if (!image.thumb_2048_url) throw new Error('This panorama is no longer available');
    return {
      id: image.id,
      position: positionOf(image),
      azimuth: image.computed_compass_angle ?? image.compass_angle ?? 0,
      previewUrl: image.thumb_2048_url,
      fullUrl: image.thumb_original_url,
      attribution: {
        author: image.creator?.username ?? 'Mapillary contributor',
        license: 'CC-BY-SA-4.0',
        url: `https://www.mapillary.com/app/?pKey=${image.id}`,
      },
    };
  }

  async getLinks(panorama: Panorama, signal?: AbortSignal) {
    return chooseLinks(panorama.position, await this.near(panorama.position, 30, signal), 45);
  }

  async findNear(position: LatLng, signal?: AbortSignal) {
    const found = await this.near(position, 500, signal);
    const distance = (n: { position: LatLng }) => distanceKm(position, n.position);
    return found.sort((a, b) => distance(a) - distance(b))[0]?.id ?? null;
  }
}
