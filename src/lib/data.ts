import type { Country, GameData, GameLocation } from '../types/game';

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/${path}`);
  if (!res.ok) throw new Error(`Could not load ${path} (HTTP ${res.status})`);
  return res.json() as Promise<T>;
}

interface VideoPlace {
  id: string;
  place: string;
  country: string;
  latitude: number;
  longitude: number;
  seconds: number;
  channel: string;
  channelUrl: string;
}

/** The places of the video mode, in the shape of the others. */
export async function loadVideoPlaces(): Promise<GameLocation[]> {
  const videos = await getJson<VideoPlace[]>('videos.json');
  return videos.map(({ seconds, channel, channelUrl, ...place }) => ({
    ...place, heading: 0, difficulty: 'medium', video: { seconds, channel, channelUrl },
  }));
}

export async function loadGameData(): Promise<GameData> {
  const [db, shapes] = await Promise.all([
    getJson<{ provider: string; locations: GameLocation[] }>('locations.json'),
    getJson<GeoJSON.FeatureCollection<Country['geometry'], Omit<Country, 'geometry'>>>('countries.json'),
  ]);
  return {
    provider: db.provider,
    locations: db.locations,
    countries: new Map(
      shapes.features.map((f) => [f.properties.code, { ...f.properties, geometry: f.geometry }]),
    ),
  };
}
