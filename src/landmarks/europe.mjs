import { head, robed } from './figure.mjs';
import { kit, mix, move, ring, rough, steps, turn } from './kit.mjs';

/* Landmarks in Europe. Sizes are in metres, and close to the real ones unless a comment says otherwise. */

const { PI, sin, cos, abs, sqrt, hypot, exp, cosh, max, min } = Math;
const times = (n, draw) => { for (let i = 0; i < n; i++) draw(i); };
const for3 = (draw) => [-1, 0, 1].forEach(draw);
const at = (x, y, z, draw, m) => m.put(move(x, y, z), draw);

/** Saint Basil's Cathedral, Moscow. */
export function basil() {
  const m = kit();
  const chapel = (cx, cz, r, wall, drum, dome, look) => {
    m.put(move(cx, 0, cz), () => {
      m.revolve([[r, 6], [r, wall], [r * 1.1, wall + 0.6], [r * 1.1, wall + 1.4]], 8, { phase: 0.5, weight: 1 });
      // Rows of small gables, each a step further in.
      times(3, (k) => {
        const [rr, y] = [r * (1.05 - k * 0.17), wall + 1.4 + k * 1.7];
        times(8, (i) => m.put(turn(i * 45), () => m.arch(0, y, rr * 0.8, 2.2, rr * 0.93, { pointed: true, tone: 0.75, n: 3, weight: 0.7 })));
        m.revolve([[rr * 0.96, y], [rr * 0.82, y + 1.8]], 8, { phase: 0.5, along: 0, across: 0 });
      });
      times(8, (i) => m.put(turn(i * 45), () => m.arch(0, wall - 7, r * 0.34, 4.6, r * 0.925, { weight: 0.7 })));
      const y = wall + 6;
      m.revolve([[r * 0.56, y], [r * 0.56, y + drum], [r * 0.68, y + drum + 0.5]], 12, { across: 2, weight: 0.8 });
      const [size, high] = dome;
      m.onion(size, y + drum + 0.5, high, 24, { along: 0, across: 2, weight: 0.8, ...look });
      const top = y + drum + 0.5 + high;
      m.line([0, top - 0.5, 0], [0, top + 3.4, 0], 1.6);
      m.line([-0.9, top + 2.3, 0], [0.9, top + 2.3, 0], 1.4);
    });
  };
  // The gallery that ties all chapels together.
  const plan = (r, y) => ring(r, y, 8, 0, 0, 0.5);
  m.skin([plan(23, 0), plan(23, 6), plan(24, 6.4), plan(24, 7)], { closed: true, weight: 1.1 });
  m.face(plan(24, 7));
  times(8, (i) => m.put(turn(i * 45), () => times(4, (k) => m.arch(-6.4 + k * 4.25, 0.6, 3, 4.4, 21.3, { weight: 0.7 }))));
  // Every dome has its own pattern.
  const [near, far] = [16, 14.5];
  [{ twist: 5 }, { along: 1, across: 2 }, { twist: -7 }, { across: 1 }].forEach((look, i) => {
    const a = i * PI / 2;
    chapel(near * sin(a), near * cos(a), 5.6, 18, 5, [5, 10.5], look);
  });
  [{ twist: 8, along: 2 }, { along: 1, across: 3 }, { twist: -4 }, { along: 1, twist: 3 }].forEach((look, i) => {
    const a = (i + 0.5) * PI / 2;
    chapel(far * sin(a), far * cos(a), 3.9, 13, 3.6, [3.6, 7.6], look);
  });
  // The tent roof in the middle, with a small gold dome.
  m.revolve([[6.5, 7], [6.5, 27], [7.2, 27.6], [7.2, 29]], 8, { phase: 0.5 });
  times(8, (i) => m.put(turn(i * 45), () => { m.arch(0, 20, 2, 6, 6.05, {}); m.arch(0, 29, 4.6, 3.6, 6.3, { pointed: true, tone: 0.75 }); }));
  m.revolve(steps(0, 1, 7).map((t) => [mix(6.3, 1.3, t), mix(29, 50, t)]), 8, { phase: 0.5, weight: 1 });
  m.revolve([[1.5, 50], [1.5, 53]], 8);
  m.onion(2.1, 53, 4.6, 12, { across: 1, along: 3 });
  m.line([0, 57, 0], [0, 61.5, 0], 1.8);
  m.line([-1.2, 60, 0], [1.2, 60, 0], 1.6);
  // Bell tower.
  m.put(move(25, 0, -19), () => {
    m.stack([[0, 4], [13, 4]]);
    m.revolve([[4, 13], [4, 19]], 8, { phase: 0.5 });
    m.cone(4.6, 19, 11, 8, { phase: 0.5 });
    m.onion(1, 29.5, 2.4, 8, { along: 0 });
  });
  return m;
}

/** The Motherland Calls, Volgograd: 85 m to the tip of the sword. */
export function motherland() {
  const m = kit();
  // A grassy hill with the path around it.
  m.revolve([[34, -9], [26, -4], [17, -0.5], [13, 0]], 32, { across: 2, weight: 0.5, tone: 0.7 });
  m.face(ring(13, 0, 24));
  m.box(-8, 8, 0, 2.5, -7, 8, { weight: 1.2 });
  m.put(move(0, 2.5, 0), () => {
    // One leg steps forward, and the dress blows back.
    robed(m, [[0, 5.6, 6.4, 0.6, -1.2], [6, 5, 5.6, 0.5, -0.8], [14, 4.5, 4.4, 0.3, 0], [22, 4.4, 3.7, 0, 0.2], [28, 3.5, 2.9, -0.1, 0.2], [34, 4.2, 3.4, -0.2, 0.5], [39, 4.5, 2.9, -0.3, 0.3], [42, 3, 2, -0.2, 0.1], [44, 1.4, 1.4, -0.1, 0.3]], { folds: 6, deep: 0.2, fade: 0.6 });
    m.limb([[-1.6, 21, 2.2, 2.3], [-2.4, 12, 6, 2], [-2.4, 5, 6.4, 1.4], [-2.4, 0.6, 7, 1.1]], 8, { weight: 0.8 });
    // The dress behind her, in the wind.
    const cloth = (t, v) => [2.6 + v * (3 + 9 * sin(t * 2.3)), mix(27, 3, t) + v * 5 * (1 - t) + sin(v * 5) * 0.6, -1 - v * (6 + 3 * t) + sin(t * 8 + v * 3) * 1.4 * v];
    m.skin(steps(0, 1, 7).map((v) => steps(0, 1, 8).map((t) => cloth(t, v))), { weight: 0.7 });
    const scarf = (t, v) => [2 + 13 * t, 41 - 3 * v * (1 + t) - 5 * t * t + sin(t * 8) * 0.9, -1.5 - 6 * t + v];
    m.skin(steps(0, 1, 2).map((v) => steps(0, 1, 9).map((t) => scarf(t, v))), { weight: 0.8 });
    // She calls over her shoulder.
    m.put(move(0, 47.2, 0.2), () => m.put(turn(52), () => { head(m, 0, 0, 0, 2.3); m.loft([[-1.5, 0.5, 0.3, 0, 2.2], [-0.8, 0.5, 0.3, 0, 2.3]], 8, { tone: 0.3 }); }));
    // Left arm: stretched back with an open hand.
    m.limb([[3.4, 40.2, 0, 1.9], [8, 41.2, -1.5, 1.5], [12, 42.4, -2.6, 1.3], [16.5, 44, -3.6, 0.95], [18, 44.6, -4, 1.15], [20.4, 45.6, -4.6, 0.3]], 8, { weight: 0.8 });
    // Right arm and the sword.
    m.limb([[-3.6, 40, 0.2, 1.9], [-7.4, 43.6, 0.8, 1.6], [-9.4, 48, 1.2, 1.25], [-10.4, 51.6, 1.4, 1.2], [-10.8, 53.4, 1.5, 0.8]], 8, { weight: 0.8 });
    const [a, b] = [[-10.2, 50.6], [-16.6, 82.5]];
    m.line([-13, 53, 1.4], [-8.4, 53.9, 1.4], 2.6);
    const blade = (t, w) => [mix(a[0], b[0], t) + w, mix(a[1], b[1], t) + w * 0.2, 1.4];
    const outline = [blade(0.1, -0.95), blade(0.93, -0.65), blade(1, 0), blade(0.93, 0.65), blade(0.1, 0.95)];
    m.face(outline);
    m.path(outline, 1.5, true);
    m.line(blade(0.1, 0), blade(1, 0), 0.8);
  });
  return m;
}

/** Mother Ukraine, Kyiv: 102 m with its base. */
export function ukraine() {
  const m = kit();
  m.revolve([[46, -4], [40, 0], [40, 5], [36, 5.5]], 32, { across: 2, weight: 0.8 });
  m.face(ring(36, 5.5, 32));
  // The museum: a flaring block on slanted walls.
  m.revolve([[25, 5.5], [21, 17], [27, 18.5], [27, 23], [17, 24]], 16, { across: 1, weight: 1 });
  m.face(ring(17, 24, 16));
  m.stack([[24, 12, 12], [32, 9, 9], [38, 7.5, 7.5], [40, 8.5, 8.5], [41, 8.5, 8.5]], { weight: 1.1 });
  m.put(move(0, 41, 0), () => {
    robed(m, [[0, 5.6, 5], [4, 5, 4.4], [13, 4.6, 3.9], [21, 4.2, 3.5], [27, 3.7, 3], [32, 4.4, 3.5], [36, 4.7, 3], [38.6, 3, 2], [40.6, 1.4, 1.4]], { folds: 9, deep: 0.12, fade: 0.75 });
    m.revolve([[4, 26.4], [4.1, 27.4]], 16, { across: 0, weight: 1.6 });
    head(m, 0, 43.4, 0.2, 2.2);
    // Both arms go up: the sword in her right hand, the shield in her left.
    m.limb([[-3.8, 36.6, 0, 1.8], [-8, 40, 0.5, 1.45], [-10.6, 45, 0.8, 1.15], [-11.4, 48, 0.9, 0.9]], 8, { weight: 0.8 });
    m.limb([[3.8, 36.6, 0, 1.8], [8, 40, 0.5, 1.45], [10.6, 45, 0.4, 1.15], [11.4, 48, 0.2, 0.9]], 8, { weight: 0.8 });
    m.box(-12.4, -10.4, 47, 48.4, 0.2, 1.6, { weight: 1.2 });
    m.box(-13.4, -9.4, 49.4, 50.2, 0.5, 1.3, { weight: 1.4 });
    const blade = [[-12.3, 50.2, 0.9], [-12.1, 60, 0.9], [-11.4, 62.5, 0.9], [-10.7, 60, 0.9], [-10.5, 50.2, 0.9]];
    m.face(blade);
    m.path(blade, 1.6, true);
    // The shield, seen from the front, with a ring and rays.
    m.put(move(11.6, 53.4, 0.8), () => {
      const plate = (k, z) => [[-4.2, 6], [4.2, 6], [4.2, -2.6], [0, -6.6], [-4.2, -2.6]].map(([x, y]) => [x * k, y * k, z]);
      m.skin([plate(1, 0), plate(1, 0.9), plate(0.88, 1.3)], { closed: true, weight: 1.3 });
      m.face(plate(0.88, 1.3));
      m.face(plate(1, 0));
      const disc = ring(2.2, 0, 20).map(([x, , y]) => [x, y + 0.6, 1.4]);
      m.path(disc, 1, true);
      disc.forEach((p, i) => i % 2 || m.line(p, [p[0] * 1.4, (p[1] - 0.6) * 1.4 + 0.6, 1.4], 0.8));
    });
  });
  return m;
}

