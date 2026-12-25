// A sprite turns with the camera. That is fine for a tree or a tower, but a castle or a skyline swings around visibly.
// This puts everything wide down as a fixed picture that faces the start.
const WIDE = 40, STEEP = 0.35;

/** Changes the world in place and returns it. Call it last, when nothing moves the scenery any more. */
export function still(world) {
  const { START, areas, quads, sprites } = world;
  for (let i = sprites.length - 1; i >= 0; i--) {
    const { tex, x, y, z, w, h, light = 1, clue } = sprites[i];
    if (w < WIDE) continue;
    const far = Math.hypot(x - START.x, z - START.z), dx = (x - START.x) / far, dz = (z - START.z) / far;
    // From a place where you would see the picture too much from the side, it is better that it turns.
    const flat = areas.some(([a, b, c, d]) => [[a, c], [b, c], [a, d], [b, d]].some(([X, Z]) => ((x - X) * dx + (z - Z) * dz) / Math.hypot(x - X, z - Z) < STEEP));
    if (flat) continue;
    const X = (dz * w) / 2, Z = (-dx * w) / 2;
    quads.push({ tex, p: [[x - X, y + h, z - Z], [x + X, y + h, z + Z], [x + X, y, z + Z], [x - X, y, z - Z]], light, clue, sway: 0, uv: [1, 1] });
    sprites.splice(i, 1);
  }
  return world;
}
