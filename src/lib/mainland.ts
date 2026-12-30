import type { Country, LatLng } from '../types/game';
import { outerRings } from './globe';

type Ring = GeoJSON.Position[];

const EARTH_KM = 6371;
const RAD = Math.PI / 180;
/** Plenty to tell distances apart, and quick for the longest coasts. */
const MAX_POINTS = 700;

const span = (ring: Ring) => {
  const xs = ring.map((p) => p[0]);
  const ys = ring.map((p) => p[1]);
  return { left: Math.min(...xs), right: Math.max(...xs), bottom: Math.min(...ys), top: Math.max(...ys) };
};
type Span = ReturnType<typeof span>;

interface Mainland { rings: Ring[]; largest: Ring; box: Span }
const known = new Map<string, Mainland>();

/** The largest piece of land of a country with the islands around it, without parts overseas. */
function mainlandOf(country: Country): Mainland {
  const seen = known.get(country.code);
  if (seen) return seen;
  const all = outerRings(country).map((ring) => ({ ring, box: span(ring) }));
  const area = ({ box }: { box: Span }) => (box.right - box.left) * (box.top - box.bottom);
  const main = all.reduce((a, b) => (area(b) > area(a) ? b : a));
  const { left, right, bottom, top } = main.box;
  const margin = 0.35 * Math.max(right - left, top - bottom);
  const kept = all.filter(({ box }) =>
    box.left >= left - margin && box.right <= right + margin && box.bottom >= bottom - margin && box.top <= top + margin);
  const found = { rings: kept.map((r) => r.ring), largest: main.ring, box: span(kept.flatMap((r) => r.ring)) };
  known.set(country.code, found);
  return found;
}

/** The corners of a box around some countries, for showing them on a map. */
export const cornersOf = (countries: Country[]): LatLng[] => countries.flatMap((c) => {
  const { left, right, bottom, top } = mainlandOf(c).box;
  return [{ lat: bottom, lng: left }, { lat: top, lng: right }];
});

/**
 * The corners of a box around the mainland and every nearby piece of land with a street
 * on it, such as both halves of Malaysia. Parts far overseas would shrink the rest too much.
 */
export function playCornersOf(country: Country, streets: LatLng[]): LatLng[] {
  const { box } = mainlandOf(country);
  const reach = Math.max(0.5, box.right - box.left, box.top - box.bottom);
  const parts = outerRings(country).map(span).filter((b) =>
    b.left >= box.left - reach && b.right <= box.right + reach && b.bottom >= box.bottom - reach && b.top <= box.top + reach
    && streets.some(({ lat, lng }) => lng >= b.left && lng <= b.right && lat >= b.bottom && lat <= b.top));
  return [box, ...parts].flatMap((b) => [{ lat: b.bottom, lng: b.left }, { lat: b.top, lng: b.right }]);
}

/** Too small to see on a map of the world. */
export const isTiny = (country: Country): boolean => {
  const { left, right, bottom, top } = mainlandOf(country).box;
  return Math.max(right - left, top - bottom) < 1.5;
};

/** The middle of the largest piece of land. */
export function middleOf(country: Country): LatLng {
  const { largest } = mainlandOf(country);
  const [x0, y0] = largest[0];
  let [area, x, y] = [0, 0, 0];
  for (let i = 1; i < largest.length; i++) {
    const [ax, ay] = [largest[i - 1][0] - x0, largest[i - 1][1] - y0];
    const [bx, by] = [largest[i][0] - x0, largest[i][1] - y0];
    const cross = ax * by - bx * ay;
    area += cross;
    x += (ax + bx) * cross;
    y += (ay + by) * cross;
  }
  return area ? { lat: y0 + y / (3 * area), lng: x0 + x / (3 * area) } : { lat: y0, lng: x0 };
}

function pointsOf(country: Country): number[][] {
  const all = mainlandOf(country).rings.flat();
  const every = Math.ceil(all.length / MAX_POINTS);
  return all.filter((_, i) => i % every === 0).map(([lng, lat]) => [
    Math.cos(lat * RAD) * Math.cos(lng * RAD), Math.cos(lat * RAD) * Math.sin(lng * RAD), Math.sin(lat * RAD),
  ]);
}

/** Kilometres between the nearest edges of two countries. */
export function gapKm(a: Country, b: Country): number {
  const others = pointsOf(b);
  let nearest = -1;
  for (const [x, y, z] of pointsOf(a)) {
    for (const [u, v, w] of others) nearest = Math.max(nearest, x * u + y * v + z * w);
  }
  return Math.acos(Math.min(1, nearest)) * EARTH_KM;
}

const NAMES = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];

/** The way to go on a flat map, over the date line when that is shorter. */
export function directionTo(from: Country, to: Country): { name: string; degrees: number } {
  const [a, b] = [middleOf(from), middleOf(to)];
  const height = (lat: number) => Math.log(Math.tan((45 + lat / 2) * RAD));
  const across = (((b.lng - a.lng + 540) % 360) - 180) * RAD;
  const degrees = (Math.atan2(across, height(b.lat) - height(a.lat)) / RAD + 360) % 360;
  const eighth = Math.round(degrees / 45) % 8;
  return { name: NAMES[eighth], degrees: eighth * 45 };
}
