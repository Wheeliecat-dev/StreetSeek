import type { LatLng } from '../types/game';

type Point = [x: number, y: number, z: number];
export interface Model {
  tris: { p: [Point, Point, Point]; tone: number }[];
  lines: { a: Point; b: Point; weight: number }[];
}
export interface Landmark {
  id: string;
  name: string;
  /** What counts next to the shown name. */
  names: string[];
  /** Absent for a landmark outside a city, such as a mountain. */
  city?: string;
  cities?: string[];
  /** The countries that count, the shown one first. */
  codes: string[];
  at: LatLng;
  yaw: number;
  /** Free, and each one gives away more than the one before. */
  tips: [string, string, string];
  build: () => Model;
}
export const LANDMARKS: Landmark[];
