import type L from 'leaflet';
import type { Country, LatLng } from '../types/game';

/** A city on the map. Compare them by identity. */
export interface MapCity {
  /** Name. */
  n: string;
  /** Country code. */
  c: string;
  at: [lat: number, lng: number];
  /** People. */
  p: number;
}
export interface PixelMap {
  map: L.Map;
  /** Lights up the city that is chosen now, or nothing. */
  choose(city: MapCity | null): void;
  /** Shows one or more rounds. It ends choosing on this map. */
  results(rounds: { guess: MapCity | null; answer: MapCity; /** Of the player, in a duel. */ colour?: string }[]): void;
  remove(): void;
}
interface Options {
  /** Runs for every click, with null where there is no city. */
  pick?: (city: MapCity | null) => void;
  view?: { center: [number, number]; zoom: number };
}

/** The home-made pixel world. Call remove() when it is no longer needed. */
export function pixelMap(container: HTMLElement, countries: Map<string, Country>, options?: Options): Promise<PixelMap>;
/** Loads the map once for a visit. */
export function loadWorld(countries: Map<string, Country>): Promise<{ cities: MapCity[] }>;
/** The city that a street belongs to. */
export function cityOf(world: { cities: MapCity[] }, at: LatLng): MapCity;
