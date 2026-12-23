import type { LatLng } from '../../types/game';
import { angleBetween, bearing, distanceKm } from '../../lib/geo';
import type { PanoramaLink } from './ImageryProvider';

export interface Neighbour {
  id: string;
  position: LatLng;
  /** Taken on the same drive or walk as the panorama the player is in. */
  sameDrive?: boolean;
  /** Bearings the road takes at this picture, when known. */
  roads?: number[];
}

const STEP = 14;
const MIN_STEP = 5;
const MIN_ANGLE = 50;
const MAX_LINKS = 5;
/** How many metres nearer to the ideal step a picture of another drive must be. */
const OTHER_DRIVE_PENALTY = 15;
/** A picture further off its own road's line than this lies beside us, not ahead. */
const MAX_OFF_ROAD = 35;
/** Closer pictures say little about direction: GPS is off by a few metres. */
const MIN_ROAD_BASE = 3;
const MAX_ROAD_BASE = 60;

const nearest = (to: number, bearings: number[]): number | undefined =>
  [...bearings].sort((a, b) => angleBetween(a, to) - angleBetween(b, to))[0];

/** Directions of the road, from the previous and next picture of the same drive. */
export function roadBearings(from: LatLng, adjacent: LatLng[]): number[] {
  return adjacent
    .filter((to) => {
      const metres = distanceKm(from, to) * 1000;
      return metres >= MIN_ROAD_BASE && metres <= MAX_ROAD_BASE;
    })
    .map((to) => bearing(from, to));
}

/** Some cameras are mounted sideways: look along the road instead of at the kerb. */
export function faceRoad(heading: number, roads: number[] = []): number {
  const road = nearest(heading, roads);
  return road !== undefined && angleBetween(road, heading) > MAX_OFF_ROAD ? road : heading;
}

function followsRoad(direction: number, roads: number[] = []): boolean {
  return (
    !roads.length ||
    roads.some((r) => Math.min(angleBetween(r, direction), angleBetween(r + 180, direction)) <= MAX_OFF_ROAD)
  );
}

/**
 * Turns a cloud of nearby pictures into a few clear directions. Pictures of the
 * same drive come first. Another drive in the next lane is a few metres to the
 * side, so its arrow is drawn along our own road when it leads the same way.
 */
export function chooseLinks(
  from: LatLng,
  neighbours: Neighbour[],
  maxDistance: number,
  roads: number[] = [],
): PanoramaLink[] {
  const ranked = neighbours
    .map(({ id, position, sameDrive, roads: theirs }) => {
      const direction = bearing(from, position);
      const distance = distanceKm(from, position) * 1000;
      const road = sameDrive ? undefined : nearest(direction, roads);
      return {
        link: {
          id,
          bearing: road !== undefined && angleBetween(road, direction) <= MAX_OFF_ROAD ? road : direction,
          distance,
        },
        onRoad: followsRoad(direction, theirs),
        rank: Math.abs(distance - STEP) + (sameDrive ? 0 : OTHER_DRIVE_PENALTY),
      };
    })
    .filter(({ link }) => link.distance >= MIN_STEP && link.distance <= maxDistance)
    .sort((a, b) => a.rank - b.rank);
  const links: PanoramaLink[] = [];
  for (const { link, onRoad } of ranked) {
    if (links.length >= MAX_LINKS) break;
    if (onRoad && links.every((l) => angleBetween(l.bearing, link.bearing) >= MIN_ANGLE)) links.push(link);
  }
  return links;
}