/** Palace of Culture and Science, Warsaw, 237 m. */
export function culture() {
  const m = kit();
  const block = (x, z, y0, y1, cx = 0, cz = 0, ribs = 5) => {
    m.put(move(cx, 0, cz), () => {
      m.box(-x, x, y0, y1, -z, z, { weight: 1.1 });
      for (const [w, d, a] of [[x, z, 0], [z, x, 90], [x, z, 180], [z, x, 270]]) {
        m.put(turn(a), () => { const n = max(2, Math.round(w * 2 / ribs)); times(n - 1, (i) => m.line([mix(-w, w, (i + 1) / n), y0 + 1, d], [mix(-w, w, (i + 1) / n), y1 - 3, d], 0.5)); m.line([-w, y1 - 3, d], [w, y1 - 3, d], 0.7); });
      }
      // Stone crowns on the corners.
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.cone(min(1.6, x / 7), y1, min(9, x / 2.4), 4, { cx: sx * x * 0.94, cz: sz * z * 0.94, phase: 0.5, weight: 0.8 });
      const teeth = Math.round(x / 2.6);
      for (const s of [-1, 1]) times(teeth, (i) => m.line([mix(-x, x, (i + 0.5) / teeth), y1, s * z], [mix(-x, x, (i + 0.5) / teeth), y1 + 3, s * z], 0.7));
    });
  };
  block(72, 50, 0, 18);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) block(17, 14, 0, 30, sx * 62, sz * 44);
  block(40, 34, 18, 42);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) block(7.5, 7.5, 42, 62, sx * 25, sz * 25, 4);
  block(21, 21, 42, 118, 0, 0, 4.4);
  block(16.5, 16.5, 118, 142, 0, 0, 4.4);
  block(12, 12, 142, 168, 0, 0, 4);
  m.sides(() => {
    const dial = ring(4, 0, 24).map(([x, , y]) => [x, y + 157, 12.2]);
    m.face(dial, 0.6);
    m.path(dial, 1.5, true);
    m.path([[0, 160, 12.4], [0, 157, 12.4], [2.2, 158, 12.4]], 1.4);
    m.arch(0, 0, 14, 15, 50.2, { flat: true });
    times(6, (i) => m.box(-13 + i * 4.8, -11 + i * 4.8, 0, 16, 51, 53));
  });
  m.stack([[168, 8], [178, 7], [178.1, 5], [186, 4.4]]);
  m.stack([[186, 3], [200, 1.8], [237, 0.15]], { weight: 1.3 });
  times(5, (i) => m.stack([[190 + i * 7, 2.7 - i * 0.4], [191 + i * 7, 2.7 - i * 0.4]], { weight: 0.8 }));
  return m;
}

