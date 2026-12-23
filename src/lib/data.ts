import type { Country, GameData, GameLocation } from '../types/game';
import { unscramble } from './scramble';

async function get(path: string): Promise<Response> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/${path}`);
  if (!res.ok) throw new Error(`Could not load ${path} (HTTP ${res.status})`);
  return res;
}

const getJson = async <T>(path: string): Promise<T> => (await get(path)).json() as Promise<T>;

/** The places of the video mode, for guests. The server picks them for signed-in players. */
export async function loadVideoPlaces(): Promise<GameLocation[]> {
  return JSON.parse(unscramble(await (await get('videos.txt')).text())) as GameLocation[];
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
