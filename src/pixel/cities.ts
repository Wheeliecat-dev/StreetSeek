/** What a world.mjs exports. x is right, y is up, z is away from you at the start, all in metres. */
export type Point = [number, number, number];
export interface Texture { levels: { w: number; h: number; d: Uint8Array | Uint8ClampedArray }[] }
/** A flat piece: corners from top left, clockwise. */
export interface Quad { tex: Texture; p: Point[]; light?: number; clue?: string; sway?: number; uv?: [number, number]; flat?: number | boolean }
/** Something that always turns towards you. */
export interface Sprite { tex: Texture; x: number; y: number; z: number; w: number; h: number; light: number; clue?: string; flat?: undefined }
export interface Clue {
  id: string;
  name: string;
  /** Shows while playing and names no country. */
  see: string;
  /** Explains the clue after the guess. */
  tell: string;
  /** How close you must be, in metres. */
  reach: number;
  /** Large things, which small clues in front of them beat. */
  wide?: boolean;
}
type Box = [x0: number, x1: number, z0: number, z1: number];
export interface World {
  ANSWER: { lat: number; lng: number; country: string; name: string };
  CLUES: Clue[];
  SKY: { tex: Texture; top: number; below: string; clue: { id: string; az: [number, number]; el: [number, number] } };
  START: { x: number; z: number; yaw: number; pitch: number };
  /** Where you can walk, and what stands in the way there. */
  areas: Box[];
  solid: Box[];
  quads: Quad[];
  sprites: Sprite[];
  pigeons: { i: number; home: Point; up: number; s: Sprite }[];
  groundAt: (x: number, z: number) => number;
  /** Moves the people. */
  tick?: (seconds: number, me: { x: number; z: number }) => void;
}

export interface City {
  id: string;
  /** Only for the debug menu. */
  name: string;
  /** The compass bearing of the z direction, in degrees. Where something known is on the horizon, it is really there. */
  north: number;
  load: () => Promise<World>;
}

const city = (id: string, name: string, north: number, load: () => Promise<unknown>): City =>
  ({ id, name, north, load: load as () => Promise<World> });

export const CITIES: City[] = [
  city('lisbon', 'Lisbon', 218, () => import('./lisbon/world.mjs')),
  city('kyiv', 'Kyiv', 261, () => import('./kyiv/world.mjs')),
  city('warsaw', 'Warsaw', 254, () => import('./warsaw/world.mjs')),
  city('petersburg', 'St Petersburg', 19, () => import('./petersburg/world.mjs')),
  city('london', 'London', 348, () => import('./london/world.mjs')),
  city('paris', 'Paris', 62, () => import('./paris/world.mjs')),
  city('berlin', 'Berlin', 181, () => import('./berlin/world.mjs')),
  city('rome', 'Rome', 330, () => import('./rome/world.mjs')),
  city('amsterdam', 'Amsterdam', 68, () => import('./amsterdam/world.mjs')),
  city('rotterdam', 'Rotterdam', 187, () => import('./rotterdam/world.mjs')),
  city('frankivsk', 'Ivano-Frankivsk', 315, () => import('./frankivsk/world.mjs')),
  city('belgrade', 'Belgrade', 118, () => import('./belgrade/world.mjs')),
  city('vegas', 'Las Vegas', 206, () => import('./vegas/world.mjs')),
  city('amsterdam', 'Amsterdam', 71, () => import('./amsterdam/world.mjs')),
  city('rotterdam', 'Rotterdam', 179, () => import('./rotterdam/world.mjs')),
  city('frankivsk', 'Ivano-Frankivsk', 354, () => import('./frankivsk/world.mjs')),
  city('belgrade', 'Belgrade', 127, () => import('./belgrade/world.mjs')),
  city('vegas', 'Las Vegas', 208, () => import('./vegas/world.mjs')),
];
