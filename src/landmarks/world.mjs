import { head, robed } from './figure.mjs';
import { kit, mix, move, ring, rough, steps, table, turn } from './kit.mjs';

/* Landmarks outside Europe. Sizes are in metres, and close to the real ones unless a comment says otherwise. */

const { PI, sin, cos, abs, sqrt, hypot, exp, cosh, max, min } = Math;
const times = (n, draw) => { for (let i = 0; i < n; i++) draw(i); };

/** Statue of Liberty, New York: 93 m with its base. */
export function liberty() {
  const m = kit();
  // The old fort in the shape of a star.
  const star = (y, k) => Array.from({ length: 22 }, (_, i) => { const a = i / 22 * PI * 2; const r = (i % 2 ? 24 : 34) * k; return [r * sin(a), y, r * cos(a)]; });
  m.skin([star(0, 1), star(9, 0.96), star(10, 0.98)], { closed: true, weight: 1.1 });
  m.put(move(0, 10, 0), () => m.face(ring(23, 0, 22)));
  m.stack([[10, 13.5], [15, 12.5], [17, 11.2]], { weight: 1 });
  m.stack([[17, 10], [24, 9.4], [25.4, 10.6], [27, 10.2], [38, 8.4], [39.5, 9.6], [42, 9.6], [42.1, 8], [47, 7.6]], { weight: 1.1 });
  m.sides(() => { times(4, (i) => m.box(-5.6 + i * 3, -4.4 + i * 3, 28, 37.4, 8.4, 9.6, { weight: 0.8 })); for (const x of [-7, 7]) m.line([x, 17.5, 9.9], [x, 24, 9.5], 0.8); m.arch(0, 17, 3, 5.6, 10, { flat: true }); });
  m.put(move(0, 47, 0), () => {
    robed(m, [[0, 5, 4.6], [2, 4.7, 4.2], [10, 4.3, 3.8], [16, 4.1, 3.5], [20, 3.9, 3.2], [24, 4.1, 2.9], [26.6, 3.6, 2.4], [28, 1.6, 1.5], [29.2, 1.15, 1.2]], { n: 32, folds: 9, deep: 0.16, fade: 0.9 });
    // The cloak over her left shoulder.
    for (const k of [0, 1, 2, 3]) m.path(steps(0, 1, 8).map((t) => [mix(3.4, -3.6, t), mix(26, 13, t) - k * 1.8 * (1 - t * 0.4), 3.7 - abs(t - 0.45) * 2.4]), k ? 0.8 : 1.4);
    head(m, 0, 31.4, 0.2, 1.75);
    // The crown with its seven rays.
    m.revolve([[1.95, 32.6], [2.15, 33.6]], 16, { cz: 0.1, across: 2, weight: 1.2 });
    times(7, (i) => { const a = (i - 3) * 0.44; const dir = [sin(a), cos(a)]; m.line([dir[0] * 2.1, 33.6, 0.3 + abs(dir[0]) * -0.2], [dir[0] * 5.2, 33.8 + dir[1] * 3.1, 0.2], 2.2); });
    // Her right arm with the torch.
    m.limb([[-3, 26, 0, 1.75], [-4.9, 28.6, 0.4, 1.5], [-5.7, 32, 0.8, 1.15], [-6, 36, 1, 0.85], [-6.1, 37.6, 1, 0.8]], 9, { weight: 0.7 });
    m.revolve([[0.5, 35.6], [0.6, 38.4], [1.6, 39.6], [1.7, 40.6], [1, 40.6], [0.9, 41.4]], 10, { cx: -6.1, cz: 1, weight: 0.9 });
    m.revolve([[0.8, 41.4], [1.15, 42.4], [0.8, 43.8], [0.05, 46]], 8, { cx: -6.1, cz: 1, weight: 1 });
    // Her left arm with the tablet.
    m.limb([[3.2, 25.6, 0.2, 1.7], [4.9, 22, 0.8, 1.45], [4.9, 19.6, 2.2, 1.2], [3.8, 19.2, 4, 0.9]], 9, { weight: 0.7 });
    m.put(move(4.5, 22.6, 3.5), () => m.put(turn(34), () => m.put(([x, y, z]) => [x, y - z * 0.1, z - y * 0.14], () => { m.box(-2, 2, -3.6, 3.6, -0.4, 0.4, { weight: 1.4 }); for (const y of [1.2, 0, -1.2]) m.line([-1.2, y, 0.42], [1.2, y, 0.42], 0.6); })));
  });
  return m;
}

/** Walls with upright bands of windows, for a tower with a square plan. */
const banded = (m, x, z, y0, y1, gap, weight = 1.1) => {
  m.box(-x, x, y0, y1, -z, z, { weight });
  for (const [w, d, a] of [[x, z, 0], [z, x, 90], [x, z, 180], [z, x, 270]]) m.put(turn(a), () => { const n = max(2, Math.round(w * 2 / gap)); times(n - 1, (i) => m.line([mix(-w, w, (i + 1) / n), y0, d], [mix(-w, w, (i + 1) / n), y1, d], 0.45)); });
};

/** Empire State Building, New York, 443 m. */
export function empire() {
  const m = kit();
  banded(m, 64, 29, 0, 24, 8);
  banded(m, 48, 27, 24, 78, 7);
  banded(m, 40, 24, 78, 100, 7);
  banded(m, 33, 20.5, 100, 270, 5.5);
  banded(m, 22, 24, 78, 300, 5.5);
  banded(m, 27, 17.5, 270, 300, 5.5);
  banded(m, 21, 19, 300, 320, 5.5);
  m.box(-17, 17, 320, 327, -13, 13);
  for (const y of [130, 165, 200, 235]) for (const [x, z] of [[33.1, 20.6], [22.1, 24.1]]) m.path([[-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z]], 0.4, true);
  // The mast that was meant for airships.
  m.stack([[327, 9], [334, 7.5]]);
  m.revolve([[5.6, 334], [5.2, 366], [6.2, 367], [6.2, 370], [5, 372], [3.4, 379], [1.6, 383]], 12, { weight: 1 });
  m.sides(() => { const wing = [[5.2, 334, 0], [8.4, 334, 0], [7.6, 352, 0], [5.6, 366, 0]]; m.face(wing); m.path(wing, 1.2, true); });
  m.revolve([[1.6, 383], [1.4, 404], [0.8, 405], [0.6, 425]], 6, { weight: 0.9 });
  m.line([0, 425, 0], [0, 443, 0], 1.6);
  return m;
}

/** Golden Gate Bridge, San Francisco. The towers are 227 m. The span is half as long as in reality. */
export function goldengate() {
  const m = kit();
  const [SPAN, DECK, TOP] = [310, 67, 227];
  for (const s of [-1, 1]) m.put(move(s * SPAN, 0, 0), () => {
    m.revolve([[34, -4], [32, 8]], 20, { across: 2, weight: 0.9 });
    m.face(ring(32, 8, 20));
    for (const z of [-17, 17]) m.stack([[8, 8.5, 6], [DECK, 8.5, 6], [DECK + 0.1, 7.4, 5.2], [112, 7.4, 5.2], [112.1, 6.4, 4.5], [152, 6.4, 4.5], [152.1, 5.4, 3.8], [190, 5.4, 3.8], [190.1, 4.4, 3.2], [TOP, 4.4, 3.2]], { cz: z, weight: 1.1 });
    for (const [y, h, x] of [[104, 11, 6.4], [145, 10, 5.4], [183, 9, 4.6], [217, 9, 3.8]]) { m.box(-x, x, y, y + h, -14, 14, { weight: 1.1 }); for (const f of [-x, x]) times(5, (i) => m.line([f, y, -10 + i * 5], [f, y + h, -10 + i * 5], 0.5)); }
    for (const x of [-6, 6]) for (const [a, b] of [[10, 34], [34, 58]]) { m.line([x, a, -12], [x, b, 12], 1.2); m.line([x, a, 12], [x, b, -12], 1.2); }
  });
  const END = 560;
  // The deck with its truss.
  m.box(-END, END, DECK - 1.5, DECK + 1, -14, 14, { weight: 1 });
  for (const z of [-14, 14]) { m.line([-END, DECK - 9, z], [END, DECK - 9, z], 0.9); times(70, (i) => { const [a, b] = [mix(-END, END, i / 70), mix(-END, END, (i + 1) / 70)]; m.line([a, DECK - 9, z], [(a + b) / 2, DECK - 1.5, z], 0.45); m.line([(a + b) / 2, DECK - 1.5, z], [b, DECK - 9, z], 0.45); }); }
  // Two great cables and their hangers.
  const cable = (x) => (abs(x) <= SPAN ? DECK + 6 + (TOP - DECK - 4) * (x / SPAN) ** 2 : mix(TOP + 2, DECK + 2, ((abs(x) - SPAN) / (END - 60 - SPAN)) ** 0.86));
  for (const z of [-17, 17]) {
    const E = END - 60;
    m.path(steps(-E, E, 80).map((x) => [x, cable(x), z]), 1.7);
    times(79, (i) => { const x = mix(-E, E, (i + 1) / 80); m.line([x, cable(x), z], [x, DECK, z], 0.5); });
  }
  for (const s of [-1, 1]) for (const x of [END - 50, END - 5]) m.box(s * x - 9, s * x + 9, -4, DECK + 8, -17, 17, { weight: 1 });
  times(30, (i) => { const [x, z] = [rough(i, 7) * 940, rough(i, 8) * 330]; m.line([x - 22, -4, z], [x + 22, -4, z], 0.5); });
  return m;
}

