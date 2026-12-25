import type { World } from './cities';

/** Fixes wide scenery in its place, so that it does not turn with the camera. Changes the world and returns it. */
export function still(world: World): World;