/** Saint Mary's Basilica, Krakow, with its two unequal towers. */
export function stmary() {
  const m = kit();
  const tower = (cx, tall) => m.put(move(cx, 0, 22), () => {
    m.box(-5.2, 5.2, 0, tall, -5.2, 5.2, { weight: 1.3 });
    m.sides(() => times(5, (i) => {
      const y = tall * (0.14 + i * 0.168);
      m.line([-5.2, y - 2, 5.2], [5.2, y - 2, 5.2], 0.8);
      for (const x of [-2, 2]) m.arch(x, y, 1.9, tall * 0.115, 5.2, { pointed: true, weight: 0.8, n: 4 });
    }));
  });
  // The left tower is the higher one: a needle in a crown of small spires.
  tower(-9.5, 54);
  m.put(move(-9.5, 0, 22), () => {
    m.revolve([[5.4, 54], [5.4, 62], [6, 62.5], [6, 63.4]], 8, { phase: 0.5, weight: 1.1 });
    times(8, (i) => m.put(turn(i * 45), () => m.arch(0, 55.5, 1.7, 5.6, 5, { pointed: true, n: 4 })));
    m.revolve([[4.4, 63.4], [2.2, 71], [0.9, 80], [0.08, 87]], 8, { phase: 0.5, weight: 1.1 });
    m.revolve([[2.9, 70], [3, 71], [2.2, 71.4]], 16, { across: 0, weight: 1.3 });
    for (const [x, , z] of ring(5.2, 0, 8, 0, 0, 0.5)) { m.revolve([[1, 61], [1, 66]], 6, { cx: x, cz: z, weight: 0.7 }); m.cone(1.25, 66, 7, 6, { cx: x, cz: z, weight: 0.8 }); }
  });
  // The right one is lower and carries a rounded helmet.
  tower(9.5, 50);
  m.put(move(9.5, 0, 22), () => {
    m.stack([[50, 5.8], [51.2, 5.8]]);
    m.revolve([[5.4, 51.2], [5.6, 53.5], [4.6, 56.5], [2.4, 58.4], [1.9, 59], [1.9, 63], [2.5, 63.5], [2.2, 65.5], [0.8, 67], [0.1, 71]], 12, { weight: 0.9 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.revolve([[0.9, 51.2], [0.9, 53.5], [1.2, 54], [0.1, 57]], 8, { cx: sx * 4.8, cz: sz * 4.8, weight: 0.7 });
  });
  // The front between them, with the porch.
  m.box(-4.4, 4.4, 0, 30, 16, 25, { weight: 1 });
  m.arch(0, 10, 5.6, 17, 25, { pointed: true, weight: 1.2 });
  for (const x of [-1.4, 0, 1.4]) m.line([x, 10, 25.1], [x, 22, 25.1], 0.6);
  m.put(turn(90), () => m.gable(-25, 10, 30, 42, -4.6, 4.6));
  m.revolve([[4.2, 0], [4.2, 7], [4.6, 7.4], [3, 10], [0.6, 12.4], [0.1, 14]], 8, { cz: 27.5, phase: 0.5, weight: 0.9 });
  // Nave, aisles and choir.
  m.put(turn(90), () => {
    m.box(-17, 46, 0, 28, -6, 6, { weight: 1 });
    m.gable(-17, 46, 28, 41, -7, 7, { weight: 1.2 });
    m.box(-17, 14, 0, 14, -15, 15);
    for (const s of [-1, 1]) m.skin([[[-17, 14, s * 15], [14, 14, s * 15]], [[-17, 19, s * 6], [14, 19, s * 6]]]);
    m.revolve([[1.2, 41], [1.2, 45], [0.1, 53]], 6, { cx: 16, weight: 0.8 });
    for (const s of [0, 180]) m.put(turn(s), () => times(4, (i) => { const x = 18 + i * 7.6; m.arch(s ? -x : x, 6, 3, 19, 6, { pointed: true, n: 4 }); }));
  });
  return m;
}

/** The mills of Kinderdijk. */
export function kinderdijk() {
  const m = kit();
  const mill = (rotor, fine = 1) => {
    // An eight-sided thatched body on a brick foot.
    m.revolve([[6.6, 0], [6.3, 4]], 8, { phase: 0.5, weight: 1.2 });
    m.revolve(steps(0, 1, fine ? 7 : 2).map((t) => [mix(6.9, 3.7, t ** 0.85), mix(4, 17.5, t)]), 8, { phase: 0.5, weight: 0.9 });
    m.arch(0, 0, 1.7, 3.2, 6.1, { flat: true });
    for (const [x, y, z] of [[-1.7, 6, 5.95], [1.7, 6, 5.95], [0, 11, 4.7]]) { m.path([[x - 0.6, y, z], [x + 0.6, y, z], [x + 0.6, y + 1.6, z - 0.2], [x - 0.6, y + 1.6, z - 0.2]], 1, true); m.line([x, y, z], [x, y + 1.6, z - 0.2], 0.7); }
    // The cap, like an upturned boat.
    const cap = (z, k) => [[-3.9 * k, 17.4], [-3.4 * k, 19.8], [-1.5 * k, 21.6 + k * 0.4], [1.5 * k, 21.6 + k * 0.4], [3.4 * k, 19.8], [3.9 * k, 17.4]].map(([x, y]) => [x, y, z]);
    const ends = [cap(4.6, 0.8), cap(1.5, 1), cap(-2.5, 0.92), cap(-4.6, 0.55)];
    m.skin(ends, { weight: 1 });
    m.face(ends[0]);
    m.face(ends[3]);
    // The tail and its long poles down to the ground, to turn the cap into the wind.
    for (const s of [-1, 1]) { m.line([3.6 * s, 18.4, -2.5], [0, 2.4, -13], 1.3); m.line([5.2 * s, 18.6, 0.5], [0.4 * s, 4, -12], 1.1); }
    m.line([-5.2, 18.6, 0.5], [5.2, 18.6, 0.5], 1.2);
    m.line([0, 20.4, -4.4], [0, 0.4, -14.4], 1.8);
    m.put(move(0, 2.2, -13.5), () => { const wheel = ring(1.6, 0, 12).map(([x, , y]) => [x, y, 0]); m.path(wheel, 1.2, true); times(6, (i) => m.line(wheel[i], wheel[i + 6], 0.8)); });
    // Four sails with their lattice, almost down to the grass.
    m.put(move(0, 19.4, 0), () => {
      m.limb([[0, 0, 4, 0.5], [0, 0, 6.6, 0.45]], 8);
      times(4, (i) => {
        const a = rotor + i * PI / 2;
        const p = (r, w) => [r * sin(a) + w * cos(a), r * cos(a) - w * sin(a), 6.4 + w * 0.14];
        m.line(p(0, 0), p(14.4, 0), 2.4);
        m.path([p(2.6, 0), p(2.6, 2.1), p(14.2, 2.1), p(14.2, 0)], 1);
        m.path([p(2.6, 0), p(2.6, -0.7), p(14.2, -0.7), p(14.2, 0)], 0.8);
        for (const w of [0.7, 1.4]) m.line(p(2.6, w), p(14.2, w), 0.6);
        times(fine ? 17 : 8, (k) => { const r = mix(2.6, 14.2, (k + 1) / (fine ? 18 : 9)); m.line(p(r, -0.7), p(r, 2.1), 0.6); });
      });
    });
  };
  mill(0.62);
  at(-21, 0, -9, () => m.put(turn(-8), () => mill(0.35, 0)), m);
  at(13, 0, -22, () => m.put(turn(-8), () => mill(0.95, 0)), m);
  // The grass, and the canal with reed in front.
  const edge = (d) => steps(-1, 1, 16).map((t) => [25 * t, 0, d + 1.2 * sin(t * 5)]);
  m.skin([edge(11), edge(12.5).map(([x, , z]) => [x, -1.2, z])], { weight: 0.7 });
  m.path(edge(21).map(([x, , z]) => [x, -1.2, z]), 0.8);
  const grass = [[-28, -0.05, -26], [25, -0.05, -30], ...edge(11).reverse()];
  m.face(grass, 0.6);
  m.path(grass, 0.6, true);
  times(16, (i) => { const [x, z] = [rough(i, 5) * 44, 16.5 + rough(i, 6) * 6]; m.line([x - 1.8, -1.2, z], [x + 1.8, -1.2, z], 0.6); });
  times(44, (i) => { const t = i / 22 - 1; const [x, z] = [25 * t, 12.6 + 1.2 * sin(t * 5)]; m.line([x, -1.2, z], [x + 0.5 * rough(i), 0.9 + rough(i, 3), z + 0.5 * rough(i, 2)], 0.6); });
  return m;
}

/** Erasmus Bridge, Rotterdam. The pylon is 139 m, the bridge a little shorter than in reality. */
export function erasmus() {
  const m = kit();
  const DECK = 14;
  const [foot, bend, top] = [[0, DECK - 2], [-20, 78], [-27, 139]];
  // Two legs that lean back, meet, and go on as one mast.
  const leg = (s) => {
    const rows = [[foot[0], foot[1], 17, 4.6], [mix(foot[0], bend[0], 0.5), 46, 10.5, 3.9], [bend[0], bend[1], 3.6, 3.7]];
    m.skin(rows.map(([x, y, z, r]) => [[x - r, y, s * (z - r * 0.55)], [x + r, y, s * (z - r * 0.55)], [x + r, y, s * (z + r * 0.55)], [x - r, y, s * (z + r * 0.55)]]), { closed: true, weight: 1.4 });
  };
  leg(1);
  leg(-1);
  m.skin([[bend, 4, 5.8], [[-23, 108], 3.4, 3.6], [top, 1.6, 1.6]].map(([[x, y], a, b]) => [[x - a, y, -b], [x + a, y, -b], [x + a, y, b], [x - a, y, b]]), { closed: true, weight: 1.4 });
  // The deck, on its piers.
  const [west, east] = [-118, 212];
  m.box(west, east, DECK - 2.6, DECK, -16, 16, { weight: 1.2 });
  for (const z of [-7, 7]) m.line([west, DECK + 0.1, z], [east, DECK + 0.1, z], 0.6);
  times(34, (i) => m.line([mix(west, east, i / 33), DECK - 2.6, 16], [mix(west, east, i / 33), DECK, 16], 0.5));
  for (const [x, w] of [[0, 9], [-84, 6], [205, 5]]) m.skin([-1.5, DECK - 2.6].map((y, i) => [[x - w + i, y, -15], [x + w - i, y, -15], [x + w - i, y, 15], [x - w + i, y, 15]]), { closed: true, weight: 1.1 });
  // One fan of cables to the front on each side, and the heavy stays behind.
  for (const s of [-1, 1]) {
    times(16, (i) => {
      const t = i / 15;
      m.line([mix(-22, top[0], t), mix(96, 136, t), s * 1.6], [mix(42, 200, t), DECK, s * 15], 0.8);
    });
    times(4, (i) => m.line([top[0] - 1, 137 - i * 3, s * 1.5], [-84 - i * 2.4, DECK, s * 13], 1.5));
    m.line([bend[0], bend[1], s * 3], [-84, DECK, s * 13], 1);
  }
  // Water.
  times(18, (i) => { const [x, z] = [rough(i, 1) * 300 + 40, rough(i, 2) * 110]; m.line([x - 11, -1.5, z], [x + 11, -1.5, z], 0.5); });
  return m;
}

/** The Cube Houses, Rotterdam. */
export function cubes() {
  const m = kit();
  const SIDE = 7.5;
  // A cube on one corner: the long diagonal is upright.
  const long = SIDE * sqrt(3);
  const r = SIDE * sqrt(2 / 3);
  const cube = (cx, cz, spin) => m.put(move(cx, 7, cz), () => m.put(turn(spin), () => {
    const [low, high] = [ring(r, long / 3, 3), ring(r, long * 2 / 3, 3, 0, 0, 0.5)];
    const [bottom, top] = [[0, 0, 0], [0, long, 0]];
    times(3, (i) => {
      const next = (i + 1) % 3;
      // The three sides that face down, and the three of the roof.
      for (const [a, b, c, d, kind] of [[bottom, low[i], high[i], low[next], 0], [top, high[i], low[next], high[next], 1]]) {
        m.face([a, b, c, d]);
        m.path([a, b, c, d], 1.7, true);
        const on = (u, v) => a.map((x, k) => x + (b[k] - x) * u + (d[k] - x) * v);
        const panes = kind ? [[0.12, 0.42, 0.55, 0.85], [0.55, 0.85, 0.12, 0.42], [0.56, 0.84, 0.56, 0.84]] : [[0.3, 0.62, 0.62, 0.9], [0.66, 0.92, 0.3, 0.56], [0.22, 0.5, 0.22, 0.5]];
        for (const [u0, u1, v0, v1] of panes) {
          const pane = [on(u0, v0), on(u1, v0), on(u1, v1), on(u0, v1)];
          m.path(pane, 0.9, true);
          m.line(on((u0 + u1) / 2, v0), on((u0 + u1) / 2, v1), 0.5);
        }
        for (const t of [0.07, 0.93]) { m.line(on(t, 0.07), on(t, 0.93), 0.4); m.line(on(0.07, t), on(0.93, t), 0.4); }
      }
    });
  }));
  // Every house stands on its own trunk, and they touch their neighbours.
  const step = r * sqrt(3);
  const spots = [];
  for (let i = -2; i <= 2; i++) spots.push([i * step, 0]);
  for (let i = -1; i <= 2; i++) spots.push([(i - 0.5) * step, -step * sqrt(3) / 2]);
  for (const [x, z] of spots) {
    cube(x, z, 30);
    m.revolve([[1.9, 0], [1.9, 8.4]], 6, { cx: x, cz: z, weight: 1.1 });
    m.arch(x, 0, 1.2, 2.6, z + 1.7, { flat: true });
  }
  // The raised walkway below them.
  m.box(-32, 32, -1, 0, -17, 8, { weight: 1 });
  times(33, (i) => m.line([mix(-32, 32, i / 32), 0, 8], [mix(-32, 32, i / 32), 1.1, 8], 0.5));
  m.line([-32, 1.1, 8], [32, 1.1, 8], 0.9);
  for (const x of [-28, -14, 0, 14, 28]) m.box(x - 1, x + 1, -6, -1, 4, 6);
  return m;
}

/** The Elizabeth Tower with Big Ben, London, 96 m. */
export function bigben() {
  const m = kit();
  m.box(-7.4, 7.4, 0, 5, -7.4, 7.4, { weight: 1.2 });
  m.box(-6.4, 6.4, 5, 54, -6.4, 6.4, { weight: 1.4 });
  m.box(-7.3, 7.3, 54, 55.4, -7.3, 7.3, { weight: 1.2 });
  m.box(-7, 7, 55.4, 66.4, -7, 7, { weight: 1.4 });
  m.box(-7.7, 7.7, 66.4, 67.6, -7.7, 7.7, { weight: 1.2 });
  m.box(-6.2, 6.2, 67.6, 72.5, -6.2, 6.2);
  m.sides(() => {
    for (const x of [-4.6, -2.8, -1, 1, 2.8, 4.6]) m.line([x, 6, 6.4], [x, 53, 6.4], x === 1 || x === -1 ? 1 : 0.7);
    times(8, (i) => { const y = 9 + i * 5.7; m.line([-6.4, y, 6.4], [6.4, y, 6.4], 0.6); for (const x of [-3.7, 0, 3.7]) m.arch(x, y + 1, 1.1, 3.4, 6.4, { pointed: true, n: 3, weight: 0.6 }); });
    // The dial.
    const dial = (r, z) => ring(r, 0, 36).map(([x, , y]) => [x, y + 60.9, z]);
    m.face(dial(4.7, 7.04), 1.6);
    m.path(dial(4.7, 7.08), 1.8, true);
    m.path(dial(3.5, 7.08), 0.8, true);
    const [inner, outer] = [dial(3.5, 7.08), dial(4.7, 7.08)];
    times(12, (i) => m.line(inner[i * 3], outer[i * 3], 1.2));
    m.line([0, 60.9, 7.2], [0.4, 65.1, 7.2], 2);
    m.line([0, 60.9, 7.2], [2.4, 59.5, 7.2], 2.4);
    m.path([[-5.6, 55.8, 7.04], [5.6, 55.8, 7.04], [5.6, 66, 7.04], [-5.6, 66, 7.04]], 0.8, true);
    times(6, (i) => m.arch(-5 + i * 2, 68, 1.4, 4, 6.2, { pointed: true, n: 3, weight: 0.7 }));
    // Small gables in the roof.
    for (const [x, y, z] of [[-2.4, 75.5, 5.2], [2.4, 75.5, 5.2], [0, 78.5, 4.4]]) m.path([[x - 0.8, y, z], [x, y + 2.2, z], [x + 0.8, y, z]], 0.9, true);
  });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { m.stack([[66, 0.7], [71, 0.7], [75.5, 0.05]], { cx: sx * 7, cz: sz * 7, weight: 0.8 }); }
  m.stack([[72.5, 6.6], [82, 3.2]], { weight: 1.3 });
  for (const x of [-3.3, 0, 3.3]) m.sides(() => m.line([x, 72.5, 6.6], [x * 0.48, 82, 3.2], 0.6));
  m.stack([[82, 3.5], [82.8, 3.5]]);
  m.stack([[82.8, 2.6], [86.6, 2.6]]);
  m.sides(() => times(3, (i) => m.arch(-1.6 + i * 1.6, 83, 1.1, 3.2, 2.6, { pointed: true, n: 3, weight: 0.7 })));
  m.stack([[86.6, 3], [89, 1.7], [95, 0.25]], { weight: 1.3 });
  m.line([0, 95, 0], [0, 98.5, 0], 1.6);
  // A piece of the Houses of Parliament next to it.
  m.put(move(-7, 0, -6), () => {
    m.box(-46, 0, 0, 19, -14, 4, { weight: 1 });
    m.gable(-46, 0, 19, 25, -12, 2);
    times(12, (i) => { const x = -2 - i * 3.8; m.arch(x - 1.9, 3, 1.9, 6, 4, { pointed: true, n: 3, weight: 0.6 }); m.arch(x - 1.9, 11, 1.9, 6, 4, { pointed: true, n: 3, weight: 0.6 }); m.line([x, 0, 4], [x, 22, 4], 0.9); });
  });
  return m;
}

/** Tower Bridge, London. */
export function towerbridge() {
  const m = kit();
  const DECK = 9;
  for (const s of [-1, 1]) m.put(([x, y, z]) => [x * s, y, z], () => {
    m.put(move(40, 0, 0), () => {
      const pier = (y) => [[-10.5, y, -15], [0, y, -23], [10.5, y, -15], [10.5, y, 15], [0, y, 23], [-10.5, y, 15]];
      m.skin([pier(-3), pier(DECK - 1.5)], { closed: true, weight: 1.2 });
      m.face(pier(DECK - 1.5));
      m.put(turn(90), () => m.portal(-9, 9, DECK, 22, -8, 8, { w: 9.5, h: 10, pointed: true, n: 5 }));
      m.box(-8, 8, 22, 46, -9, 9, { weight: 1.2 });
      m.sides((i) => {
        const z = i % 2 ? 8 : 9;
        for (const y of [24, 31.5, 39]) { m.line([-8, y - 1, z], [8, y - 1, z], 0.8); for (const x of [-3.4, 0, 3.4]) m.arch(x, y, 2.1, 5.2, z, { pointed: true, n: 3, weight: 0.7 }); }
        // A gable on every side of the roof.
        m.path([[-3.4, 46, z], [-3.4, 50, z], [0, 55.5, z], [3.4, 50, z], [3.4, 46, z]], 1);
        m.face([[-3.4, 46, z], [-3.4, 50, z], [0, 55.5, z], [3.4, 50, z], [3.4, 46, z]]);
        m.arch(0, 47, 2.2, 5, z + 0.05, { pointed: true, n: 3 });
      });
      for (const x of [-8, 8]) for (const z of [-9, 9]) { m.revolve([[2, DECK], [2, 49], [2.4, 49.6], [2.4, 50.6]], 8, { cx: x, cz: z, weight: 0.8 }); m.cone(2.3, 50.6, 9.5, 8, { cx: x, cz: z, weight: 0.9 }); m.line([x, 60, z], [x, 62, z], 1.2); }
      m.stack([[46, 7, 8], [61, 2, 2.4], [62, 2, 2.4], [67, 0.1, 0.1]], { weight: 1.2 });
      m.line([0, 67, 0], [0, 70, 0], 1.3);
    });
    // Half of the walkways, the raised road, the chains and the tower on the bank.
    for (const z of [-5, 5]) { m.box(0, 32, 42, 46, z - 1.7, z + 1.7, { weight: 1 }); times(8, (i) => { m.line([i * 4, 42, z + 1.7], [i * 4 + 4, 46, z + 1.7], 0.5); m.line([i * 4 + 4, 42, z + 1.7], [i * 4, 46, z + 1.7], 0.5); }); }
    const [a, b] = [[30, DECK], [6, DECK + 15]];
    const leaf = [[a[0], a[1], -7.5], [b[0], b[1], -7.5], [b[0], b[1], 7.5], [a[0], a[1], 7.5]];
    m.face(leaf);
    m.path(leaf, 1.5, true);
    for (const z of [-7.5, 7.5]) { m.path([[a[0], a[1] - 5, z], [18, DECK + 3.4, z], [b[0], b[1] - 0.8, z]], 1.1); times(7, (i) => { const t = i / 7; m.line([mix(30, 6, t), mix(DECK, DECK + 15, t), z], [mix(30, 6, t), mix(DECK - 5, DECK + 14, t ** 0.8), z], 0.6); }); }
    const chain = (t) => [mix(49, 124, t), t < 0.62 ? mix(41, DECK + 3, 1 - (1 - t / 0.62) ** 2) : mix(DECK + 3, 25, ((t - 0.62) / 0.38) ** 1.8)];
    for (const z of [-7.5, 7.5]) {
      const up = steps(0, 1, 20).map(chain);
      m.path(up.map(([x, y]) => [x, y, z]), 1.6);
      m.path(up.map(([x, y], i) => [x, y - 2.6 * sin(PI * i / 20), z]), 1);
      up.forEach(([x, y], i) => { if (i) m.line([x, y, z], [x, DECK, z], 0.6); });
    }
    m.box(49, 128, DECK - 1.8, DECK, -8, 8, { weight: 1 });
    m.put(move(128, 0, 0), () => {
      m.box(-6, 6, -3, DECK - 1.8, -10, 10);
      m.put(turn(90), () => m.portal(-9, 9, DECK, 24, -4.5, 4.5, { w: 8.5, h: 10, pointed: true, n: 5 }));
      m.stack([[24, 4.5, 9], [31, 0.6, 4]], { weight: 1 });
      for (const x of [-4.5, 4.5]) for (const z of [-9, 9]) { m.revolve([[1.2, DECK], [1.2, 26]], 6, { cx: x, cz: z, weight: 0.7 }); m.cone(1.4, 26, 5, 6, { cx: x, cz: z, weight: 0.7 }); }
    });
  });
  return m;
}

/** The London Eye, 135 m. */
export function eye() {
  const m = kit();
  const [R, HUB] = [60, 69];
  m.put(move(0, HUB, 0), () => {
    const hoop = (r, z, n = 64) => ring(r, 0, n).map(([x, , y]) => [x, y, z]);
    const [front, back, inner] = [hoop(R, 3), hoop(R, -3), hoop(R - 5, 0)];
    for (const h of [front, back, inner]) m.path(h, 1.1, true);
    times(64, (i) => { const k = (i + 1) % 64; m.line(front[i], back[i], 0.6); m.line(front[i], inner[i], 0.6); m.line(back[i], inner[i], 0.6); m.line(inner[i], front[k], 0.45); });
    times(32, (i) => { const [x, y] = inner[i * 2]; m.line([x, y, 0], [x * 0.03, y * 0.03, i % 2 ? 5 : -5], 0.55); });
    // 32 cabins that hang on the outside.
    times(32, (i) => {
      const a = (i + 0.5) / 32 * PI * 2;
      m.put(move((R + 3.4) * cos(a), (R + 3.4) * sin(a), 0), () => m.skin([-4, -3, 0, 3, 4].map((z) => ring(z === 0 ? 2.1 : abs(z) === 3 ? 1.7 : 0.4, 0, 8).map(([x, , y]) => [x, y, z])), { closed: true, across: 2, weight: 0.8 }));
    });
    m.limb([[0, 0, -8, 2], [0, 0, 11, 2]], 10, { weight: 1 });
  });
  // The leaning legs and the stays behind the wheel.
  for (const s of [-1, 1]) {
    m.limb([[s * 1.5, HUB, 11, 1.2], [s * 14, HUB / 2, 25, 2], [s * 27, 0, 39, 1.2]], 8, { weight: 1.1 });
    for (const x of [6, 12]) m.line([s, HUB, 11], [s * x, 0, 70], 0.9);
  }
  m.box(-30, 30, -2, 0, 34, 44, { weight: 0.9 });
  m.box(-32, 32, 0, 3, -5, 5, { weight: 1 });
  m.box(-15, 15, -2, 0, 66, 74, { weight: 0.8 });
  times(12, (i) => m.line([rough(i, 4) * 130 - 9, -2, rough(i, 5) * 50 - 34], [rough(i, 4) * 130 + 9, -2, rough(i, 5) * 50 - 34], 0.5));
  return m;
}

/** Stonehenge. */
export function stonehenge() {
  const m = kit();
  const stone = (x, z, a, w, h, d, seed, y0 = 0) => m.put(move(x, y0, z), () => m.put(turn(a), () => {
    const row = (y, k) => [[-w, -d], [0, -d * 1.12], [w, -d], [w * 1.05, 0], [w, d], [0, d * 1.1], [-w, d], [-w * 1.05, 0]].map(([px, pz], i) => [px * k * (1 + rough(seed + i, y) * 0.16), y + (y > 0 ? rough(seed, i) * 0.14 : 0), pz * k * (1 + rough(seed + i, y + 3) * 0.2)]);
    const rows = [row(0, 1), row(h * 0.35, 1.03), row(h * 0.7, 0.97), row(h, 0.88)];
    m.skin(rows, { closed: true, weight: 0.9 });
    m.face(rows[3]);
    m.face(rows[0]);
  }));
  const R = 15.3;
  const spot = (i) => { const a = (i - 0.5) * PI / 15; return [R * sin(a), R * cos(a), a * 180 / PI]; };
  // What still stands of the outer ring, and the stones on top.
  for (const i of [-1, 0, 1, 2, 3, 6, 7, 10, 11, 16, 21, 22, 23, 27, 28]) { const [x, z, a] = spot(i); stone(x, z, a, 0.82, i === 11 ? 2.4 : 4.1, 0.5, i + 5); }
  const lintel = (x, z, a, w, y, seed) => stone(x, z, a, w, 0.85, 0.62, seed, y);
  for (const i of [-1, 0, 1, 2, 6, 21, 22]) { const [x, z, a] = spot(i + 0.5); lintel(x, z, a, 1.62, 4.1, i + 40); }
  // Five great gates in a horseshoe.
  for (const [a, h, whole] of [[90, 5.2, 1], [135, 5.9, 1], [180, 6.8, 0], [225, 5.9, 1], [270, 5.2, 1]]) {
    m.put(turn(a), () => m.put(move(0, 0, 7.4), () => {
      stone(-1.5, 0, 0, 1.15, h, 0.62, a);
      if (whole) { stone(1.5, 0, 0, 1.15, h, 0.62, a + 7); stone(0, 0, 0, 2.6, 1, 0.68, a + 9, h); } else stone(2.6, -2.4, 24, 1.1, 1, 3, a + 7);
    }));
  }
  // The small bluestones, and a few that fell.
  times(9, (i) => { const a = i * 0.62 + 0.3; stone(11.6 * sin(a), 11.6 * cos(a), a * 57, 0.4, 1.3 + rough(i) * 0.8, 0.3, i + 70); });
  for (const [x, z, a] of [[-13, -9, 30], [3, -15, 80], [-6, 3, 140], [-16, -2, 100]]) stone(x, z, a, 0.9, 0.7, 2.1, x + 90);
  for (const r of [18.5, 20]) m.path(ring(r, 0, 48).map(([x, , z], i) => [x + rough(i, r) * 0.5, 0, z]), 0.6, true);
  m.face(ring(20, -0.05, 32), 0.6);
  return m;
}

/** The Colosseum, Rome: 188 by 156 m, 48 m high. */
export function colosseum() {
  const m = kit();
  const N = 80;
  const oval = (k, i) => { const a = i / N * PI * 2; return [94 * k * cos(a), 78 * k * sin(a)]; };
  const wall = (k, from, to, levels, cut = []) => {
    for (let i = from; i < to; i++) {
      const [[x0, z0], [x1, z1]] = [oval(k, i), oval(k, i + 1)];
      const p = (u, y) => [mix(x0, x1, u), y, mix(z0, z1, u)];
      levels.slice(1).forEach((top, j) => {
        const low = levels[j];
        const gone = min(i - from, to - 1 - i);
        if (cut[j] > gone) return;
        m.face([p(0, low), p(1, low), p(1, top), p(0, top)]);
        m.line(p(0, top), p(1, top), 0.9);
        m.line(p(0, top - 1.4), p(1, top - 1.4), 0.5);
        m.line(p(0, low), p(0, top), 0.8);
        if (i === to - 1 || cut[j] === gone) m.line(p(1, low), p(1, top), 0.9);
        if (j === 3) { if (i % 2) m.path([p(0.35, low + 4), p(0.65, low + 4), p(0.65, low + 7), p(0.35, low + 7)], 0.7, true); return; }
        const h = top - low - 3;
        const arc = [[0.2, 0], [0.2, h - 2.4], [0.29, h - 0.8], [0.5, h], [0.71, h - 0.8], [0.8, h - 2.4], [0.8, 0]].map(([u, y]) => { const q = p(u, low + y); return [q[0] * 1.003, q[1], q[2] * 1.003]; });
        m.face(arc, 0.4);
        m.path(arc, 0.7);
      });
    }
  };
  // The high outer wall stands on one side only, and ends in steps.
  wall(1, 22, 62, [0, 12, 24, 36, 48.5], [0, 0, 1, 2]);
  wall(0.88, 0, N, [0, 11.5, 23]);
  // The seats, broken into rings, down to the arena.
  const bowl = [[0.88, 23], [0.8, 21.5], [0.8, 17], [0.68, 14], [0.68, 10], [0.52, 6], [0.52, 2.5], [0.45, 1]];
  m.skin(bowl.map(([k, y], j) => Array.from({ length: N }, (_, i) => { const [x, z] = oval(k, i); return [x, y + (j && j < 6 ? rough(i, j) * 1.6 : 0), z]; })), { closed: true, across: 4, weight: 0.6 });
  // Behind the outer wall a floor joins both.
  for (let i = 22; i < 62; i++) for (const y of [23.5, 35.5]) if (y < 30 || (i > 24 && i < 59)) { const q = [oval(1, i), oval(1, i + 1), oval(0.88, i + 1), oval(0.88, i)].map(([x, z]) => [x, y, z]); m.face(q); m.line(q[2], q[3], 0.6); }
  // The cellars below the arena floor.
  const hole = Array.from({ length: 40 }, (_, i) => { const [x, z] = oval(0.45, i * 2); return [x, 0.5, z]; });
  m.face(hole, 0.5);
  for (const z of [-27, -20, -13, -6, 0, 6, 13, 20, 27]) { const w = 41 * sqrt(max(0, 1 - (z / 35) ** 2)); m.line([-w, 0.8, z], [w, 0.8, z], 0.9); }
  times(9, (i) => { const x = -32 + i * 8; m.line([x, 0.8, -6], [x, 0.8, 6], 0.6); });
  return m;
}

/** The Leaning Tower of Pisa, 56 m. It leans a little more here than in reality. */
export function pisa() {
  const m = kit();
  const lean = 5.5 * PI / 180;
  const tilt = ([x, y, z]) => [x * cos(lean) + y * sin(lean), y * cos(lean) - x * sin(lean), z];
  m.put(tilt, () => {
    m.revolve([[8.2, -1], [8.2, 0], [7.7, 0.4], [7.7, 10], [8.1, 10.4], [8.1, 11]], 45, { across: 0, weight: 1.1 });
    m.face(ring(8.1, 11, 45));
    const arcade = (r, y, h, n, w = 0.7) => times(n, (i) => {
      const at2 = (k, dy) => { const a = (i + k) / n * PI * 2; return [r * cos(a), y + dy, r * sin(a)]; };
      m.line(at2(0, 0), at2(0, h * 0.68), 1);
      m.path([at2(0, h * 0.68), at2(0.2, h * 0.9), at2(0.5, h), at2(0.8, h * 0.9), at2(1, h * 0.68)], w);
    });
    arcade(7.78, 0.4, 8.6, 15, 0.9);
    // Six open galleries, each with 30 columns.
    times(6, (j) => {
      const y = 11 + j * 5.7;
      m.revolve([[6.5, y], [6.5, y + 4.7]], 30, { across: 0, along: 0, tone: 0.55 });
      arcade(7.8, y, 4.5, 30);
      m.revolve([[6.5, y + 4.7], [8, y + 4.7], [8.1, y + 5.7], [6.5, y + 5.7]], 30, { across: 0, weight: 1 });
    });
    m.face(ring(8, 45.2, 30));
    m.revolve([[5.6, 45.2], [5.6, 53], [6, 53.4], [6, 54.4]], 24, { across: 0, weight: 1.2 });
    m.face(ring(6, 54.4, 24));
    times(8, (i) => m.put(turn(i * 45), () => m.arch(0, 45.6, i % 2 ? 1.6 : 2.4, i % 2 ? 4.4 : 6.2, 5.5, { weight: 1 })));
    m.line([0, 54.4, 0], [0, 60, 0], 1.2);
  });
  m.revolve([[14, -1.2], [14, -0.8], [12, -0.8]], 32, { across: 0, weight: 0.9 });
  m.face(ring(12, -0.8, 32), 0.6);
  return m;
}

/** The Parthenon, Athens: 31 by 70 m. */
export function parthenon() {
  const m = kit();
  times(3, (i) => m.box(-17 + i * 0.75, 17 - i * 0.75, i * 0.55, (i + 1) * 0.55, -36.5 + i * 0.75, 36.5 - i * 0.75, { weight: 1 }));
  const Y = 1.65;
  const column = (x, z, h = 10.4) => {
    m.revolve([[0.98, Y], [0.9, Y + 4], [0.74, Y + h - 0.9]], 10, { cx: x, cz: z, along: 0, weight: 0.6 });
    if (h > 9) { m.revolve([[0.74, Y + h - 0.9], [1.05, Y + h - 0.35]], 10, { cx: x, cz: z, across: 0, weight: 0.8 }); m.box(x - 1.05, x + 1.05, Y + h - 0.35, Y + h, z - 1.05, z + 1.05, { weight: 0.8 }); }
  };
  const [X, Z] = [14.4, 33.7];
  times(8, (i) => { for (const s of [-1, 1]) column(mix(-X, X, i / 7), s * Z); });
  for (let j = 1; j < 16; j++) for (const s of [-1, 1]) column(s * X, mix(-Z, Z, j / 16), s > 0 && j > 6 && j < 9 ? 5 + j % 2 * 2 : 10.4);
  // The beam on top, with its frieze. The middle of one long side was blown away.
  const beam = (x0, x1, z0, z1, along) => {
    m.box(x0, x1, Y + 10.4, Y + 11.75, z0, z1, { weight: 1 });
    m.box(x0, x1, Y + 11.75, Y + 13.1, z0, z1, { weight: 0.9 });
    const n = Math.round((along ? x1 - x0 : z1 - z0) / 2.1);
    times(n, (i) => { for (const o of [0, 0.45]) { const t = (i + 0.3 + o * 0.5) / n; if (along) for (const z of [z0, z1]) m.line([mix(x0, x1, t), Y + 11.75, z], [mix(x0, x1, t), Y + 13.1, z], 0.6); else for (const x of [x0, x1]) m.line([x, Y + 11.75, mix(z0, z1, t)], [x, Y + 13.1, mix(z0, z1, t)], 0.6); } });
  };
  for (const s of [-1, 1]) {
    beam(-15.4, 15.4, s * Z - 1, s * Z + 1, true);
    const [z0, z1] = [s * Z - 1.4, s * Z + 1.4];
    // The gable: whole in front, broken at the back.
    const top = Y + 13.1;
    const peaks = s > 0 ? [[-16, top], [-16, top + 0.5], [0, top + 4.3], [16, top + 0.5], [16, top]] : [[-16, top], [-16, top + 0.5], [-7, top + 2.6], [-6, top]];
    for (const z of [z0, z1]) { const p = peaks.map(([x, y]) => [x, y, z]); m.face(p); m.path(p, 1.3, true); if (s > 0) m.path([[-13, top + 0.4, z], [0, top + 3.5, z], [13, top + 0.4, z]], 0.7, true); }
    for (const [x, y] of peaks) m.line([x, y, z0], [x, y, z1], 1);
    m.skin([z0, z1].map((z) => peaks.map(([x, y]) => [x, y, z])), { along: 0, across: 0 });
  }
  beam(-15.4, -13.4, -Z + 1, Z - 1, false);
  beam(13.4, 15.4, -Z + 1, -4.5, false);
  beam(13.4, 15.4, 6.2, Z - 1, false);
  // What is left of the walls inside.
  for (const s of [-1, 1]) { m.box(-10.5, 10.5, Y, Y + 0.6, s * 24 - 0.5, s * 24 + 0.5); times(6, (i) => column(-9 + i * 3.6, s * 27.5, s > 0 ? 10 : 7.4)); }
  for (const s of [-1, 1]) m.box(s * 10.5 - 0.5, s * 10.5 + 0.5, Y, Y + (s < 0 ? 8 : 3.4), -23, 21, { weight: 0.8 });
  return m;
}

/** The Brandenburg Gate, Berlin: 26 m high and 62 m wide. */
export function brandenburg() {
  const m = kit();
  const D = 5.5;
  m.box(-32, 32, -0.6, 0, -9, 9);
  // Six pairs of columns, joined by walls.
  times(6, (i) => {
    const x = (i - 2.5) * 5.3 + Math.sign(i - 2.5) * (abs(i - 2.5) > 0 ? 0.55 : 0);
    for (const s of [-1, 1]) {
      m.revolve([[1.1, 0], [1.1, 0.5], [0.9, 0.7], [0.78, 12.7], [1.15, 13.2], [1.15, 13.6]], 12, { cx: x, cz: s * D, weight: 0.7, along: 1 });
    }
    m.box(x - 0.55, x + 0.55, 0, 13.6, -D + 0.9, D - 0.9, { weight: 0.8 });
  });
  m.box(-15.8, 15.8, 13.6, 15.2, -6.6, 6.6, { weight: 1.2 });
  m.box(-15.8, 15.8, 15.2, 16.6, -6.6, 6.6, { weight: 1 });
  m.box(-16.4, 16.4, 16.6, 17.3, -7.2, 7.2, { weight: 1.2 });
  for (const s of [-6.62, 6.62]) times(22, (i) => m.line([-15.4 + i * 1.466, 15.2, s], [-15.4 + i * 1.466, 16.6, s], 0.7));
  m.box(-12, 12, 17.3, 20.4, -5.2, 5.2, { weight: 1.2 });
  m.path([[-9, 17.9, 5.25], [9, 17.9, 5.25], [9, 19.8, 5.25], [-9, 19.8, 5.25]], 0.8, true);
  m.box(-3.6, 3.6, 20.4, 21.2, -4, 5.4);
  // The chariot with four horses and the goddess of victory. It looks into the city.
  m.put(move(0, 21.2, 0), () => {
    for (const x of [-2.7, -0.9, 0.9, 2.7]) {
      m.limb([[x, 1.9, 0.2, 0.42], [x, 2.05, 1.5, 0.5], [x, 2, 2.6, 0.5], [x, 2.6, 3.3, 0.36], [x, 3.4, 3.7, 0.25]], 7, { weight: 0.7 });
      m.limb([[x, 3.55, 3.55, 0.22], [x, 3.2, 4.1, 0.2], [x, 2.95, 4.35, 0.12]], 6, { weight: 0.7 });
      for (const [dx, z] of [[-0.25, 0.4], [0.25, 0.6]]) m.path([[x + dx, 1.7, z], [x + dx, 0.9, z - 0.2], [x + dx, 0, z + 0.1]], 1.2);
      m.path([[x - 0.25, 1.7, 2.7], [x - 0.25, 1.4, 3.6], [x - 0.25, 0.7, 3.5]], 1.2);
      m.path([[x + 0.25, 1.7, 2.6], [x + 0.25, 0.9, 2.8], [x + 0.25, 0, 2.7]], 1.2);
      m.path([[x, 2, 0], [x, 1.3, -0.4]], 1.2);
    }
    for (const x of [-1.3, 1.3]) { const wheel = ring(0.95, 0, 14).map(([a, , b]) => [x, a + 0.95, b - 1.5]); m.path(wheel, 1.2, true); times(7, (i) => m.line(wheel[i], wheel[i + 7], 0.6)); }
    m.loft([[0.8, 1.1, 1, 0, -1.6], [2.2, 1.2, 1.1, 0, -1.6]], 12, { weight: 0.9 });
    m.loft([[1, 0.6, 0.55, 0, -1.6], [2.8, 0.42, 0.36, 0, -1.6], [4, 0.52, 0.36, 0, -1.6], [4.3, 0.16, 0.16, 0, -1.6], [4.5, 0.24, 0.26, 0, -1.6], [4.95, 0.22, 0.25, 0, -1.6], [5.1, 0.03, 0.03, 0, -1.6]], 10, { weight: 0.7 });
    for (const s of [-1, 1]) { const wing = [[0, 3.8, -1.9], [s * 1.6, 5, -2.4], [s * 1.9, 3.8, -2.5], [s * 1.2, 2.2, -2.3]]; m.face(wing); m.path(wing, 1.1, true); }
    m.path([[0.5, 3.8, -1.5], [1.1, 3.4, -0.9], [1.2, 3.5, -0.8]], 1.3);
    m.line([1.2, 1.2, -0.8], [1.2, 6.2, -0.8], 1.4);
    m.path(ring(0.42, 0, 12).map(([a, , b]) => [1.2 + a, 6.6 + b, -0.8]), 1.3, true);
  });
  // The low houses on both sides.
  for (const s of [-1, 1]) m.put(move(s * 23.5, 0, 2), () => {
    m.box(-6.2, 6.2, 0, 0.8, -8, 8);
    m.box(-4.4, 4.4, 0.8, 7.4, -6, 6);
    for (const z of [-6.8, 6.8]) for (const x of [-4.9, -1.65, 1.65, 4.9]) m.revolve([[0.5, 0.8], [0.42, 7.4]], 8, { cx: x, cz: z, weight: 0.6 });
    for (const x of [-4.9, 4.9]) for (const z of [-3.4, 0, 3.4]) m.revolve([[0.5, 0.8], [0.42, 7.4]], 8, { cx: x, cz: z, weight: 0.6 });
    m.box(-5.7, 5.7, 7.4, 9.4, -7.6, 7.6, { weight: 1 });
    m.put(turn(90), () => m.gable(-7.8, 7.8, 9.4, 11.8, -6, 6));
  });
  return m;
}

/** Neuschwanstein Castle in the Alps. */
export function neuschwanstein() {
  const m = kit();
  const round = (x, z, r, y0, y1, roof, { n = 12, crown = true } = {}) => {
    m.revolve([[r, y0], [r, y1], ...(crown ? [[r * 1.25, y1 + 1.2], [r * 1.25, y1 + 3.4]] : [])], n, { cx: x, cz: z, across: 3, weight: 0.9 });
    const y = crown ? y1 + 3.4 : y1;
    m.cone(r * (crown ? 1.2 : 1.12), y, roof, n, { cx: x, cz: z, across: 2, weight: 0.9 });
    m.line([x, y + roof, z], [x, y + roof + 1.6, z], 1.2);
  };
  const wing = (x0, x1, z0, z1, y0, y1, roof, floors) => {
    m.box(x0, x1, y0, y1, z0, z1, { weight: 1.2 });
    m.gable(x0, x1, y1, y1 + roof, z0 - 0.6, z1 + 0.6, { weight: 1.2 });
    const n = Math.round((x1 - x0) / 4.4);
    times(floors, (f) => { const y = mix(y0 + 5, y1 - 1, f / floors); times(n, (i) => { const x = mix(x0, x1, (i + 0.5) / n); m.put(move(0, 0, 0), () => m.arch(x, y, 1.7, 3.6, z1, { n: 3, weight: 0.7 })); m.put(turn(180), () => m.arch(-x, y, 1.7, 3.6, -z0, { n: 3, weight: 0.7 })); }); });
  };
  // The palace: a long, high house with a stepped view to the west.
  wing(-46, -4, -9, 9, 0, 40, 13, 5);
  m.put(turn(-90), () => times(4, (f) => for3((x) => m.arch(x * 4.6, 8 + f * 8, 2, 4.4, 46, { n: 3 }))));
  for (const z of [-9, 9]) round(-46, z, 2.4, 6, 44, 11);
  round(-4, 10, 3, 0, 46, 14);
  // The high tower on the north side, with a smaller one on top.
  m.revolve([[4.6, 0], [4.6, 52], [6, 54], [6, 57], [3.4, 57], [3.4, 66], [4.3, 67], [4.3, 69]], 16, { cx: -13, cz: -13, across: 2, weight: 1 });
  m.cone(4.1, 69, 16, 16, { cx: -13, cz: -13, across: 2 });
  round(-8.4, -12, 1.4, 52, 62, 8, { n: 8, crown: false });
  // The knights' house, the bower, the square tower and the red gatehouse.
  wing(-4, 30, -11, -3, 0, 24, 8, 3);
  wing(0, 24, 5, 12, 0, 20, 7, 2);
  m.stack([[0, 4.4], [36, 4.4], [37.5, 5.4], [41, 5.4]], { cx: 25, cz: -10, weight: 1.1 });
  m.stack([[41, 3.2], [47, 3.2], [55, 0.1]], { cx: 25, cz: -10 });
  wing(36, 50, -9, 9, 0, 19, 7, 2);
  for (const z of [-9, 9]) round(49, z, 3.4, 0, 22, 9);
  m.put(turn(90), () => m.arch(0, 0, 4.4, 7.5, 50.1, { weight: 1.2 }));
  m.box(28, 38, 0, 9, 7, 10);
  // The rock it stands on.
  const around = Array.from({ length: 36 }, (_, i) => i / 36 * PI * 2);
  m.skin([[1, 0], [1.05, -7], [1.18, -17], [1.36, -29]].map(([k, y], j) => around.map((a, i) => {
    const w = 1 + (j ? rough(i, j) * 0.17 : 0);
    return [(2 + 56 * k * cos(a)) * w, y + (j ? rough(i, j + 9) * 4 : 0), 18 * k * k * sin(a) * w];
  })), { closed: true, weight: 0.6, tone: 0.7 });
  m.face(around.map((a) => [2 + 56 * cos(a), 0, 18 * sin(a)]), 0.6);
  return m;
}

/** Arc de Triomphe, Paris: 50 m high, 45 m wide. */
export function arc() {
  const m = kit();
  const [X, Z] = [22.4, 11];
  m.portal(-X, X, 0, 34, -Z, Z, { w: 14.6, h: 29.2, weight: 1.5, n: 12 });
  m.box(-X - 0.9, X + 0.9, 34, 37.4, -Z - 0.9, Z + 0.9, { weight: 1.2 });
  m.box(-X - 1.6, X + 1.6, 37.4, 38.6, -Z - 1.6, Z + 1.6, { weight: 1.2 });
  m.box(-X, X, 38.6, 46.6, -Z, Z, { weight: 1.3 });
  m.box(-X - 0.8, X + 0.8, 46.6, 49.5, -Z - 0.8, Z + 0.8, { weight: 1.3 });
  for (const a of [0, 180]) m.put(turn(a), () => {
    for (const s of [-1, 1]) {
      // The big groups of statues, on their feet, and the reliefs above.
      m.box(s * 15 - 5.4, s * 15 + 5.4, 0, 5.4, Z, Z + 1.6, { weight: 1 });
      const [x0, x1] = [s * 15 - 4, s * 15 + 4];
      m.path([[x0, 5.4, Z + 0.1], [x0, 16, Z + 0.1], [s * 15, 18, Z + 0.1], [x1, 16, Z + 0.1], [x1, 5.4, Z + 0.1]], 0.7);
      times(5, (i) => m.limb([[x0 + 1 + i * 1.5, 5.4, Z + 0.9, 0.75], [x0 + 1.2 + i * 1.4, 9 + (i % 2) * 2, Z + 1.1, 0.7], [x0 + 1.4 + i * 1.3, 11.4 + (i % 3) * 1.8, Z + 1, 0.35]], 6, { weight: 0.6 }));
      m.limb([[s * 15 - 2.6, 13, Z + 0.8, 0.5], [s * 15, 15.4, Z + 1.2, 0.7], [s * 15 + 2.6, 16.8, Z + 0.8, 0.2]], 6, { weight: 0.7 });
      m.path([[s * 15 - 4.6, 21.4, Z + 0.1], [s * 15 + 4.6, 21.4, Z + 0.1], [s * 15 + 4.6, 26, Z + 0.1], [s * 15 - 4.6, 26, Z + 0.1]], 1, true);
      times(8, (i) => m.line([s * 15 - 4 + i * 1.1, 21.8, Z + 0.1], [s * 15 - 3.6 + i * 1.1, 25.4, Z + 0.1], 0.5));
    }
    m.line([-X, 28.6, Z], [-9, 28.6, Z], 0.8);
    m.line([X, 28.6, Z], [9, 28.6, Z], 0.8);
    times(15, (i) => { const x = -20.3 + i * 2.9; m.path(ring(1.15, 0, 10).map(([p, , q]) => [x + p, 42.6 + q, Z + 0.1]), 0.6, true); });
    times(29, (i) => m.line([-21 + i * 1.5, 34.4, Z + 1], [-21 + i * 1.5 + 0.5, 37, Z + 1], 0.5));
  });
  for (const a of [90, 270]) m.put(turn(a), () => { m.arch(0, 0, 8.4, 18.7, X, { weight: 1.4, n: 10 }); m.line([-Z, 28.6, X], [Z, 28.6, X], 0.8); times(7, (i) => m.path(ring(1.15, 0, 10).map(([p, , q]) => [-8.7 + i * 2.9 + p, 42.6 + q, X + 0.1]), 0.6, true)); });
  m.revolve([[38, -0.6], [38, 0]], 48, { across: 0, weight: 0.8 });
  m.face(ring(38, -0.05, 48), 0.6);
  return m;
}

/** The Louvre Pyramid, Paris: 22 m high, 35 m wide, with a wing of the palace behind it. */
export function louvre() {
  const m = kit();
  const pyramid = (half, high, n, weight = 0.7) => m.sides(() => {
    const on = (u, v) => [mix(-half, half, u) * (1 - v), high * v, half * (1 - v)];
    m.face([on(0, 0), on(1, 0), [0, high, 0]], 0.8);
    m.path([on(0, 0), on(1, 0), [0, high, 0]], 1.8, true);
    // Diamonds of glass: lines that run along both slanted edges.
    for (let i = 1; i < n; i++) {
      const t = i / n;
      m.line([mix(-half, half, t), 0, half], [half * t, high * (1 - t), half * t], weight);
      m.line([mix(-half, half, t), 0, half], [-half * (1 - t), high * t, half * (1 - t)], weight);
    }
  });
  pyramid(17.5, 21.6, 18);
  m.arch(0, 0, 5, 3.4, 17.5, { flat: true, weight: 1.5 });
  for (const [x, z] of [[31, 0], [-31, 0], [0, -31]]) m.put(move(x, 0, z), () => pyramid(4, 5, 5));
  // Basins.
  for (const s of [-1, 1]) for (const z of [-1, 1]) m.path([[s * 20, 0, z * 3], [s * 20, 0, z * 21], [s * 38, 0, z * 21]], 0.9, true);
  m.face([[-46, -0.1, -40], [46, -0.1, -40], [46, -0.1, 30], [-46, -0.1, 30]], 0.6);
  m.path([[-46, 0, -40], [46, 0, -40], [46, 0, 30], [-46, 0, 30]], 0.8, true);
  // The palace: arcades below, windows above, and pavilions with steep roofs.
  m.put(move(0, 0, -52), () => {
    m.box(-58, 58, 0, 18, -6, 6, { weight: 1.1 });
    m.stack([[18, 58, 6], [24, 57, 3]], { weight: 1 });
    m.line([-58, 9.5, 6], [58, 9.5, 6], 0.8);
    times(20, (i) => { const x = -55 + i * 5.79; if (abs(x) < 9 || abs(x) > 47) return; m.arch(x, 0.5, 3.2, 7.4, 6, { n: 4, weight: 0.7 }); m.arch(x, 10.8, 2.2, 5.6, 6, { n: 3, weight: 0.7 }); });
    for (const x of [-52, 0, 52]) m.put(move(x, 0, 0), () => {
      m.box(-8, 8, 0, 24, -8, 8.6, { weight: 1.2 });
      m.stack([[24, 8.2, 8.4], [30, 7, 7], [35, 3.6, 3.6]], { weight: 1.1 });
      for (const y of [9.5, 18]) m.line([-8, y, 8.6], [8, y, 8.6], 0.8);
      for (const p of [-4.6, 0, 4.6]) { m.arch(p, 0.5, 2.8, 7.4, 8.6, { n: 4 }); m.arch(p, 10.8, 2.2, 5.8, 8.6, { n: 3 }); m.arch(p, 19, 1.8, 3.8, 8.6, { n: 3 }); }
    });
  });
  return m;
}

/** Mont-Saint-Michel. */
export function montsaintmichel() {
  const m = kit();
  const N = 40;
  // The rock, lower to the front, where the village is.
  const R = [[86, 0], [84, 7], [70, 14], [57, 27], [44, 43], [33, 57], [28, 64]];
  const spot = (r, y, a, j, i) => [r * 1.12 * cos(a) * (1 + (j > 1 && j < 6 ? rough(i, j) * 0.13 : 0)), y + (j > 1 && j < 6 ? rough(i, j + 20) * 5 : 0), r * sin(a) * (1 + (j > 1 && j < 6 ? rough(i, j) * 0.13 : 0))];
  m.skin(R.map(([r, y], j) => Array.from({ length: N }, (_, i) => spot(r, y, i / N * PI * 2, j, i))), { closed: true, weight: 0.55, tone: 0.7 });
  m.face(Array.from({ length: N }, (_, i) => spot(28, 64, i / N * PI * 2, 6, i)));
  // The town wall with its round towers.
  m.skin([0, 10, 11].map((y, j) => ring(1, y, N).map(([x, , z]) => [x * (97 + j), y, z * (87 + j)])), { closed: true, across: 2, weight: 0.9 });
  for (const a of [0.35, 0.8, 1.25, 1.9, 2.5, 3]) m.revolve([[5.5, 0], [5.2, 13], [6, 13.6], [6, 15]], 10, { cx: 98 * cos(a), cz: 88 * sin(a), weight: 0.8 });
  // Houses against the slope.
  times(46, (i) => {
    const a = 0.15 + (i % 23) / 23 * 2.85;
    const level = i < 23 ? 0 : 1;
    const [r, y] = level ? [64, 18] : [79, 8];
    m.put(move(r * 1.1 * cos(a), y + rough(i) * 4, r * sin(a)), () => m.put(turn(90 - a * 180 / PI + rough(i, 2) * 30), () => {
      const [w, h, d] = [3.6 + rough(i, 3) * 1.6, 8 + rough(i, 4) * 3, 4];
      m.box(-w, w, -5, h, -d, d, { weight: 0.7 });
      m.gable(-w, w, h, h + 4.6, -d, d, { weight: 0.9 });
      for (const x of [-0.45, 0.45]) m.arch(x * w, h - 5, 1, 2, d, { flat: true, weight: 0.5 });
    }));
  });
  // The abbey: high walls on arches, then the church.
  m.put(move(0, 0, -2), () => {
    m.box(-36, 32, 46, 78, -20, 18, { weight: 1.1 });
    for (const a of [0, 180]) m.put(turn(a), () => times(9, (i) => { m.arch((a ? 2 : -2) + -30 + i * 7.6, 56, 3.4, 15, a ? 20 : 18, { pointed: true, n: 4, weight: 0.7 }); m.line([(a ? 2 : -2) - 33.8 + i * 7.6, 48, a ? 20 : 18], [(a ? 2 : -2) - 33.8 + i * 7.6, 78, a ? 20 : 18], 1); }));
    m.box(-34, -8, 78, 92, -20, -8); m.gable(-34, -8, 92, 99, -20.5, -7.5);
    m.box(-30, 36, 78, 97, -7, 7, { weight: 1.1 });
    m.gable(-30, 36, 97, 105, -7.5, 7.5, { weight: 1.2 });
    for (const a of [0, 180]) m.put(turn(a), () => times(8, (i) => m.arch((a ? -3 : 3) - 28 + i * 8, 84, 2.4, 9, 7, { n: 4, weight: 0.7 })));
    m.put(turn(90), () => { m.box(-16, 16, 78, 95, -5, 5); m.gable(-16, 16, 95, 102, -5.4, 5.4); });
    times(7, (i) => { const a = -PI / 2 + i / 6 * PI; m.stack([[78, 1], [94, 0.8], [101, 0.05]], { cx: 38 + 9 * cos(a), cz: 11 * sin(a), weight: 0.7 }); });
    m.stack([[97, 6], [118, 6], [119, 6.8], [122, 6.8]], { weight: 1.2 });
    m.sides(() => { for (const x of [-2.6, 2.6]) m.arch(x, 105, 2.4, 10, 6, { pointed: true, n: 4 }); m.path([[-4, 122, 6], [0, 129, 6], [4, 122, 6]], 1); });
    m.stack([[122, 5.4], [132, 2.8], [155, 0.3]], { weight: 1.3 });
    m.line([0, 155, 0], [0, 161, 0], 2);
  });
  // The bay.
  times(26, (i) => { const [a, r] = [i * 2.4, 106 + (i * 13 % 34)]; m.line([r * cos(a) - 9, 0, r * sin(a)], [r * cos(a) + 9, 0, r * sin(a)], 0.5); });
  m.path(ring(104, 0, 64), 0.7, true);
  return m;
}

/** The Atomium, Brussels, 102 m: an iron crystal on one corner. */
export function atomium() {
  const m = kit();
  const [EDGE, BALL] = [48, 9];
  const [third, r] = [EDGE * sqrt(3) / 3, EDGE * sqrt(2 / 3)];
  const base = 9.5;
  const low = ring(r, base + third, 3, 0, 0, 0.25);
  const high = ring(r, base + third * 2, 3, 0, 0, 0.75);
  const [bottom, top, centre] = [[0, base, 0], [0, base + third * 3, 0], [0, base + third * 1.5, 0]];
  const balls = [bottom, top, centre, ...low, ...high];
  for (const [x, y, z] of balls) m.ball(BALL, y, 16, { cx: x, cz: z, weight: 0.7 });
  const tube = (a, b, w = 1.65) => m.limb([0.17, 0.5, 0.83].map((t) => [...a.map((v, i) => mix(v, b[i], t)), w]), 8, { weight: 0.8 });
  times(3, (i) => {
    tube(bottom, low[i]);
    tube(top, high[i]);
    for (const p of high) if (hypot(p[0] - low[i][0], p[2] - low[i][2]) < EDGE) tube(low[i], p);
  });
  for (const p of [...low, ...high, bottom, top]) tube(centre, p, 1.4);
  // The three legs with stairs, and the round building at the foot.
  for (const [x, y, z] of low) for (const s of [-1, 1]) {
    const a = Math.atan2(z, x) + s * 0.16;
    m.limb([[x * 0.99, y - 7, z * 0.99, 0.9], [48 * cos(a), 0, 48 * sin(a), 0.9]], 6, { weight: 0.8 });
  }
  m.revolve([[14, 0], [14, 3], [12.5, 3.4]], 24, { across: 2, weight: 1 });
  m.face(ring(12.5, 3.4, 24));
  m.path(ring(52, 0, 48), 0.7, true);
  m.line(top.map((v, i) => v + (i === 1 ? 9 : 0)), top.map((v, i) => v + (i === 1 ? 15 : 0)), 1.4);
  return m;
}

/** Sagrada Familia, Barcelona, as it should be when it is finished: 172 m. */
export function sagrada() {
  const m = kit();
  /** A tower like a drip castle, with rows of slits and a knob on top. */
  const spire = (x, z, r, y0, high, { cross = false, star = false, n = 12 } = {}) => m.put(move(x, 0, z), () => {
    const wide = (t) => r * (1 - t ** 2.3 * 0.86);
    const levels = steps(0, 1, 11);
    m.revolve(levels.map((t) => [wide(t), mix(y0, high, t)]), n, { along: 2, across: 1, weight: 0.65 });
    for (let j = 3; j < 26; j++) { const t = 0.2 + j * 0.029; const [a, b] = [wide(t), wide(t + 0.017)]; times(n, (i) => { const p = (i + (j % 2) / 2 + 0.25) / n * PI * 2; m.line([a * cos(p) * 1.01, mix(y0, high, t), a * sin(p) * 1.01], [b * cos(p + 0.12) * 1.01, mix(y0, high, t + 0.017), b * sin(p + 0.12) * 1.01], 0.7); }); }
    if (!cross && !star) { m.revolve([[r * 0.14, high], [r * 0.3, high + 2.6], [r * 0.12, high + 5]], 6, { weight: 0.9 }); m.ball(r * 0.27, high + 6.8, 8, { weight: 0.9 }); }
    if (star) times(6, (i) => { const a = i * PI / 3; m.line([0, high + 3, 0], [4 * sin(a), high + 3 + 4 * cos(a), 0], 1.8); });
    if (cross) { m.box(-1, 1, high, high + 15, -1, 1, { weight: 1.4 }); m.box(-5, 5, high + 8, high + 10.4, -1, 1, { weight: 1.4 }); m.box(-1, 1, high + 8, high + 10.4, -5, 5, { weight: 1.4 }); }
  });
  // Four bell towers above each of the two finished sides.
  for (const s of [-1, 1]) {
    for (const [x, h] of [[-19.5, 88], [-7, 101], [7, 101], [19.5, 88]]) spire(x, s * 32, 4.9, 0, h);
    m.put(turn(s > 0 ? 0 : 180), () => {
      // Three deep doors, each under a steep gable.
      for (const [x, w, h, top] of [[0, 11, 26, 52], [-13.6, 7.6, 18, 35], [13.6, 7.6, 18, 35]]) {
        const p = [[x - w / 2 - 1, 0, 38], [x - w / 2 - 1, h * 0.8, 38], [x, top, 35], [x + w / 2 + 1, h * 0.8, 38], [x + w / 2 + 1, 0, 38]];
        m.face(p);
        m.path(p, 1.2, true);
        for (const k of [1, 0.78, 0.56]) m.arch(x, 0, w * k, h * k, 38.1, { pointed: true, weight: 0.8, n: 5 });
        times(6, (i) => { for (const q of [-1, 1]) m.line([x + q * (w / 2 + 1) * (1 - i / 6.5), mix(h * 0.8, top, i / 6.5), 38 - i / 2], [x + q * (w / 2 + 1.8) * (1 - i / 6.5), mix(h * 0.8, top, i / 6.5) + 3, 38 - i / 2], 0.8); });
      }
      m.box(-21, 21, 0, 17, 26, 34, { weight: 0.8 });
    });
  }
  // The middle: Jesus with the cross, four evangelists around him, and Mary with the star.
  spire(0, 0, 9, 40, 157, { cross: true, n: 14 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) spire(sx * 14, sz * 11, 5.2, 40, 130);
  spire(29, 0, 7, 30, 132, { star: true });
  // Nave with pointed gables and round windows.
  m.box(-62, 36, 0, 45, -13, 13, { weight: 1 });
  m.gable(-62, 36, 45, 58, -13, 13);
  m.box(-62, -20, 0, 30, -22, 22);
  for (const a of [0, 180]) m.put(turn(a), () => times(5, (i) => {
    const x = (a ? -1 : 1) * (-58 + i * 9);
    for (const [y, h, z] of [[4, 22, 22], [32, 12, 13]]) { m.arch(x, y, 5, h, z, { pointed: true, n: 4 }); m.path(ring(1.4, 0, 10).map(([p, , q]) => [x + p, y + h * 0.66 + q, z + 0.2]), 0.7, true); }
    m.path([[x - 4, 30, 22], [x, 38, 22], [x + 4, 30, 22]], 1);
  }));
  m.revolve([[13, 0], [13, 38], [3, 52]], 12, { cx: 36, weight: 0.9 });
  times(7, (i) => { const a = -PI / 2 + i / 6 * PI; m.cone(1.8, 34, 20, 6, { cx: 36 + 14 * cos(a), cz: 14 * sin(a), weight: 0.8 }); });
  return m;
}

/** Hagia Sophia, Istanbul. */
export function hagia() {
  const m = kit();
  m.box(-37, 37, 0, 21, -36, 36, { weight: 1.2 });
  m.box(-18, 18, 21, 40, -19, 19, { weight: 1.2 });
  // The dome on its ring of 40 windows.
  m.revolve([[17.5, 40], [17.5, 45]], 40, { across: 1, weight: 0.9 });
  m.dome(16.8, 45, 11, 40, { across: 2, weight: 0.8 });
  m.line([0, 56, 0], [0, 61, 0], 2);
  // A half dome in front and behind, each with two smaller ones.
  for (const s of [-1, 1]) {
    const half = (cx, cz, r, y, h, from = -PI / 2, to = PI / 2) => m.skin(steps(0, 1, 6).map((t) => steps(from, to, 14).map((a) => [s * (cx + r * cos(t * PI / 2) * cos(a)), y + h * sin(t * PI / 2), cz + r * cos(t * PI / 2) * sin(a)])), { across: 2, weight: 0.8 });
    const wall = (cx, cz, r, y0, y1) => m.skin([y0, y1].map((y) => steps(-PI / 2, PI / 2, 14).map((a) => [s * (cx + r * cos(a)), y, cz + r * sin(a)])), { weight: 0.8 });
    wall(18, 0, 16.5, 21, 29);
    half(18, 0, 16, 29, 11);
    for (const z of [-15, 15]) { wall(25, z, 8, 18, 23); half(25, z, 8, 23, 6.5); }
  }
  m.put(turn(90), () => { m.revolve([[6, 0], [6, 20]], 8, { cz: 38 }); m.dome(6, 20, 5, 12, { cz: 38 }); });
  // The sides: a great arch full of windows between heavy buttresses.
  for (const a of [0, 180]) m.put(turn(a), () => {
    m.arch(0, 21, 28, 17, 19, { weight: 1.3, n: 10, tone: 0.75 });
    times(7, (i) => m.arch(-9 + i * 3, 23, 1.8, 4, 19.1, { n: 3, weight: 0.7 }));
    times(5, (i) => m.arch(-6 + i * 3, 29, 1.8, 4, 19.1, { n: 3, weight: 0.7 }));
    for (const x of [-19, 19]) { m.box(x - 4, x + 4, 0, 34, 18, 37, { weight: 1.1 }); m.stack([[34, 4, 9], [37, 0.6, 7]], { cx: x, cz: 27.5 }); m.arch(x, 24, 2.4, 6, 37, { n: 3 }); }
    times(9, (i) => { const x = -13 + i * 3.25; m.arch(x, 10, 1.8, 6, 36, { n: 3, weight: 0.7 }); });
    // Small domes in the corners.
    for (const x of [-30, 30]) m.dome(5, 21, 4, 12, { cx: x, cz: 28, weight: 0.8 });
  });
  // Four minarets, each a pencil with a ring around it.
  for (const [x, z, r] of [[-43, 41, 2.9], [-43, -41, 2.9], [43, 41, 2.5], [43, -41, 2.5]]) {
    m.box(x - 3.6, x + 3.6, 0, 16, z - 3.6, z + 3.6, { weight: 1 });
    m.revolve([[r, 16], [r * 0.92, 44], [r * 1.5, 46], [r * 1.5, 48], [r * 0.8, 48], [r * 0.76, 60]], 12, { cx: x, cz: z, across: 2, weight: 0.9 });
    m.cone(r * 0.9, 60, 12, 12, { cx: x, cz: z, across: 2 });
    m.line([x, 72, z], [x, 75, z], 1.4);
  }
  return m;
}

/** Hallgrimskirkja, Reykjavik, 74.5 m. */
export function hallgrim() {
  const m = kit();
  // The front rises like columns of basalt.
  const column = (x, w, h, z) => {
    m.box(x - w, x + w, 0, h, z - 5, z, { weight: 0.9 });
    m.stack([[h, w, 2.5], [h + w * 1.6, 0.05, 1.5]], { cx: x, cz: z - 2.5, weight: 0.7 });
  };
  for (const s of [-1, 1]) times(15, (i) => {
    const x = 6.1 + i * 1.52;
    column(s * x, 0.7, 6 + 47 * exp(-i * 0.215), 24 - i * 0.62);
  });
  // The tower.
  m.box(-5.4, 5.4, 0, 56, 14, 24.6, { weight: 1.3 });
  for (const x of [-4.4, -2.9, 2.9, 4.4]) m.box(x - 0.6, x + 0.6, 0, 58 - abs(x), 24.6, 25.4, { weight: 0.8 });
  m.arch(0, 8, 3.4, 36, 24.65, { pointed: true, weight: 1.1 });
  m.arch(0, 0, 3.4, 7, 24.7, { pointed: true, weight: 1.4 });
  for (const x of [-0.6, 0.6]) m.line([x, 8, 24.8], [x, 42, 24.8], 0.6);
  times(9, (i) => m.line([-1.7, 11 + i * 3.4, 24.8], [1.7, 11 + i * 3.4, 24.8], 0.5));
  m.put(move(0, 0, 19.3), () => {
    m.sides(() => { times(3, (i) => m.arch(-2.6 + i * 2.6, 47.5, 1.5, 7, 5.35, { pointed: true, n: 3 })); m.path([[-5.4, 56, 5.3], [0, 64, 4.2], [5.4, 56, 5.3]], 1.2); m.face([[-5.4, 56, 5.3], [0, 64, 4.2], [5.4, 56, 5.3]]); m.path(ring(1.5, 0, 16).map(([p, , q]) => [p, 58.4 + q, 5.35]), 1, true); });
    m.stack([[56, 5], [66, 2.2], [72, 0.2]], { weight: 1.2 });
    m.line([0, 72, 0], [0, 77, 0], 2);
    m.line([-1.3, 75.2, 0], [1.3, 75.2, 0], 2);
  });
  // The nave, and the round choir at the end.
  m.put(turn(90), () => {
    m.box(-14, 30, 0, 18, -8.4, 8.4, { weight: 1 });
    m.gable(-14, 30, 18, 29, -8.4, 8.4, { weight: 1.2 });
    for (const a of [0, 180]) m.put(turn(a), () => times(8, (i) => { const x = (a ? -1 : 1) * (-11 + i * 5.2); m.arch(x, 3, 1.7, 13, 8.4, { pointed: true, n: 4 }); m.path([[x + 2.6, 0, 8.4], [x + 2.6, 18, 8.4], [x + 2.6, 21, 7.4]], 1.3); }));
    m.revolve([[9.4, 0], [9.4, 20], [9.8, 20.5]], 20, { cx: 34, across: 1, weight: 0.8 });
    m.dome(9.4, 20.5, 9, 20, { cx: 34, across: 2 });
  });
  return m;
}