/** Space Needle, Seattle, 184 m. */
export function needle() {
  const m = kit();
  // Three pairs of legs, pinched in the middle.
  const reach = (y) => table([[0, 18.5], [30, 12.6], [60, 8.8], [90, 6.4], [112, 5.6], [130, 6.6], [148, 11]], y)[0];
  const ys = [0, 15, 30, 45, 60, 75, 90, 102, 114, 126, 138, 148];
  times(3, (i) => m.put(turn(i * 120), () => {
    for (const s of [-1, 1]) m.limb(ys.map((y) => [s * mix(4.4, 1.6, min(1, y / 105)), y, reach(y), 1]), 4, { weight: 0.9 });
    for (const y of ys.slice(1, -1)) { const w = mix(4.4, 1.6, min(1, y / 105)); m.line([-w, y, reach(y)], [w, y, reach(y)], 1); }
  }));
  m.revolve([[3, 0], [3, 150]], 6, { weight: 0.8 });
  for (const s of [-1, 1]) m.line([s * 1.2, 0, 3.4], [s * 1.2, 150, 3.4], 0.7);
  m.revolve([[13.6, 29], [15.4, 30.5], [15.4, 33], [12, 35]], 24, { across: 2, weight: 1 });
  m.face(ring(12, 35, 24));
  // The flying saucer.
  m.revolve([[8, 147], [14.6, 151.5], [15.2, 154.5]], 36, { across: 2, weight: 0.9 });
  m.revolve([[15.2, 154.5], [21, 156.4], [21, 157.2], [16, 158.4], [16, 161], [18, 161.5], [13, 164], [6, 166.6], [4.4, 169], [4.4, 171]], 36, { across: 2, weight: 0.9 });
  times(48, (i) => { const a = i / 48 * PI * 2; m.line([15 * cos(a), 155, 15 * sin(a)], [21 * cos(a), 156.6, 21 * sin(a)], 0.5); });
  m.stack([[171, 2], [174, 0.9], [184, 0.12]], { weight: 1.2 });
  m.revolve([[17, -1], [17, 0], [9, 0], [9, 8], [10, 8.6]], 24, { across: 3, weight: 0.8 });
  return m;
}

/** Gateway Arch, St. Louis: 192 m high and 192 m wide. */
export function gateway() {
  const m = kit();
  const high = (x) => 211.5 - 20.96 * cosh(0.03292 * x);
  const N = 60;
  const rows = Array.from({ length: N + 1 }, (_, i) => {
    // Even steps along the curve instead of along the ground.
    const u = i / N * 2 - 1;
    const x = 91.2 * Math.sign(u) * (1 - (1 - abs(u)) ** 1.75) ** 0.98 || 0;
    const slope = -20.96 * 0.03292 * Math.sinh(0.03292 * x);
    const [tx, ty] = [1 / hypot(1, slope), slope / hypot(1, slope)];
    const size = mix(5.2, 16.5, 1 - high(x) / 190.6);
    const h = size * sqrt(3) / 2;
    // A triangle with its point to the inside.
    const p = (out, z) => [x - ty * out, high(x) + tx * out, z];
    return [p(-h * 2 / 3, 0), p(h / 3, size / 2), p(h / 3, -size / 2)];
  });
  m.skin(rows, { closed: true, along: 2, across: 1, weight: 1 });
  for (const k of [0, 1, 2]) m.path(rows.map((r) => r[k]), 1.7);
  m.face([[-120, -0.2, -40], [120, -0.2, -40], [120, -0.2, 40], [-120, -0.2, 40]], 0.6);
  m.path([[-120, 0, -40], [120, 0, -40], [120, 0, 40], [-120, 0, 40]], 0.8, true);
  for (const s of [-1, 1]) times(5, (i) => m.path([[s * (76 - i * 3), 0, 38], [s * (62 - i * 4), 0, 14], [s * (40 - i * 5), 0, 40]], 0.5));
  // People-sized trees, for scale.
  times(16, (i) => m.cone(3, 0, 9, 5, { cx: -112 + i * 15 + rough(i) * 6, cz: -34 + rough(i, 2) * 8, weight: 0.5 }));
  return m;
}

/** A temple front with columns, steps and a gable, facing +z. */
const portico = (m, half, y0, h, z, n, { r = 0.9, deep = 6, rise = 5, weight = 0.8 } = {}) => {
  times(n, (i) => m.revolve([[r, y0], [r * 0.8, y0 + h - r]], 8, { cx: mix(-half + r, half - r, i / (n - 1)), cz: z - r, along: 1, weight: weight * 0.8 }));
  m.box(-half, half, y0 + h, y0 + h * 1.17, z - deep, z, { weight: 1 });
  const p = (zz) => [[-half - 0.6, y0 + h * 1.17, zz], [0, y0 + h * 1.17 + rise, zz], [half + 0.6, y0 + h * 1.17, zz]];
  m.skin([p(z), p(z - deep)], { along: 1, across: 1, weight: 1.1 });
  m.face(p(z));
  m.line(p(z)[0], p(z)[2], 1.2);
  m.path([[-half * 0.8, y0 + h * 1.2, z + 0.1], [0, y0 + h * 1.17 + rise * 0.8, z + 0.1], [half * 0.8, y0 + h * 1.2, z + 0.1]], 0.6, true);
};

/** United States Capitol, Washington, 88 m. */
export function capitol() {
  const m = kit();
  m.box(-104, 104, -6, 0, -36, 42, { weight: 1 });
  const wing = (x0, x1, z0, z1, top) => {
    m.box(x0, x1, 0, top, z0, z1, { weight: 1.1 });
    m.box(x0 - 0.6, x1 + 0.6, top, top + 2, z0 - 0.6, z1 + 0.6, { weight: 0.8 });
    const n = Math.round((x1 - x0) / 5);
    for (const a of [0, 180]) m.put(turn(a), () => times(n, (i) => { const x = mix(x0, x1, (i + 0.5) / n) * (a ? -1 : 1); for (const [y, h] of [[1, 4], [7.5, 6], [15, 3]]) m.arch(x, y, 2, h, a ? -z0 : z1, { flat: true, weight: 0.55 }); }));
    m.line([x0, 6.3, z1], [x1, 6.3, z1], 0.8);
  };
  wing(-28, 28, -20, 22, 20);
  for (const s of [-1, 1]) {
    wing(s > 0 ? 28 : -58, s > 0 ? 58 : -28, -14, 15, 20);
    wing(s > 0 ? 66 : -100, s > 0 ? 100 : -66, -22, 26, 20);
    m.box(s > 0 ? 58 : -66, s > 0 ? 66 : -58, 0, 18, -5, 8);
    m.revolve([[8, 22], [8, 25]], 16, { cx: s * 43, across: 2, weight: 0.8 });
    m.dome(8, 25, 5, 16, { cx: s * 43, across: 2, weight: 0.7 });
    m.put(move(s * 83, 0, 0), () => { portico(m, 13, 6.3, 11.7, 34, 8, { deep: 8, rise: 5 }); m.box(-13, 13, 0, 6.3, 26, 34); times(6, (i) => m.box(-13, 13, 0, 6.3 - (i + 1) * 0.95, 34 + i * 1.3, 35.3 + i * 1.3, { weight: 0.6 })); });
  }
  portico(m, 17, 6.3, 11.7, 32, 8, { deep: 10, rise: 6 });
  m.box(-24, 24, 0, 6.3, 22, 32);
  times(8, (i) => m.box(-20, 20, 0, 6.3 - (i + 1) * 0.75, 32 + i * 1.2, 33.2 + i * 1.2, { weight: 0.6 }));
  // The dome of cast iron, in rings.
  m.revolve([[21, 22], [21, 27], [20, 28], [20, 30]], 8, { phase: 0.5, weight: 1.1 });
  m.revolve([[14.5, 30], [14.5, 43]], 36, { along: 0, across: 0 });
  for (const [x, , z] of ring(17.6, 0, 36)) m.revolve([[0.6, 30], [0.5, 42]], 5, { cx: x, cz: z, along: 0, across: 2, weight: 0.6 });
  m.revolve([[18.4, 30], [18.4, 30.8]], 36, { across: 0 });
  m.revolve([[14.5, 42], [18.6, 42], [18.6, 44], [15.6, 44.4]], 36, { across: 0, weight: 1.1 });
  m.revolve([[14.8, 44.4], [14.4, 52], [15.4, 52.6], [15.2, 54]], 36, { across: 1, weight: 0.7 });
  m.revolve(steps(0, 1, 7).map((t) => [14.6 * cos(t * 1.27), 54 + 18.5 * sin(t * 1.27) / sin(1.27)]), 36, { across: 2, weight: 0.8 });
  m.revolve([[4.6, 72.4], [4.6, 73.4], [3, 73.4], [3, 79], [3.6, 79.4], [2.6, 81], [1, 82.4]], 12, { weight: 0.9 });
  m.loft([[82.4, 0.9, 0.8], [85.6, 0.6, 0.5], [87, 0.75, 0.5], [87.6, 0.3, 0.3], [88.6, 0.35, 0.4], [89.2, 0.05, 0.05]], 8, { weight: 0.9 });
  return m;
}

/** CN Tower, Toronto, 553 m. */
export function cn() {
  const m = kit();
  // Three thin wings around a six-sided core.
  const plan = (y) => {
    const [wing, core, thick] = table([[0, 33, 11, 4.6], [60, 25.5, 10, 4], [150, 18, 8.8, 3.4], [250, 13, 7.6, 3], [335, 10, 6.6, 2.6]], y);
    return [0, 1, 2].flatMap((i) => { const a = i * PI * 2 / 3 + PI / 2; const [c, s] = [cos(a), sin(a)]; const b = a + PI / 3; return [[wing * c + thick * s, y, wing * s - thick * c], [wing * c - thick * s, y, wing * s + thick * c], [core * cos(b - 0.4), y, core * sin(b - 0.4)], [core * cos(b + 0.4), y, core * sin(b + 0.4)]]; });
  };
  m.skin([0, 30, 60, 95, 130, 165, 200, 235, 270, 305, 335].map(plan), { closed: true, weight: 0.9 });
  // The round pod with its white ring.
  m.revolve([[8, 330], [17, 336], [20.5, 339], [20.5, 343], [17.5, 344], [18, 351], [18, 356], [15.5, 357], [15.5, 362], [11, 364], [11, 369], [6, 371]], 36, { across: 2, weight: 0.85 });
  m.revolve([[5.4, 371], [4.6, 444]], 6, { weight: 0.9 });
  m.revolve([[4.6, 444], [8.4, 447], [8.4, 453], [5, 456], [3.4, 458]], 20, { across: 2, weight: 0.9 });
  m.stack([[458, 2.6], [490, 2.2], [490.1, 1.6], [520, 1.3], [520.1, 0.8], [540, 0.6], [553, 0.1]], { weight: 1 });
  m.revolve([[46, -4], [46, 7], [40, 9]], 28, { across: 2, weight: 0.8 });
  m.face(ring(40, 9, 28));
  return m;
}

