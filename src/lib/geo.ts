import type { Country, LatLng } from '../types/game';

const RAD = Math.PI / 180;

/** Haversine distance in kilometres. */
export function distanceKm(a: LatLng, b: LatLng): number {
  const h =
    Math.sin(((b.lat - a.lat) * RAD) / 2) ** 2 +
    Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(((b.lng - a.lng) * RAD) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Initial bearing from a to b, in degrees clockwise from north. */
export function bearing(a: LatLng, b: LatLng): number {
  const dLng = (b.lng - a.lng) * RAD;
  const y = Math.sin(dLng) * Math.cos(b.lat * RAD);
  const x =
    Math.cos(a.lat * RAD) * Math.sin(b.lat * RAD) -
    Math.sin(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.cos(dLng);
  return (Math.atan2(y, x) / RAD + 360) % 360;
}

/** Smallest absolute difference between two bearings, 0 to 180. */
export function angleBetween(a: number, b: number): number {
  return Math.abs(((a - b + 540) % 360) - 180);
}

/** Wraps a longitude into -180..180 (Leaflet lets users pan past the date line). */
export function wrapLng(lng: number): number {
  return ((((lng + 180) % 360) + 360) % 360) - 180;
}

export function boxAround({ lat, lng }: LatLng, metres: number): string {
  const dLat = metres / 111_320;
  const dLng = dLat / Math.max(0.05, Math.cos(lat * RAD));
  return [lng - dLng, lat - dLat, lng + dLng, lat + dLat].map((n) => n.toFixed(6)).join(',');
}

function inRing({ lat, lng }: LatLng, ring: GeoJSON.Position[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Distance to the edge of a ring in degrees, close enough for a few kilometres. */
function degreesFromRing({ lat, lng }: LatLng, ring: GeoJSON.Position[]): number {
  let nearest = Infinity;
  for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = ring[i - 1];
    const dx = ring[i][0] - ax;
    const dy = ring[i][1] - ay;
    const along = Math.max(0, Math.min(1, ((lng - ax) * dx + (lat - ay) * dy) / (dx * dx + dy * dy || 1)));
    nearest = Math.min(nearest, Math.hypot(ax + along * dx - lng, ay + along * dy - lat));
  }
  return nearest;
}

const polygonsOf = ({ geometry }: Country): GeoJSON.Position[][][] =>
  geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;

/**
 * Borders are simplified, which leaves some harbours and headlands outside.
 * Those count for the nearest country within this many degrees, about 10 km.
 */
const COAST_DEGREES = 0.1;

export function countryAt(point: LatLng, countries: Iterable<Country>): string | null {
  const all = [...countries];
  for (const country of all) {
    const { code } = country;
    for (const [outer, ...holes] of polygonsOf(country)) {
      if (outer && inRing(point, outer) && !holes.some((h) => inRing(point, h))) return code;
    }
  }
  let nearest: string | null = null;
  let distance = COAST_DEGREES;
  for (const country of all) {
    for (const ring of polygonsOf(country).flat()) {
      const d = degreesFromRing(point, ring);
      if (d < distance) {
        distance = d;
        nearest = country.code;
      }
    }
  }
  return nearest;
}
