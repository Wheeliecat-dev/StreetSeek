import type { Country, GameData, GameLocation, LatLng } from '../types/game';
import { LANGUAGE } from './language';
import { unscramble } from './scramble';

async function get(path: string): Promise<Response> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/${path}`);
  if (!res.ok) throw new Error(`Could not load ${path} (HTTP ${res.status})`);
  return res;
}

const getJson = async <T>(path: string): Promise<T> => (await get(path)).json() as Promise<T>;

/** Countries of which the full name in other languages is more of a legal text. */
const SHORT = new Set(['HK', 'MO', 'PS']);

/** The name in the player's language. The game's own English names stay as they are. */
function countryName(code: string, english: string): string {
  if (LANGUAGE === 'en') return english;
  const names = new Intl.DisplayNames(LANGUAGE, { type: 'region', style: SHORT.has(code) ? 'short' : 'long', fallback: 'none' });
  return names.of(code) ?? english;
}

/** The places of the video mode, for guests. The server picks them for signed-in players. */
export async function loadVideoPlaces(): Promise<GameLocation[]> {
  return JSON.parse(unscramble(await (await get('videos.txt')).text())) as GameLocation[];
}

const positions = new Map<string, LatLng>();

/** Where a street in the location database is. Signed-in rounds only carry its id. */
export const positionOf = (id: string): LatLng | undefined => positions.get(id);

export async function loadGameData(): Promise<GameData> {
  const [db, shapes] = await Promise.all([
    getJson<{ provider: string; locations: GameLocation[] }>('locations.json'),
    getJson<GeoJSON.FeatureCollection<Country['geometry'], Omit<Country, 'geometry'>>>('countries.json'),
  ]);
  for (const l of db.locations) positions.set(l.id, { lat: l.latitude, lng: l.longitude });
  return {
    provider: db.provider,
    locations: db.locations,
    countries: new Map(
      shapes.features.map((f) => [f.properties.code, { ...f.properties, name: countryName(f.properties.code, f.properties.name), english: f.properties.name, geometry: f.geometry }]),
    ),
  };
}