/** El Castillo, Chichen Itza: 55 m wide and 30 m high. */
export function castillo() {
  const m = kit();
  const [H, N] = [24, 9];
  const half = (i) => 27.6 - i * 2.13;
  times(N, (i) => {
    const [y0, y1] = [i * H / N, (i + 1) * H / N];
    m.stack([[y0, half(i)], [y1, half(i) - 0.7]], { weight: 1.2 });
    // Sunken panels in every terrace.
    m.sides(() => { const w = half(i) - 0.35; const n = 5; for (const s of [-1, 1]) times(n, (k) => { const [a, b] = [mix(5.4, w - 0.8, (k + 0.18) / n), mix(5.4, w - 0.8, (k + 0.82) / n)]; m.path([[s * a, y0 + 1, w], [s * b, y0 + 1, w], [s * b, y1 - 0.2, w], [s * a, y1 - 0.2, w]], 0.55); }); });
  });
  // A stairway on every side.
  m.sides(() => {
    const [foot, top] = [31, half(N - 1) - 0.6];
    const n = 30;
    for (const x of [-4.6, -3.7, 3.7, 4.6]) m.line([x, 0, foot + (abs(x) > 4 ? 0.8 : 0)], [x, H, top + (abs(x) > 4 ? 0.8 : 0)], 1.3);
    m.face([[-4.6, 0, foot + 0.4], [4.6, 0, foot + 0.4], [4.6, H, top + 0.4], [-4.6, H, top + 0.4]]);
    for (const x of [-4.6, 4.6]) m.face([[x, 0, foot + 0.4], [x, H, top + 0.4], [x, 0, top]]);
    times(n, (i) => { const t = (i + 0.5) / n; m.line([-3.7, H * t, mix(foot, top, t) + 0.45], [3.7, H * t, mix(foot, top, t) + 0.45], 0.6); });
    // Snake heads at the foot.
    for (const x of [-4.15, 4.15]) m.box(x - 0.6, x + 0.6, 0, 1.3, foot + 0.4, foot + 2.8, { weight: 1 });
  });
  m.box(-6.8, 6.8, H, H + 4.2, -6.8, 6.8, { weight: 1.3 });
  m.box(-7.1, 7.1, H + 4.2, H + 6.2, -7.1, 7.1, { weight: 1.1 });
  m.box(-6.8, 6.8, H + 6.2, H + 6.8, -6.8, 6.8);
  m.sides((i) => { if (i) m.arch(0, H, 1.9, 3, 6.8, { flat: true }); else for (const x of [-2.4, 0, 2.4]) m.arch(x, H, 1.6, 3, 6.8, { flat: true }); });
  m.face(ring(44, -0.05, 24), 0.6);
  m.path(ring(44, 0, 48), 0.6, true);
  return m;
}

/** Moai on their platform, Easter Island. */
export function moai() {
  const m = kit();
  const statue = (seed, hat) => {
    // Rounded blocks: a body without legs, and a long head with a heavy brow.
    const block = (rows, n = 20, look = {}) => m.skin(rows.map(([y, rx, rz, cz = 0]) => Array.from({ length: n }, (_, i) => {
      const a = i / n * PI * 2; const p = (v) => Math.sign(v) * abs(v) ** 0.62;
      return [rx * p(cos(a)), y, cz + rz * p(sin(a))];
    })), { closed: true, across: 2, weight: 0.8, ...look });
    const k = 1 + seed * 0.12;
    m.put(([x, y, z]) => [x * k, y * k, z * k], () => {
      block([[0, 1.12, 0.75], [0.6, 1.18, 0.85, 0.05], [1.6, 1.22, 0.9, 0.1], [2.6, 1.32, 0.8, 0.05], [3.1, 1.28, 0.7], [3.45, 0.95, 0.6, 0.02], [3.7, 0.78, 0.6, 0.05]]);
      block([[3.5, 0.72, 0.55, 0.26], [3.75, 0.88, 0.72, 0.36], [4.5, 0.85, 0.68, 0.28], [5.3, 0.84, 0.62, 0.16], [6, 0.86, 0.58, 0.1], [6.3, 0.9, 0.68, 0.14], [6.65, 0.88, 0.62, 0.05], [7.1, 0.76, 0.5, -0.05]], 20, { weight: 0.9 });
      m.face(Array.from({ length: 12 }, (_, i) => [0.76 * cos(i / 6 * PI), 7.1, 0.5 * sin(i / 6 * PI) - 0.05]));
      // The brow, the long nose, the lips and the ears.
      m.box(-0.88, 0.88, 6.12, 6.42, 0.5, 0.96, { weight: 1.3 });
      const nose = [[-0.13, 6.15, 0.75], [0.13, 6.15, 0.75], [0.32, 5.05, 0.82], [-0.32, 5.05, 0.82]];
      const tip = [[-0.08, 6.1, 0.98], [0.08, 6.1, 0.98], [0.18, 5.12, 1.28], [-0.18, 5.12, 1.28]];
      m.skin([nose, tip], { closed: true, along: 1, weight: 1.3 });
      m.face(tip);
      m.box(-0.42, 0.42, 4.68, 4.8, 0.85, 1.12, { weight: 1.1 });
      m.box(-0.38, 0.38, 4.5, 4.6, 0.85, 1.1, { weight: 1.1 });
      for (const s of [-1, 1]) {
        m.box(s > 0 ? 0.84 : -0.98, s > 0 ? 0.98 : -0.84, 4.5, 6.2, -0.05, 0.28, { weight: 1.1 });
        const eye = ring(0.2, 0, 8).map(([x, , y]) => [s * 0.48 + x * 1.2, 5.94 + y * 0.8, 0.76]);
        m.face(eye, 0.4);
        m.path(eye, 1, true);
        // Arms along the body, with long hands on the belly.
        m.path([[s * 1.26, 2.9, 0.5], [s * 1.3, 1.9, 0.6], [s * 1.18, 0.9, 0.75], [s * 0.3, 0.6, 1]], 1.3);
        m.path([[s * 0.98, 2.8, 0.76], [s * 1.02, 1.9, 0.9], [s * 0.9, 1.15, 0.95], [s * 0.3, 0.85, 1]], 0.9);
      }
      if (hat) m.revolve([[0.95, 7.1], [1.1, 7.4], [1.1, 8.3], [0.6, 8.4], [0.55, 8.8]], 14, { across: 2, weight: 1 });
    });
  };
  [[-9.4, 0.1, 0], [-5.6, 0.9, 0], [-1.7, 0.4, 1], [2.3, 1.3, 0], [6.1, -0.4, 0], [9.6, 0.6, 1]].forEach(([x, seed, hat]) => m.put(move(x, 1.6, 0), () => m.put(turn(rough(x) * 8), () => statue(seed, hat))));
  // The stone platform with its ramp of round pebbles.
  m.box(-13, 13, 0, 1.6, -2.4, 2, { weight: 1.2 });
  times(20, (i) => m.line([-13 + i * 1.33, 0, 2], [-13 + i * 1.33 + rough(i) * 0.4, 1.6, 2], 0.6));
  m.skin([[[-13, 1.2, 2], [13, 1.2, 2]], [[-14, 0, 7], [14, 0, 7]]], { weight: 0.9 });
  times(60, (i) => { const [x, t] = [rough(i, 11) * 25, rough(i, 12) + 0.5]; m.path(ring(0.28, 0, 6).map(([a, , b]) => [x + a, 1.25 * (1 - t) + 0.08, 2 + 5 * t + b]), 0.6, true); });
  return m;
}

/** The pyramids of Giza: 139, 136 and 65 m. */
export function giza() {
  const m = kit();
  const pyramid = (cx, cz, half, high, rows, cap = 0) => m.put(move(cx, 0, cz), () => {
    const corner = (t, jitter = 0) => { const w = half * (1 - t); return [[-w, high * t, w], [w, high * t, w], [w, high * t, -w], [-w, high * t, -w]].map(([x, y, z], i) => [x * (1 + rough(i, t * 99) * jitter), y, z * (1 + rough(i + 4, t * 99) * jitter)]); };
    const levels = steps(0, 0.985, rows);
    m.skin(levels.map((t) => corner(t)), { closed: true, along: 0, across: 1, weight: 1.7 });
    levels.forEach((t, j) => m.path(corner(t, t > cap && cap ? 0 : 0.015), j ? 0.5 : 1.4, true));
    // Joints between the stones, in every other row.
    m.sides(() => levels.slice(1).forEach((t, j) => { if (cap && t > cap) return; const [a, b] = [half * (1 - levels[j]), half * (1 - t)]; const n = max(2, Math.round((1 - t) * rows * 0.62)); times(n, (i) => { const u = (i + 0.5 + (j % 2) * 0.35 + rough(i, j) * 0.3) / n * 2 - 1; if (abs(u) < 0.97) m.line([u * a, high * levels[j], a], [u * b, high * t, b], 0.35); }); }));
    // The smooth casing that is left at the top.
    if (cap) { const c = corner(cap).map(([x, y, z], i) => [x * 1.04, y + rough(i) * 3, z * 1.04]); m.path(c, 1.6, true); m.skin([c, corner(0.985)], { closed: true, along: 0, across: 0, tone: 1.4 }); }
  });
  pyramid(150, -150, 115, 139, 26);
  pyramid(-70, 20, 107, 136, 26, 0.76);
  pyramid(-230, 200, 52, 65, 16);
  for (const i of [0, 1, 2]) pyramid(-292 + i * 46, 292, 18, i === 2 ? 28 : 21, 7);
  m.face([[-360, -0.3, 340], [330, -0.3, 340], [330, -0.3, -300], [-360, -0.3, -300]], 0.6);
  times(16, (i) => m.path(steps(0, 1, 8).map((t) => [mix(-340, 310, t), 0.1, -280 + i * 40 + 9 * sin(t * 7 + i)]), 0.3));
  return m;
}

