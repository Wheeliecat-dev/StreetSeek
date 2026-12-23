import type { Country, GameData, GameLocation } from '../types/game';

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/${path}`);
  if (!res.ok) throw new Error(`Could not load ${path} (HTTP ${res.status})`);
  return res.json() as Promise<T>;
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
