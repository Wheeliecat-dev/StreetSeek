import { move, steps, table } from './kit.mjs';

/* Parts of the statues. */

/** A robed figure that faces +z: [height, half width, half depth, x, z] from the hem to the neck. */
export function robed(m, rows, { n = 28, folds = 7, deep = 0.09, fade = 0.7, weight = 0.75 } = {}) {
  const top = rows.at(-1)[0];
  const levels = steps(rows[0][0], top, 18);
  m.skin(levels.map((y) => {
    const [rx, rz, cx = 0, cz = 0] = table(rows.map((r) => [r[0], r[1], r[2], r[3] ?? 0, r[4] ?? 0]), y);
    return Array.from({ length: n }, (_, i) => {
      const a = i / n * Math.PI * 2;
      const fold = 1 + deep * Math.max(0, 1 - y / top / fade) * Math.sin(a * folds + y * 0.05);
      return [cx + rx * fold * Math.cos(a), y, cz + rz * fold * Math.sin(a)];
    });
  }), { closed: true, across: 2, weight });
}
/** A head of radius r with a face to +z. */
export function head(m, x, y, z, r, hair = true) {
  m.put(move(x, y, z), () => {
    m.loft([[-1.5, 0.55, 0.55], [-1, 0.6, 0.62], [-0.8, 0.72, 0.85, 0, 0.12], [-0.2, 0.95, 1.02], [0.5, 0.95, 1.05], [1, 0.7, 0.8], [1.25, 0.1, 0.1]].map((q) => q.map((v) => v * r)), 14, { across: 2, weight: 0.7 });
    m.path([[0, 0.35, 1.06], [0, -0.15, 1.32], [0, -0.22, 1.02]].map((q) => q.map((v) => v * r)), 1.2);
    for (const s of [-1, 1]) m.path([[0.15 * s, 0.32, 1.1], [0.65 * s, 0.34, 0.85]].map((q) => q.map((v) => v * r)), 1.2);
    m.path([[-0.28, -0.52, 1.02], [0.28, -0.52, 1.02]].map((q) => q.map((v) => v * r)), 1.1);
    if (hair) m.loft([[-0.5, 0.95, 0.7, 0, -0.55], [0.2, 1.1, 0.95, 0, -0.35], [0.9, 0.95, 0.95, 0, -0.2], [1.35, 0.35, 0.4, 0, -0.15]].map((q) => q.map((v) => v * r)), 12, { weight: 0.7 });
  });
}