/** Burj Khalifa, Dubai, 828 m. */
export function khalifa() {
  const m = kit();
  const top = (wing, k) => [560, 470, 385, 290, 190, 95][k] + [0, -28, 28][wing];
  times(3, (w) => {
    const a = w * PI * 2 / 3 + PI / 2;
    // Each wing is a row of tubes, lower towards the outside.
    times(6, (k) => {
      const d = 11 + k * 9.6;
      const [r, h] = [k === 5 ? 7 : 9.4 - k * 0.3, top(w, k)];
      const rows = [0, ...steps(0, h, Math.ceil(h / 62)).slice(1)];
      m.revolve(rows.map((y) => [r, y]), 12, { cx: d * cos(a), cz: d * sin(a), weight: 0.7 });
      m.face(ring(r, h, 12, d * cos(a), d * sin(a)));
    });
  });
  m.revolve([0, 150, 300, 450, 585].map((y) => [12.5, y]), 12, { weight: 0.7 });
  m.revolve([[12.5, 585], [10, 585], [10, 625], [7.6, 625], [7.6, 665], [5.4, 665], [5.2, 705], [3.4, 705], [3, 745], [1.7, 745], [1.2, 790], [0.4, 828]], 10, { weight: 0.9 });
  const petal = Array.from({ length: 60 }, (_, i) => { const a = i / 60 * PI * 2; const r = 78 + 24 * cos(3 * (a - PI / 2)); return [r * cos(a), 0, r * sin(a)]; });
  m.path(petal, 1, true);
  m.path(petal.map(([x, y, z]) => [x * 1.12, y, z * 1.12]), 0.6, true);
  return m;
}

/** Burj Al Arab, Dubai, 321 m, in the shape of a sail. */
export function alarab() {
  const m = kit();
  // Seen from above a V: two wings from the mast at the back (-x), and the sail between their ends.
  const front = (y) => 76 * sqrt(max(0, 1 - (y / 286) ** 2.3)) + 2;
  const wing = (y, s) => { const d = front(y); return [[-22, y, s * 3.5], [-22 + d, y, s * (3.5 + d * 0.52)]]; };
  const floors = steps(14, 278, 27);
  for (const s of [-1, 1]) {
    m.skin(floors.map((y) => { const [a, b] = wing(y, s); return steps(0, 1, 7).map((t) => [mix(a[0], b[0], t), y, mix(a[2], b[2], t)]); }), { along: 1, across: 0, weight: 0.55 });
    // The steel bow on the outside, with its giant crosses.
    const bow = (y, out) => { const [, b] = wing(y, s); return [b[0] + out, y, b[2] + s * 5]; };
    const curve = steps(0, 283, 26);
    m.path(curve.map((y) => bow(y, 0)), 2.4);
    m.path(curve.map((y) => bow(y, 4.5)), 1.6);
    curve.forEach((y) => m.line(bow(y, 0), bow(y, 4.5), 0.7));
    const back = (y) => [-24, y, s * 6];
    for (const [y0, y1] of [[8, 98], [98, 178], [178, 246]]) { m.line(back(y0), bow(y1, 0), 1.7); m.line(back(y1), bow(y0, 0), 1.7); m.line(back(y1), bow(y1, 0), 1.7); }
    m.path([back(0), back(290)], 1.8);
  }
  // The white sail, blown out between the wings.
  m.skin(floors.map((y) => { const [, a] = wing(y, 1); const [, b] = wing(y, -1); return steps(0, 1, 10).map((t) => [mix(a[0], b[0], t) + 16 * sin(PI * t) * min(1, front(y) / 60), y, mix(a[2], b[2], t)]); }), { along: 2, across: 5, weight: 0.8, tone: 1.3 });
  m.box(-26, -18, 0, 292, -4, 4, { weight: 1.2 });
  m.stack([[292, 2.4], [302, 1.2], [321, 0.1]], { cx: -22, weight: 1.6 });
  // The helipad high on one side and the restaurant on the other.
  m.put(move(18, 214, 38), () => { m.revolve([[10, -3], [12.4, 0], [12.4, 1]], 24, { across: 2, weight: 1.1 }); m.face(ring(12.4, 1, 24)); m.path(ring(7, 1.1, 20), 0.8, true); for (const x of [-6, 6]) m.line([x, -3, 0], [x * 0.6, -18, -14], 1.6); });
  m.put(move(14, 205, -34), () => m.box(-14, 14, -4, 3, -12, 8, { weight: 1.2 }));
  // Its own island.
  m.stack([[0, 40, 32], [13, 38, 30]], { cx: 14, weight: 1 });
  const land = (y, k) => [[-66, y, -44], [60, y, -58], [92, y, -20], [92, y, 20], [60, y, 58], [-66, y, 44]].map(([x, h, z]) => [x * k, h, z * k]);
  m.skin([land(-5, 1.06), land(0, 1)], { closed: true, weight: 1.1 });
  m.face(land(0, 1));
  return m;
}

/** Petronas Towers, Kuala Lumpur, 452 m. */
export function petronas() {
  const m = kit();
  // Two squares across each other, with a round bay in every corner: a star of eight points.
  const star = (r, y) => Array.from({ length: 32 }, (_, i) => { const k = i % 4; return [ring(1, 0, 32)[i], [1, 0.9, 0.8, 0.9][k]]; }).map(([[x, , z], k]) => [x * r * k, y, z * r * k]);
  const tower = (side) => {
    const parts = [[0, 236, 24], [236, 287, 22], [287, 322, 19], [322, 350, 15.5], [350, 370, 11.5]];
    for (const [y0, y1, r] of parts) {
      const rows = steps(y0, y1, Math.round((y1 - y0) / 13)).map((y) => star(r, y));
      m.skin(rows, { closed: true, across: 2, weight: 0.65 });
      m.face(rows.at(-1));
    }
    m.revolve([[9, 370], [8.4, 380], [5.6, 380], [5, 392], [3.2, 394], [2.2, 408]], 16, { across: 2, weight: 0.8 });
    m.revolve([[1.4, 408], [1.1, 436]], 8, { weight: 0.8 });
    m.ball(3, 438, 10, { weight: 0.9 });
    m.line([0, 440, 0], [0, 452, 0], 1.6);
    // A lower round tower stands against each one.
    m.revolve(steps(0, 176, 13).map((y) => [11.5, y]), 20, { cx: side * 12, cz: -29, across: 2, weight: 0.6 });
    m.face(ring(11.5, 176, 20, side * 12, -29));
  };
  m.put(move(-37, 0, 0), () => tower(-1));
  m.put(move(37, 0, 0), () => tower(1));
  // The bridge between them, on two slanted legs.
  m.box(-15, 15, 170, 179, -3, 3, { weight: 1.4 });
  m.line([-15, 174.5, 3], [15, 174.5, 3], 0.8);
  times(9, (i) => m.line([-12 + i * 3, 170, 3], [-12 + i * 3, 179, 3], 0.6));
  for (const s of [-1, 1]) m.limb([[s * 1, 170, 0, 1.2], [s * 16.5, 122, 0, 1.2]], 6, { weight: 1 });
  m.box(-68, 68, 0, 20, -34, 34, { weight: 1 });
  return m;
}

/** Marina Bay Sands, Singapore: three towers of 194 m with a park on top. */
export function marina() {
  const m = kit();
  const N = 28;
  [-104, 0, 104].forEach((cx, j) => m.put(move(cx, 0, 0), () => {
    // From the side each tower is two slabs that lean together.
    const lean = [24, 19, 15][j];
    const slab = (y, near) => { const t = y / 192; const out = lean * (1 - t) ** 1.7; return near ? [10 + out, -1 + out] : [0 - out * 0.35, -11 - out * 0.35]; };
    for (const near of [true, false]) {
      const rows = steps(0, 192, N).map((y) => { const [a, b] = slab(y, near); const w = 31 - y / 192 * 2; return [[-w, y, a], [w, y, a], [w, y, b], [-w, y, b]]; });
      m.skin(rows, { closed: true, weight: 0.6 });
      m.face(rows.at(-1));
      for (const k of near ? [0, 1] : [2, 3]) m.path(rows.map((r) => r[k]), 1.5);
      times(9, (i) => m.path(rows.map((r) => [mix(r[0][0], r[1][0], (i + 1) / 10), r[0][1], near ? r[0][2] : r[2][2]]), 0.45));
    }
  }));
  // The park: a long boat that sticks out far on one side.
  const [x0, x1] = [-146, 190];
  const wide = (x) => 19.5 * (1 - abs((x - 14) / 178) ** 5) + 0.4;
  const hull = steps(x0, x1, 44).map((x) => { const w = wide(x); const bend = -10 * ((x - 14) / 168) ** 2; return [[x, 202, bend + w], [x, 196, bend + w * 0.8], [x, 193, bend], [x, 196, bend - w * 0.8], [x, 202, bend - w]]; });
  m.skin(hull, { along: 2, across: 1, weight: 0.9 });
  for (let i = 1; i < hull.length; i++) m.face([hull[i - 1][0], hull[i][0], hull[i][4], hull[i - 1][4]]);
  for (const k of [0, 4]) m.path(hull.map((h) => h[k]), 1.8);
  // Palms and pool.
  times(24, (i) => { const x = -128 + i * 12.6; const z = -10 * ((x - 14) / 168) ** 2 - 8 + (i % 3) * 5; m.line([x, 202, z], [x, 208, z], 0.8); times(5, (k) => m.line([x, 208, z], [x + 3 * cos(k * 1.26), 206.6, z + 3 * sin(k * 1.26)], 0.6)); });
  m.box(-60, 60, 202, 206, -14, -9, { weight: 0.8 });
  m.box(-150, 150, 0, 14, 42, 58, { weight: 1 });
  times(26, (i) => m.line([-144 + i * 11.5, 0, 58], [-144 + i * 11.5, 14, 58], 0.5));
  return m;
}

