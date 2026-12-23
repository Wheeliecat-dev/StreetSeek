import type { LatLng } from '../../types/game';
import { angleBetween, bearing, distanceKm } from '../../lib/geo';
import type { PanoramaLink } from './ImageryProvider';

export interface Neighbour {
  id: string;
  position: LatLng;
}

const STEP = 14;
const MIN_STEP = 5;
const MIN_ANGLE = 50;
const MAX_LINKS = 5;

/** Turns a cloud of nearby pictures into a few clear directions. */
export function chooseLinks(from: LatLng, neighbours: Neighbour[], maxDistance: number): PanoramaLink[] {
  const ranked = neighbours
    .map(({ id, position }) => ({
      id,
      bearing: bearing(from, position),
      distance: distanceKm(from, position) * 1000,
    }))
    .filter((l) => l.distance >= MIN_STEP && l.distance <= maxDistance)
    .sort((a, b) => Math.abs(a.distance - STEP) - Math.abs(b.distance - STEP));
  const links: PanoramaLink[] = [];
  for (const link of ranked) {
    if (links.length >= MAX_LINKS) break;
    if (links.every((l) => angleBetween(l.bearing, link.bearing) >= MIN_ANGLE)) links.push(link);
  }
  return links;
}
