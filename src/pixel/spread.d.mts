import type { World } from './cities';

/** Gives the clues of a street more room, in place. ahead: false takes no houses from beyond the walk. */
export function spread(world: World, options?: { parts?: number; room?: number; ahead?: boolean }): World;