/** Taipei 101, 508 m. */
export function taipei() {
  const m = kit();
  // A square with notched corners.
  const plan = (y, w) => { const c = w * 0.8; return [[c, y, w], [-c, y, w], [-c, y, c], [-w, y, c], [-w, y, -c], [-c, y, -c], [-c, y, -w], [c, y, -w], [c, y, -c], [w, y, -c], [w, y, c], [c, y, c]]; };
  const part = (rows, weight = 0.8, along = 1) => { m.skin(rows.map(([y, w]) => plan(y, w)), { closed: true, weight, along }); m.stack([[rows.at(-1)[0] - 0.1, rows.at(-1)[1] * 0.8]], { weight: 0.1 }); };
  part(steps(0, 112, 12).map((y) => [y, mix(33, 23.5, y / 112)]));
  m.stack([[112, 25], [117, 25]], { weight: 1 });
  // Eight parts that open towards the top, like a stalk of bamboo.
  times(8, (k) => {
    const y = 117 + k * 33.6;
    part(steps(0, 1, 6).map((t) => [y + t * 31, mix(21, 26.5, t)]), 0.75);
    m.stack([[y + 31, 27.6], [y + 33.6, 22]], { weight: 1.3 });
    m.sides(() => {
      times(5, (i) => { const u = (i - 2) / 2.6; m.line([u * 16.8, y, 21], [u * 21.2, y + 31, 26.5], 0.5); });
      // A lucky sign on every side.
      m.path([[-2.6, y + 31, 27.7], [-3.4, y + 26.5, 26.6], [0, y + 24.4, 26.2], [3.4, y + 26.5, 26.6], [2.6, y + 31, 27.7]], 1.2);
    });
  });
  m.sides(() => { const coin = (r) => ring(r, 0, 20).map(([x, , y]) => [x, 114.5 + y, 25.3]); m.face(coin(6.6), 0.8); m.path(coin(6.6), 1.4, true); m.path([[-2, 112.5, 25.4], [2, 112.5, 25.4], [2, 116.5, 25.4], [-2, 116.5, 25.4]], 1, true); });
  m.stack([[385.8, 17], [403, 15.5], [403.1, 12], [421, 11], [421.1, 8], [438, 7.4], [438.1, 5.2], [449, 4.6]], { weight: 1 });
  m.revolve([[3, 449], [3.6, 456], [2.4, 458], [2, 474], [1.2, 476], [0.9, 495], [0.1, 508]], 8, { weight: 1 });
  m.box(-60, 60, 0, 26, -78, -34, { weight: 1 });
  m.box(33, 74, 0, 26, -34, 32, { weight: 1 });
  return m;
}

/** Tokyo Tower, 333 m. */
export function tokyo() {
  const m = kit();
  const half = (y) => table([[0, 44], [30, 34.5], [60, 26.5], [90, 20.5], [120, 16], [150, 12.6], [200, 8.4], [250, 5.4]], y)[0];
  const cross = (a, b, c, d, w = 0.6) => { m.line(a, d, w); m.line(b, c, w); };
  // Four legs of lattice that become one tower.
  const legs = [0, 14, 28, 41, 53, 64, 74];
  m.sides(() => {
    const foot = legs.map((y) => { const [o, w] = [half(y), mix(9, 5.2, y / 74)]; return [[o, y, o], [o - w, y, o], [o - w, y, o - w], [o, y, o - w]]; });
    foot.forEach((now, j) => { m.path(now, 0.9, true); if (!j) return; times(4, (i) => { const k = (i + 1) % 4; m.line(foot[j - 1][i], now[i], 1.5); cross(foot[j - 1][i], foot[j - 1][k], now[i], now[k]); }); });
    // Flat arches between the legs.
    m.path(steps(-1, 1, 16).map((x) => [x * 27, 58 - 24 * x ** 4, half(58 - 24 * x ** 4)]), 1.4);
    const [a, b] = [half(64), half(74)];
    m.line([-a, 64, a], [a, 64, a], 1.2);
    m.line([-b, 74, b], [b, 74, b], 1.2);
    times(10, (i) => cross([mix(-a, a, i / 10), 64, a], [mix(-a, a, (i + 1) / 10), 64, a], [mix(-b, b, i / 10), 74, b], [mix(-b, b, (i + 1) / 10), 74, b], 0.5));
    const levels = [74, 88, 101, 113, 124, 134, 143, 164, 174, 183, 192, 200, 208, 216, 223, 230, 237, 244];
    levels.forEach((y, j) => {
      const o = half(y);
      m.line([-o, y, o], [o, y, o], 0.8);
      if (!j || y === 164) return;
      const [q, p] = [levels[j - 1], half(levels[j - 1])];
      m.line([p, q, p], [o, y, o], 1.4);
      if (y < 150) { cross([-p, q, p], [0, q, p], [-o, y, o], [0, y, o]); cross([0, q, p], [p, q, p], [0, y, o], [o, y, o]); } else cross([-p, q, p], [p, q, p], [-o, y, o], [o, y, o]);
    });
  });
  // The big lookout with two floors, and the small one high up.
  const deck = (y0, y1, w, floors) => { m.stack([[y0, w * 0.86], [y0 + 2, w], [y1 - 2, w], [y1, w * 0.9]], { weight: 1.3 }); m.sides(() => { times(floors, (i) => m.line([-w, mix(y0 + 2, y1 - 2, (i + 1) / (floors + 1)), w + 0.1], [w, mix(y0 + 2, y1 - 2, (i + 1) / (floors + 1)), w + 0.1], 1)); times(11, (i) => m.line([mix(-w, w, (i + 0.5) / 11), y0 + 2, w + 0.1], [mix(-w, w, (i + 0.5) / 11), y1 - 2, w + 0.1], 0.6)); }); };
  deck(144, 163, 17.5, 2);
  m.revolve([[5, 245], [7.4, 247], [7.4, 252], [5.4, 254]], 16, { weight: 1 });
  m.stack([[254, 3.4], [282, 2.2], [282.1, 1.4], [312, 1], [333, 0.15]], { weight: 1.1 });
  m.sides(() => times(5, (i) => m.line([-3.2 + i * 0.25, 256 + i * 5.4, 3.3 - i * 0.25], [3.2 - i * 0.25, 261 + i * 5.4, 3.1 - i * 0.25], 0.6)));
  m.box(-26, 26, 0, 20, -20, 20, { weight: 1 });
  m.sides((i) => { const [w, z] = i % 2 ? [20, 26] : [26, 20]; for (const y of [5, 10, 15]) m.line([-w, y, z], [w, y, z], 0.5); });
  return m;
}

/** The floating gate of Itsukushima, 16.6 m. */
export function torii() {
  const m = kit();
  for (const s of [-1, 1]) {
    // The two main trunks were left as they grew.
    m.limb([[s * 6, -0.6, 0, 1.35], [s * 5.95, 2, 0, 1.1], [s * 5.75, 6, 0.1, 0.92], [s * 5.55, 10, 0, 0.85], [s * 5.4, 13.2, 0, 0.9]], 14, { across: 2, weight: 0.9 });
    for (const z of [-4.3, 4.3]) {
      m.limb([[s * 6.1, -0.6, z * 1.08, 0.62], [s * 5.9, 8.4, z * 0.94, 0.52]], 10, { across: 2, weight: 0.9 });
      m.gable(s * 5.9 - 0.95, s * 5.9 + 0.95, 8.4, 9.3, z * 0.94 - 1, z * 0.94 + 1, { weight: 1 });
    }
    for (const [y, h] of [[2.6, 0.55], [6.8, 0.55]]) m.box(s * 5.8 - 0.22, s * 5.8 + 0.22, y, y + h, -5.6, 5.6, { weight: 1 });
    m.box(s * 5.45 - 1.1, s * 5.45 + 1.1, 13, 13.5, -1.1, 1.1, { weight: 1 });
  }
  m.box(-8.4, 8.4, 9.6, 10.9, -0.42, 0.42, { weight: 1.4 });
  for (const s of [-1, 1]) m.box(s * 5.6 - 1.25, s * 5.6 - 0.95, 9.3, 9.6, -0.6, 0.6);
  // The sign in the middle.
  m.box(-0.75, 0.75, 10.9, 13.5, -0.4, 0.5, { weight: 1.3 });
  m.path([[-0.5, 11.2, 0.55], [0.5, 11.2, 0.55], [0.5, 13.2, 0.55], [-0.5, 13.2, 0.55]], 0.8, true);
  // The top beams curve up to their ends, under a roof of bark.
  const lift = (x) => 1.5 * abs(x / 12) ** 2.6;
  const beam = (y, h, d, w, tilt = 0) => m.skin(steps(-w, w, 16).map((x) => { const X = x + Math.sign(x) * tilt * (abs(x) / w) ** 6; const l = lift(x); return [[x, y + l, -d], [x, y + l, d], [X, y + h + l, d], [X, y + h + l, -d]]; }), { closed: true, along: 0, weight: 1.4 });
  beam(13.5, 1.05, 0.75, 11, 0.5);
  beam(14.55, 0.6, 0.95, 11.6, 0.3);
  const roof = steps(-12.2, 12.2, 24).map((x) => { const l = lift(x); return [[x, 15.15 + l, -2], [x, 15.55 + l, -2], [x, 16.6 + l, 0], [x, 15.55 + l, 2], [x, 15.15 + l, 2]]; });
  m.skin(roof, { across: 1, weight: 0.9 });
  m.face(roof[0]);
  m.face(roof.at(-1));
  for (const end of [roof[0], roof.at(-1)]) m.path(end, 1.6, true);
  m.path(roof.map((r) => r[2]), 1.8);
  // The sea.
  times(44, (i) => { const [x, z] = [rough(i, 21) * 40, rough(i, 22) * 30]; const w = 1 + abs(rough(i, 23)) * 2.4; m.path([[x - w, -0.6, z], [x, -0.45, z], [x + w, -0.6, z]], 0.55); });
  for (const s of [-1, 1]) for (const k of [2, 2.8]) m.path(ring(k, -0.6, 20, s * 6, 0), 0.5, true);
  return m;
}

/** The Hall of Prayer in the Temple of Heaven, Beijing, 38 m. */
export function heaven() {
  const m = kit();
  // Three round terraces of marble with railings and stairs.
  [[45, 0, 2], [39, 2, 4], [33, 4, 6]].forEach(([r, y0, y1]) => {
    m.revolve([[r, y0], [r, y1 - 0.4], [r + 0.5, y1]], 48, { across: 0, weight: 1 });
    m.face(ring(r + 0.5, y1, 48));
    const posts = ring(r, y1, 72);
    posts.forEach(([x, y, z], i) => { const n = posts[(i + 1) % 72]; m.line([x, y, z], [x, y + 1.6, z], 0.7); m.line([x, y + 1.2, z], [n[0], y + 1.2, n[2]], 0.6); });
  });
  m.sides(() => [[45, 0], [39, 2], [33, 4]].forEach(([r, y]) => { const top = [r - 1, y + 2.1]; m.face([[-4.5, y, r + 4], [4.5, y, r + 4], [4.5, top[1], top[0]], [-4.5, top[1], top[0]]]); for (const x of [-4.5, -1.5, 1.5, 4.5]) m.line([x, y, r + 4], [x, top[1], top[0]], 1); times(8, (i) => m.line([-4.5, mix(y, top[1], i / 8), mix(r + 4, top[0], i / 8)], [4.5, mix(y, top[1], i / 8), mix(r + 4, top[0], i / 8)], 0.6)); }));
  // The hall: three blue roofs above each other, each smaller than the last.
  const hall = (r, y0, y1, n) => { m.revolve([[r, y0], [r, y1]], n, { weight: 0.9 }); for (const k of [0.28, 0.72, 0.86]) m.path(ring(r + 0.02, mix(y0, y1, k), n), 0.6, true); };
  const roof = (r, y, inner, h, n = 48) => {
    m.revolve([[inner, y - 0.3], [r, y], [r, y + 0.5]], n, { across: 2, weight: 0.7 });
    m.revolve(steps(0, 1, 5).map((t) => [mix(r, inner, t ** 0.8), y + 0.5 + h * t ** 1.45]), n, { along: 5, across: 1, weight: 0.65 });
  };
  hall(12.2, 6, 14, 24);
  roof(18, 14, 11.6, 4.6);
  hall(11.4, 18.5, 21.4, 24);
  roof(15, 21.4, 8.6, 4.4);
  hall(8.4, 25.7, 28.4, 24);
  roof(11.6, 28.4, 1.5, 8.6);
  m.revolve([[1.6, 37.4], [1.9, 38], [1.1, 38.6], [1.5, 39.6], [1.3, 40.6], [0.1, 41.4]], 12, { weight: 1 });
  m.sides(() => { m.arch(0, 6, 2.7, 5.4, 12.2, { flat: true }); m.box(-1.2, 1.2, 22.4, 25.4, 14, 14.6); });
  return m;
}

/** Oriental Pearl Tower, Shanghai, 468 m. */
export function pearl() {
  const m = kit();
  const columns = ring(9.5, 0, 3, 0, 0, 0.25);
  for (const [x, , z] of columns) m.revolve(steps(0, 285, 15).map((y) => [4.5, y]), 10, { cx: x, cz: z, across: 2, weight: 0.65 });
  // Slanted legs up to the lower ball.
  times(3, (i) => { const a = (i + 0.75) / 3 * PI * 2; m.limb([[52 * cos(a), 0, 52 * sin(a), 3.4], [15 * cos(a), 78, 15 * sin(a), 3.4]], 8, { weight: 0.9 }); });
  const ball = (r, y, n) => { m.ball(r, y, n, { weight: 0.75 }); for (const d of [-0.12, 0.12]) m.path(ring(r * 1.02, y + r * d, 36), 1.3, true); };
  ball(25, 93, 28);
  ball(22.5, 272, 28);
  times(5, (i) => m.ball(6, 137 + i * 24, 10, { weight: 0.7 }));
  for (const y of [125, 149, 173, 197, 221, 245]) m.revolve([[14.6, y], [14.6, y + 2.4]], 18, { across: 0, weight: 0.8 });
  m.revolve([[5.4, 293], [4.4, 336]], 10, { weight: 0.8 });
  m.ball(8, 342, 16, { weight: 0.9 });
  m.revolve([[3.4, 349], [2.8, 380], [2, 380.1], [1.6, 420], [1, 420.1], [0.7, 450], [0.1, 468]], 8, { weight: 0.9 });
  for (const s of [0, 1, 2]) { const a = (s + 0.25) / 3 * PI * 2; m.ball(7, 8, 12, { cx: 44 * cos(a), cz: 44 * sin(a), weight: 0.8 }); }
  m.revolve([[62, -2], [62, 2], [34, 9], [30, 9]], 32, { across: 2, weight: 0.8 });
  m.face(ring(30, 9, 32));
  return m;
}

/** A stretch of the Great Wall of China in the mountains. */
export function wall() {
  const m = kit();
  // The ridge the wall follows, as [x, z], and the height of the land.
  const line = (t) => [mix(-150, 150, t), 34 * sin(t * 7.2) + 24 * (t - 0.5) - 6];
  const crest = (t) => 40 + 22 * sin(t * 9.4 + 0.9) + 34 * t - 9 * cos(t * 17);
  const land = (x, z) => { const t = (x + 150) / 300; const d = z - line(t)[1]; return crest(t) - abs(d) * 0.72 - 9 * (1 - exp(-abs(d) / 9)) * (1 + sin(x * 0.075 + z * 0.05)) + sin(x * 0.09) * sin(z * 0.11) * 4 * min(1, abs(d) / 25); };
  const N = 40;
  const grid = Array.from({ length: 27 }, (_, j) => Array.from({ length: N + 1 }, (_, i) => { const x = mix(-150, 150, i / N); const z = mix(-92, 92, j / 26); return [x, max(-14, land(x, z)), z]; }));
  m.skin(grid, { along: 1, across: 1, weight: 0.35, tone: 0.7 });
  // The wall, with battlements on both sides.
  const S = 110;
  const path = steps(0, 1, S).map((t) => { const [x, z] = line(t); const [a, b] = [line(t - 0.004), line(t + 0.004)]; const l = hypot(b[0] - a[0], b[1] - a[1]); return { x, y: crest(t), z, nx: -(b[1] - a[1]) / l, nz: (b[0] - a[0]) / l }; });
  const p = ({ x, y, z, nx, nz }, side, up) => [x + nx * side, y + up, z + nz * side];
  m.skin(path.map((q) => [p(q, 5, -7), p(q, 4.2, 7.4), p(q, 4.2, 9.2), p(q, 3.6, 9.2), p(q, 3.6, 7.4), p(q, -3.6, 7.4), p(q, -3.6, 9.2), p(q, -4.2, 9.2), p(q, -4.2, 7.4), p(q, -5, -7)]), { along: 0, across: 0 });
  for (const [side, up] of [[4.2, 7.4], [-4.2, 7.4], [3.6, 7.4], [-3.6, 7.4]]) m.path(path.map((q) => p(q, side, up)), 1.2);
  for (const s of [-4.2, 4.2]) path.forEach((q, i) => { if (!i) return; const o = path[i - 1]; const h = i % 2 ? 11 : 9.2; const quad = [p(o, s, 9), p(o, s, h), p(q, s, h), p(q, s, 9)]; m.face(quad); m.path(quad, 0.9); });
  path.forEach((q, i) => i % 2 || m.line(p(q, 3.6, 7.4), p(q, -3.6, 7.4), 0.4));
  // Watchtowers.
  for (const t of [0.09, 0.37, 0.64, 0.93]) {
    const q = path[Math.round(t * S)];
    m.put(move(q.x, q.y - 8, q.z), () => m.put(turn(-Math.atan2(-q.nx, q.nz) * 180 / PI), () => {
      m.stack([[0, 9.6], [22, 8.4], [22.8, 9], [24, 9]], { weight: 1.5 });
      m.sides(() => { for (const x of [-5, 0, 5]) m.arch(x, 14.5, 2.4, 4.4, 8.9, { n: 4, weight: 1 }); times(5, (i) => { const x = -7.4 + i * 3.7; m.box(x - 1.1, x + 1.1, 24, 26.4, 8, 9, { weight: 0.9 }); }); });
    }));
  }
  return m;
}

/** The Lotus Temple, New Delhi, 34 m. */
export function lotus() {
  const m = kit();
  /** A leaf from its foot at radius r0 to its tip at radius r1. `belly` pushes it out on the way. */
  const petal = (a, r0, y0, r1, y1, w, belly, { ribs = 6, hollow = 0.25 } = {}) => {
    const rows = steps(0, 1, 9).map((t) => {
      const r = mix(r0, r1, t) + belly * sin(PI * t * 0.86);
      const y = mix(y0, y1, sin(t * PI / 2) * 0.55 + t * 0.45);
      const half = w * (t < 0.35 ? mix(0.86, 1, t / 0.35) : cos((t - 0.35) / 0.65 * PI / 2) ** 0.8);
      return steps(-1, 1, ribs).map((u) => { const [side, out] = [u * half, r - hollow * abs(u) ** 2 * half]; return [out * cos(a) - side * sin(a), y, out * sin(a) + side * cos(a)]; });
    });
    m.skin(rows, { along: 1, across: ribs / 2, weight: 0.65 });
    for (const k of [0, ribs]) m.path(rows.map((r) => r[k]), 1.7);
  };
  times(9, (i) => {
    const a = i / 9 * PI * 2 + PI / 2;
    const b = a + PI / 9;
    // The bud in the middle, the leaves around it, and the ones that open outwards above the doors.
    petal(a, 13, 6, 3.4, 34, 6.6, 5);
    petal(b, 14, 6, 4.6, 32.5, 6.6, 4);
    petal(a, 20, 4, 14.4, 25.6, 8.4, 5);
    petal(b, 25, 2, 37, 15.5, 8.8, 1.5, { hollow: -0.12 });
    m.path([[27 * cos(b - 0.2), 2, 27 * sin(b - 0.2)], [27 * cos(b), 8, 27 * sin(b)], [27 * cos(b + 0.2), 2, 27 * sin(b + 0.2)]], 1);
  });
  m.revolve([[35, 0], [35, 2]], 36, { weight: 0.8 });
  m.face(ring(35, 2, 36));
  // Nine pools around it.
  times(9, (i) => { const a = i / 9 * PI * 2 + PI / 2; const at = (r, d) => [r * cos(a + d), 0, r * sin(a + d)]; m.path([at(39, -0.26), at(56, -0.2), at(60, 0), at(56, 0.2), at(39, 0.26), at(37, 0)], 1.1, true); m.path([at(41, -0.21), at(54.5, -0.16), at(57.6, 0), at(54.5, 0.16), at(41, 0.21)], 0.5, true); });
  m.path(ring(66, 0, 54), 0.9, true);
  return m;
}

/** Angkor Wat: the temple in the middle, 65 m high. */
export function angkor() {
  const m = kit();
  /** A tower like a closed lotus bud, in rings of small spikes. */
  const bud = (x, z, r, y, high) => m.put(move(x, 0, z), () => {
    const wide = (t) => r * (1.02 - t ** 2.2) ** 0.72;
    times(8, (j) => {
      const [t0, t1] = [j / 8.4, (j + 0.86) / 8.4];
      const n = 16;
      m.revolve([[wide(t0), y + high * t0], [wide(t0) * 1.07, y + high * (t0 + 0.02)], [wide(t1) * 0.95, y + high * t1]], n, { across: 2, weight: 0.8 });
      for (const [px, , pz] of ring(wide(t0) * 1.05, 0, n)) m.line([px, y + high * (t0 + 0.02), pz], [px * 0.97, y + high * (t0 + 0.085), pz * 0.97], 0.9);
    });
    m.revolve([[wide(0.94), y + high * 0.94], [r * 0.05, y + high * 1.06]], 8, { weight: 1 });
    m.sides(() => { m.path([[-r * 0.62, y - r * 0.9, r * 1.15], [-r * 0.62, y + 1, r * 1.15], [0, y + r * 0.95, r * 1.1], [r * 0.62, y + 1, r * 1.15], [r * 0.62, y - r * 0.9, r * 1.15]], 1.1); m.arch(0, y - r * 0.9, r * 0.5, r * 0.9, r * 1.12, { flat: true }); });
    m.box(-r, r, y - r * 0.9, y, -r, r, { weight: 1 });
  });
  /** A gallery with a rounded roof and rows of pillars, along x. */
  const gallery = (x0, x1, z, y, h, n) => {
    m.box(x0, x1, y, y + h, z - 2.2, z + 2.2, { weight: 0.9 });
    const roof = [[-2.8, h], [-2.2, h + 1.7], [0, h + 2.9], [2.2, h + 1.7], [2.8, h]];
    m.skin([x0, x1].map((x) => roof.map(([dz, dy]) => [x, y + dy, z + dz])), { weight: 0.9 });
    for (const x of [x0, x1]) m.face(roof.map(([dz, dy]) => [x, y + dy, z + dz]));
    for (const s of [-1, 1]) times(n, (i) => m.line([mix(x0, x1, (i + 0.5) / n), y, z + s * 2.25], [mix(x0, x1, (i + 0.5) / n), y + h, z + s * 2.25], 0.55));
  };
  const court = (x, z, y, h, n) => { for (const s of [-1, 1]) gallery(-x, x, s * z, y, h, n); m.put(turn(90), () => { for (const s of [-1, 1]) gallery(-z, z, s * x, y, h, Math.round(n * z / x)); }); };
  // Three courts, each higher than the one around it.
  m.stack([[0, 88, 80], [1.5, 87, 79], [3.4, 86, 78]], { weight: 1 });
  court(80, 70, 3.4, 5.4, 46);
  m.stack([[3.4, 50, 46], [6, 49, 45], [10, 47, 43]], { weight: 1 });
  court(42, 38, 10, 5, 26);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bud(sx * 42, sz * 38, 4.6, 18, 10);
  m.stack([[10, 30], [14, 28.6], [14.1, 28], [18, 26.6], [18.1, 26], [22.6, 24.4]], { weight: 1 });
  m.sides(() => { for (const x of [-20, 0, 20]) { m.face([[x - 2, 10, 32.4], [x + 2, 10, 32.4], [x + 2, 22.6, 24.6], [x - 2, 22.6, 24.6]]); for (const d of [-2, 2]) m.line([x + d, 10, 32.4], [x + d, 22.6, 24.6], 1); times(12, (i) => m.line([x - 2, mix(10, 22.6, i / 12), mix(32.4, 24.6, i / 12)], [x + 2, mix(10, 22.6, i / 12), mix(32.4, 24.6, i / 12)], 0.5)); } });
  court(21, 21, 22.6, 4.6, 14);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bud(sx * 21, sz * 21, 5.4, 30, 19);
  m.box(-5, 5, 22.6, 32, -19, 19); m.box(-19, 19, 22.6, 32, -5, 5);
  bud(0, 0, 7.4, 37, 28);
  // The road to the entrance.
  m.box(-5, 5, 0, 1.6, 78, 122, { weight: 1 });
  m.gable(-7, 7, 10, 15, 70, 80, { weight: 1.1 });
  m.box(-7, 7, 3.4, 10, 72, 78);
  m.arch(0, 3.4, 3, 5, 78.1, { flat: true });
  return m;
}

/** Sydney Harbour Bridge: a span of 503 m, 134 m high. */
export function harbour() {
  const m = kit();
  const [HALF, DECK, Z] = [251, 55, 15];
  const low = (x) => 8 + 108 * (1 - (x / HALF) ** 2);
  const high = (x) => 66 + 68 * (1 - abs(x / HALF) ** 2.1);
  const xs = steps(-HALF, HALF, 28);
  for (const z of [-Z, Z]) {
    m.path(xs.map((x) => [x, low(x), z]), 2.2);
    m.path(xs.map((x) => [x, high(x), z]), 1.9);
    xs.forEach((x, i) => {
      m.line([x, low(x), z], [x, high(x), z], 1);
      if (i) { const o = xs[i - 1]; m.line(...(x <= 1 ? [[o, high(o), z], [x, low(x), z]] : [[o, low(o), z], [x, high(x), z]]), 0.8); }
      if (low(x) > DECK) m.line([x, low(x), z], [x, DECK, z], 0.8); else m.line([x, low(x), z], [x, DECK, z], 0.6);
    });
  }
  // Bracing between the two arches.
  xs.forEach((x, i) => { m.line([x, high(x), -Z], [x, high(x), Z], 0.6); if (i) { const o = xs[i - 1]; m.line([o, high(o), i % 2 ? -Z : Z], [x, high(x), i % 2 ? Z : -Z], 0.45); m.line([o, low(o), i % 2 ? Z : -Z], [x, low(x), i % 2 ? -Z : Z], 0.35); } });
  m.box(-400, 400, DECK - 4, DECK, -21, 21, { weight: 1.1 });
  for (const s of [-1, 1]) {
    // Pairs of stone towers at both ends. They only look as if they carry the bridge.
    for (const z of [-24, 24]) {
      m.stack([[0, 13, 9], [40, 11.6, 8], [DECK, 11.2, 7.6], [DECK + 0.1, 9.6, 6.6], [82, 8.8, 6], [84, 9.8, 7], [89, 9.4, 6.6]], { cx: s * (HALF + 14), cz: z, weight: 1.2 });
      m.put(move(s * (HALF + 14), 0, 0), () => m.put(turn(z > 0 ? 0 : 180), () => m.arch(0, DECK + 1, 6, 15, 30.7, { n: 5 })));
    }
    m.box(s * (HALF + 14) - 12, s * (HALF + 14) + 12, 0, DECK - 4, -20, 20);
    for (const x of [320, 360, 398]) m.box(s * x - 3, s * x + 3, 0, DECK - 4, -16, 16, { weight: 0.9 });
  }
  m.line([0, high(0), 0], [0, high(0) + 15, 0], 1.2);
  times(30, (i) => { const [x, z] = [rough(i, 31) * 520, rough(i, 32) * 240]; m.line([x - 15, 0, z], [x + 15, 0, z], 0.45); });
  return m;
}

/** The Cathedral of Brasilia: 16 curved columns, 40 m high. */
export function brasilia() {
  const m = kit();
  // Every column bends in to the ring near the top, and out again.
  const curve = [[0, 34, 0.7], [3, 29.5, 1.2], [8, 23, 1.9], [14, 16.6, 2.3], [20, 11.6, 2.3], [25, 8.7, 2], [29, 8, 1.6], [33, 9, 1.2], [37, 11.4, 0.8], [40, 14.2, 0.35]];
  const at = (a, r, y, side) => [r * cos(a) - side * sin(a), y, r * sin(a) + side * cos(a)];
  times(16, (i) => {
    const a = i / 16 * PI * 2;
    const next = a + PI / 8;
    m.skin(curve.map(([y, r, d]) => [at(a, r + 0.3, y, 0), at(a, r - d, y, 0.55), at(a, r - d, y, -0.55)]), { closed: true, weight: 0.8 });
    m.path(curve.map(([y, r]) => at(a, r + 0.3, y, 0)), 2);
    // Glass between the columns.
    const glass = curve.slice(0, 7).map(([y, r, d]) => steps(0, 1, 4).map((t) => { const k = r - d - 0.2; const [p, q] = [at(a, k, y, 0), at(next, k, y, 0)]; return p.map((v, j) => mix(v, q[j], t)); }));
    m.skin(glass, { along: 1, across: 1, weight: 0.4, tone: 0.55 });
  });
  m.revolve([[8.4, 28.6], [8.4, 30]], 32, { across: 0, weight: 1.4 });
  m.dome(8, 29.4, 1.4, 16, { weight: 0.6 });
  m.line([0, 30, 0], [0, 43, 0], 2);
  m.line([-2.2, 39.4, 0], [2.2, 39.4, 0], 2);
  // The pool, and the bronze evangelists by the dark entrance.
  m.revolve([[46, -0.8], [46, 0], [36, 0], [35.4, -0.6]], 48, { across: 0, weight: 1 });
  m.face(ring(46, -0.1, 48), 0.6);
  for (const [x, z] of [[-9, 52], [9, 52], [9, 59], [9, 66]]) { m.loft([[0, 0.9, 0.7, x, z], [3, 0.6, 0.5, x, z], [4.4, 0.8, 0.5, x, z], [5, 0.3, 0.3, x, z], [5.6, 0.35, 0.35, x, z], [6, 0.05, 0.05, x, z]], 8, { weight: 0.8 }); }
  m.path([[-4, 0, 46], [-4, 0, 74]], 1);
  m.path([[4, 0, 46], [4, 0, 74]], 1);
  // The bell tower: four bells in a row on a beam.
  m.put(move(38, 0, 44), () => { for (const x of [-7, 7]) m.stack([[0, 0.5, 1.4], [20, 0.4, 0.8]], { cx: x }); m.box(-9, 9, 14.6, 15.8, -0.8, 0.8, { weight: 1.2 }); for (const x of [-4.8, -1.6, 1.6, 4.8]) m.revolve([[1.3, 10.4], [0.9, 11.6], [0.7, 13], [0.1, 13.6]], 10, { cx: x, weight: 0.8 }); });
  return m;
}

/** Azadi Tower, Tehran, 45 m. */
export function azadi() {
  const m = kit();
  const H = 45;
  // Four feet sweep up into one block. Half the width and depth at a height.
  const outer = (y) => { const t = min(1, y / 30); return [11.4 + 20 * (1 - t) ** 2.5, 8.4 + 12.6 * (1 - t) ** 2.5]; };
  // The great arch in front is a parabola, the one from side to side is lower and pointed.
  const arch = (y) => 10.8 * sqrt(max(0, 1 - y / 23.5));
  const side = (y) => (y < 14.5 ? 7.4 * (1 - (y / 14.5) ** 1.8) ** 0.62 : 0);
  const ys = [...steps(0, 14.5, 9), ...steps(14.5, 23.5, 6).slice(1), 26, 29, 32, 35, 38, 41, H];
  for (const s of [-1, 1]) for (const q of [-1, 1]) {
    m.skin(ys.map((y) => { const [x, z] = outer(y); return steps(0, 1, 5).map((t) => [q * mix(arch(y), x, t), y, s * z]); }), { along: 1, across: 1, weight: 0.6 });
    m.skin(ys.map((y) => { const [x, z] = outer(y); return steps(0, 1, 4).map((t) => [s * x, y, q * mix(min(side(y), z), z, t)]); }), { along: 1, across: 1, weight: 0.6 });
    // The inside of the big arch.
    m.skin(ys.filter((y) => y <= 23.5).map((y) => { const z = outer(y)[1]; return [[q * arch(y), y, s * z], [q * arch(y), y, s * min(side(y) * 0.9, z)]]; }), { along: 1, across: 0, weight: 0.5, tone: 0.5 });
  }
  const low = ys.filter((y) => y <= 23.5);
  for (const s of [-1, 1]) {
    m.path([...low.map((y) => [-arch(y), y, s * outer(y)[1]]), ...[...low].reverse().map((y) => [arch(y), y, s * outer(y)[1]])], 2.2);
    // The pointed arch above it, with a net of ribs in between.
    const upper = steps(0, 1, 10).map((t) => [mix(11.4, 0, t ** 1.5), mix(20, 33.5, t ** 0.8)]);
    for (const q of [-1, 1]) {
      m.path(upper.map(([x, y]) => [q * min(x, outer(y)[0]), y, s * (outer(y)[1] + 0.1)]), 1.6);
      upper.slice(1, -1).forEach(([x, y], i) => { const yy = 23.5 * (1 - (x / 11.4) ** 2 * 0.72); m.line([q * x, y, s * (outer(y)[1] + 0.1)], [q * x * 0.8, yy + 0.4, s * (outer(yy)[1] + 0.1)], 0.9); if (i % 2) m.line([q * x, y, s * (outer(y)[1] + 0.1)], [q * upper[i][0] * 0.55, min(33, yy + 3), s * (outer(yy)[1] + 0.1)], 0.7); });
    }
    m.path(steps(-1, 1, 14).map((u) => { const y = 14.5 * (1 - abs(u) ** 1.7) ** 0.62; return [s * (outer(y)[0] + 0.1), y, u * 7.4]; }), 1.8);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.path(ys.map((y) => { const [x, z] = outer(y); return [sx * x, y, sz * z]; }), 2);
  // The top, with narrow windows and a crown of steps.
  m.stack([[H, 12, 9], [H + 1.2, 12, 9]], { weight: 1.2 });
  m.stack([[H + 1.2, 10.4, 7.4], [H + 3, 10.4, 7.4]]);
  for (const a of [0, 180]) m.put(turn(a), () => { times(5, (i) => m.arch(-7.6 + i * 3.8, 36.5, 1.7, 6.4, 8.45, { pointed: true, n: 3 })); });
  for (const a of [90, 270]) m.put(turn(a), () => { times(3, (i) => m.arch(-4.6 + i * 4.6, 36.5, 1.7, 6.4, 11.45, { pointed: true, n: 3 })); });
  m.dome(4, H + 3, 2.4, 12, { weight: 0.7 });
  m.box(-46, 46, -1.2, 0, -34, 34, { weight: 0.9 });
  times(9, (i) => { m.line([-40 + i * 10, 0.05, -34], [-40 + i * 10, 0.05, 34], 0.35); m.line([-46, 0.05, -32 + i * 8], [46, 0.05, -32 + i * 8], 0.35); });
  return m;
}

/** The Treasury in Petra, 39 m, cut out of the rock. */
export function petra() {
  const m = kit();
  const column = (x, y, h, z, r = 0.95) => {
    m.revolve([[r * 1.25, y], [r, y + 0.5], [r * 0.86, y + h - 1.6], [r * 1.3, y + h - 0.2]], 10, { cx: x, cz: z, weight: 0.7 });
    m.box(x - r * 1.35, x + r * 1.35, y + h - 0.2, y + h + 0.3, z - r * 1.35, z + r * 1.35, { weight: 0.8 });
  };
  // Below: six columns, a frieze and a gable over the four in the middle.
  m.box(-12.6, 12.6, -0.8, 0, -6, 3);
  for (const x of [-11.2, -7.2, -3, 3, 7.2, 11.2]) column(x, 0, 12.6, abs(x) > 8 ? 0.2 : 1.6);
  m.box(-12.6, 12.6, 0, 12.9, -8, -3.4, { weight: 0.8 });
  m.arch(0, 0.6, 3.6, 8.6, -3.35, { flat: true, tone: 0.2, weight: 1.4 });
  for (const s of [-1, 1]) { m.box(s * 9.2 - 3.4, s * 9.2 + 3.4, 0, 12.9, -3.4, -0.4, { weight: 0.8 }); m.path([[s * 9.2 - 1, 2.4, -0.3], [s * 9.2 + 1, 2.4, -0.3], [s * 9.2 + 1, 9, -0.3], [s * 9.2 - 1, 9, -0.3]], 0.7, true); }
  m.box(-12.6, 12.6, 12.9, 15.6, -8, 1.4, { weight: 1.2 });
  m.box(-8.6, 8.6, 12.9, 15.6, 1.4, 3, { weight: 1.2 });
  m.line([-12.6, 14.2, 1.45], [12.6, 14.2, 1.45], 0.7);
  times(20, (i) => m.path(ring(0.42, 0, 6).map(([x, , y]) => [-11.6 + i * 1.22 + x, 14.9 + y, abs(-11.6 + i * 1.22) < 8.4 ? 3.05 : 1.45]), 0.5, true));
  const gable = (z) => [[-8.9, 15.6, z], [0, 19.6, z], [8.9, 15.6, z]];
  m.skin([gable(3.1), gable(-4)], { weight: 1.2 });
  m.face(gable(3.1));
  m.path(gable(3.15), 1.4, true);
  m.box(-12.6, 12.6, 15.6, 20.4, -8, -0.4, { weight: 1 });
  // Above: a round temple between the halves of a broken gable.
  for (const s of [-1, 1]) m.put(([x, y, z]) => [x * s, y, z], () => {
    for (const x of [6.4, 11.4]) column(x, 20.4, 8.4, 0.2, 0.75);
    m.box(5.2, 12.4, 20.4, 28.8, -8, -2, { weight: 0.8 });
    m.path([[8, 21.6, -1.9], [9.8, 21.6, -1.9], [9.8, 26.6, -1.9], [8, 26.6, -1.9]], 0.8, true);
    m.loft([[21.8, 0.7, 0.4, 8.9, -1.5], [24, 0.45, 0.35, 8.9, -1.5], [25.2, 0.55, 0.3, 8.9, -1.5], [25.7, 0.2, 0.2, 8.9, -1.5], [26.2, 0.25, 0.25, 8.9, -1.5]], 7, { weight: 0.6 });
    m.box(5.2, 12.6, 29.1, 31, -8, 1.3, { weight: 1.1 });
    const half = (z) => [[5.2, 31, z], [5.2, 34.4, z], [12.8, 31, z]];
    m.skin([half(1.4), half(-8)], { weight: 1.1 });
    m.face(half(1.4));
    m.path(half(1.45), 1.4, true);
  });
  for (const a of [-1.1, -0.37, 0.37, 1.1]) column(3.5 * sin(a), 20.4, 8.4, -1.6 + 3.5 * cos(a), 0.62);
  m.revolve([[2.7, 20.4], [2.7, 29.1]], 16, { cz: -1.6, across: 2, weight: 0.6 });
  m.loft([[21, 0.9, 0.5, 0, 1.4], [23.6, 0.55, 0.45, 0, 1.4], [25.2, 0.7, 0.4, 0, 1.4], [25.8, 0.25, 0.25, 0, 1.4], [26.5, 0.3, 0.3, 0, 1.4]], 8, { weight: 0.8 });
  m.revolve([[4.5, 29.1], [4.5, 31], [4.8, 31.2], [3.4, 33], [1.4, 35.2], [0.8, 35.8]], 16, { cz: -1.6, weight: 1 });
  m.revolve([[0.9, 35.8], [0.6, 36.4], [1.2, 37.4], [1, 38.6], [0.3, 39.2], [0.4, 39.8]], 10, { cz: -1.6, weight: 0.9 });
  // The cliff around it, hanging over the front.
  const cliff = (z, k) => [[-13, -0.8], [-13.4, 8], [-13, 17], [-13.4, 26], [-13.2, 34], [-10.5, 40], [-4, 42.5], [4, 42.5], [10.5, 40], [13.2, 34], [13.4, 26], [13, 17], [13.4, 8], [13, -0.8]].map(([x, y], i) => [x + Math.sign(x) * (k * (3.6 + rough(i, k) * 2)), y + (y > 36 ? k * (4 + rough(i, k + 3) * 2) : 0), z + (k ? rough(i, k + 5) * 2.4 : 0)]);
  m.skin([cliff(-8, 0), cliff(2.6, 0.12), cliff(6, 0.9), cliff(6.4, 2.2), cliff(3, 3.8)], { weight: 0.8, tone: 0.75 });
  m.face(cliff(-8, 0), 0.6);
  for (const s of [-1, 1]) times(9, (i) => m.path(steps(0, 1, 6).map((t) => [s * mix(15, 25, t), 3 + i * 4.4 + sin(t * 5 + i) * 1.1, 6.2 + sin(t * 9 + i * 2) * 0.3]), 0.45));
  return m;
}
