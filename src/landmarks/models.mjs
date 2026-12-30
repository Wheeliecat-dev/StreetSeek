import * as europe from './europe.mjs';
import { kit, mix, move, ring, table, turn } from './kit.mjs';
import * as world from './world.mjs';

/* The landmarks of the landmark quiz. Every model is written by hand from its real sizes, in metres. */

/* ---------- Eiffel Tower, 330 m ---------- */
function eiffel() {
  const m = kit();
  // The famous curve: half the width of the tower at a height.
  const outer = (y) => 62.5 * Math.exp(-y / 100);
  const leg = (y) => Math.min(outer(y), 10.3 + 14.7 * Math.exp(-y / 45));
  const steps = (from, to, n) => Array.from({ length: n + 1 }, (_, i) => mix(from, to, i / n));
  const cross = (a, b, c, d) => { m.line(a, d, 0.7); m.line(b, c, 0.7); };

  // Four legs that lean in and meet at about 180 m.
  m.sides(() => {
    for (const levels of [steps(0, 57, 5), steps(62, 115, 5), steps(119, 181, 7)]) {
      const corners = levels.map((y) => {
        const [o, i] = [outer(y), outer(y) - leg(y)];
        return [[o, y, o], [i, y, o], [i, y, i], [o, y, i]];
      });
      corners.forEach((now, j) => {
        m.path(now, 0.9, true);
        if (!j) return;
        const below = corners[j - 1];
        for (let i = 0; i < 4; i++) {
          const k = (i + 1) % 4;
          m.line(below[i], now[i], 1.5);
          cross(below[i], below[k], now[i], now[k]);
        }
      });
    }
    m.box(outer(0) - leg(0) - 1.5, outer(0) + 1.5, -4, 0, outer(0) - leg(0) - 1.5, outer(0) + 1.5);
  });

  // One column from there on.
  const column = [181];
  while (column.at(-1) < 268) column.push(Math.min(274, column.at(-1) + outer(column.at(-1)) * 1.15));
  m.sides(() => {
    column.forEach((y, j) => {
      const o = outer(y);
      m.line([-o, y, o], [o, y, o], 0.8);
      if (!j) return;
      const [b, p] = [column[j - 1], outer(column[j - 1])];
      m.line([o, y, o], [p, b, p], 1.4);
      cross([-p, b, p], [p, b, p], [-o, y, o], [o, y, o]);
    });
  });

  // Arches between the feet, with the wall above them.
  m.sides(() => {
    const arc = (rx, ry) => Array.from({ length: 29 }, (_, i) => {
      const a = i / 28 * Math.PI;
      const y = 5 + ry * Math.sin(a);
      return [rx * Math.cos(a), y, outer(y)];
    });
    const [low, high] = [arc(34.5, 39), arc(37, 43)];
    m.path(low, 1.3);
    m.path(high, 1.3);
    low.forEach((p, i) => {
      m.line(p, high[i], 0.7);
      if (Math.abs(high[i][0]) < 25) m.line(high[i], [high[i][0], 57, outer(57)], 0.6);
    });
  });

  // Platforms. The first has a hole in the middle.
  m.sides(() => {
    m.box(-38, 38, 57, 61.5, 18, 38, { weight: 1.1 });
    for (let x = -36; x <= 36; x += 4) m.line([x, 57, 38], [x, 61.5, 38], 0.6);
    for (let x = -20; x <= 20; x += 4) m.line([x, 115, 21.5], [x, 119, 21.5], 0.6);
  });
  m.box(-21.5, 21.5, 115, 119, -21.5, 21.5, { weight: 1.1 });
  m.box(-7.5, 7.5, 274, 278.5, -7.5, 7.5, { weight: 1.1 });
  m.box(-5, 5, 278.5, 285, -5, 5);
  m.revolve([[4.2, 285], [4, 289], [2.6, 293], [1.2, 296], [1, 306]], 8);
  m.line([0, 306, 0], [0, 330, 0], 1.6);
  return m;
}

/* ---------- Taj Mahal, 73 m ---------- */
function taj() {
  const m = kit();
  /** A pointed arch on a wall that faces +z. */
  const niche = (cx, y0, w, h, z) => {
    const spring = h - w * 0.62;
    const half = Array.from({ length: 9 }, (_, i) => {
      const t = i / 8 * Math.PI / 2;
      return [w / 2 * Math.cos(t), spring + (h - spring) * (0.8 * Math.sin(t) + 0.2 * i / 8)];
    });
    const outline = [[-w / 2, 0], ...half.map(([x, y]) => [-x, y]), ...half.slice(0, -1).reverse(), [w / 2, 0]]
      .map(([x, y]) => [cx + x, y0 + y, z + 0.15]);
    m.face(outline, 0.42);
    m.path(outline, 1.2, true);
    const [a, b] = [w / 2 + w * 0.12, h + w * 0.14];
    m.path([[cx - a, y0, z + 0.1], [cx - a, y0 + b, z + 0.1], [cx + a, y0 + b, z + 0.1], [cx + a, y0, z + 0.1]], 0.7);
  };
  const onion = (r, y, h) => [[0.93, 0], [1.05, 0.12], [1.1, 0.26], [1.05, 0.42], [0.9, 0.57], [0.66, 0.71], [0.37, 0.83], [0.14, 0.92], [0.03, 1]]
    .map(([a, b]) => [r * a, y + h * b]);
  /** An open pavilion with a small dome. */
  const chhatri = (cx, cz, y, r, high) => {
    m.revolve([[r * 1.1, y], [r * 1.1, y + high * 0.12]], 8, { cx, cz, phase: 0.5 });
    for (const [x, , z] of ring(r * 0.9, 0, 8, cx, cz, 0.5)) m.line([x, y, z], [x, y + high, z]);
    m.revolve([[r * 0.95, y + high], [r * 1.35, y + high], [r * 1.05, y + high * 1.12]], 8, { cx, cz, phase: 0.5 });
    m.revolve(onion(r * 0.95, y + high * 1.12, r * 1.75), 16, { cx, cz, across: 2, along: 3, weight: 0.8 });
    const top = y + high * 1.12 + r * 1.75;
    m.line([cx, top, cz], [cx, top + r * 0.5, cz], 1.2);
  };

  // Terrace with a blind arcade.
  m.box(-47.5, 47.5, 0, 7, -47.5, 47.5, { weight: 1.3 });
  m.sides(() => { for (let x = -40; x <= 40; x += 5) m.line([x, 0.5, 47.6], [x, 6.3, 47.6], 0.5); m.line([-47.5, 6.3, 47.6], [47.5, 6.3, 47.6], 0.6); });

  // The tomb: a square with its corners cut off.
  const [half, cut] = [28.5, 19.5];
  const plan = (y) => [[half, y, -cut], [half, y, cut], [cut, y, half], [-cut, y, half], [-half, y, cut], [-half, y, -cut], [-cut, y, -half], [cut, y, -half]];
  m.skin([plan(7), plan(28), plan(29.5)], { closed: true, weight: 1.3 });
  m.face(plan(29.5));
  m.sides(() => {
    m.box(-10, 10, 7, 35, 24, 30.5, { weight: 1.3 });
    niche(0, 7, 13, 21.5, 30.5);
    niche(0, 7, 4.5, 8, 30.6);
    for (const x of [-10, 10]) m.line([x, 35, 30.5], [x, 39, 30.5], 1.3);
    for (const x of [-15, 15]) for (const y of [7.5, 18]) niche(x, y, 5.6, 8.4, half);
  });
  m.sides(() => { for (const y of [7.5, 18]) niche(0, y, 6.4, 8.4, (half + cut) / Math.SQRT2); }, 45);

  // The great dome and its four small ones.
  m.revolve([[13.6, 29.5], [13.6, 39.5], [14.4, 40], [14.4, 41]], 32, { across: 4 });
  m.revolve(onion(15, 41, 27), 32, { across: 2, weight: 1 });
  m.line([0, 68, 0], [0, 74, 0], 2);
  m.revolve([[0.1, 69], [0.7, 69.7], [0.1, 70.4]], 8, { along: 0 });
  for (const x of [-17.5, 17.5]) for (const z of [-17.5, 17.5]) chhatri(x, z, 29.5, 4, 6.2);

  // Minarets, which lean out a little in reality too.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const [cx, cz] = [sx * 43.5, sz * 43.5];
    m.revolve([[3.2, 7], [2.9, 18], [3.9, 18.8], [3.9, 19.8], [2.75, 19.9], [2.5, 30], [3.5, 30.8], [3.5, 31.8], [2.35, 31.9], [2.1, 41], [3, 41.8]],
      12, { cx, cz, across: 2, weight: 0.9 });
    chhatri(cx, cz, 41.8, 2, 3.4);
  }
  return m;
}

/* ---------- Sydney Opera House, 67 m ---------- */
function opera() {
  const m = kit();
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  const vec = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const R = 75; // Every shell is cut from one ball of this radius, as Utzon designed it.

  /** The middle of the ball that touches three points and bulges up and outwards. */
  const centre = (a, b, c) => {
    const [u, v] = [sub(b, a), sub(c, a)];
    const n = vec(u, v);
    const nn = dot(n, n);
    const [p, q] = [vec(v, n), vec(n, u)];
    const flat = a.map((x, i) => x + (dot(u, u) * p[i] + dot(v, v) * q[i]) / (2 * nn));
    const off = Math.sqrt(Math.max(0, R * R - dot(sub(flat, a), sub(flat, a))) / nn);
    const [one, two] = [1, -1].map((s) => flat.map((x, i) => x + s * off * n[i]));
    return one[1] + one[2] < two[1] + two[2] ? one : two;
  };
  /** Along the ball from a to b. */
  const arc = (c, a, b, t) => {
    const [p, q] = [sub(a, c), sub(b, c)];
    const w = Math.acos(Math.min(1, dot(p, q) / Math.sqrt(dot(p, p) * dot(q, q))));
    return c.map((x, i) => x + (p[i] * Math.sin((1 - t) * w) + q[i] * Math.sin(t * w)) / Math.sin(w));
  };

  const shell = ([tx, ty], [px, py], [fx, width], floor = 13) => {
    const [tail, peak, foot] = [[tx, ty, 0], [px, py, 0], [fx, floor, width]];
    const c = centre(foot, peak, tail);
    const [a0, a1] = [Math.atan2(ty - c[1], tx - c[0]), Math.atan2(py - c[1], px - c[0])];
    const r = Math.hypot(tx - c[0], ty - c[1]);
    const ribs = Array.from({ length: 13 }, (_, i) => {
      const a = mix(a0, a1, i / 12);
      const top = [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), 0];
      return Array.from({ length: 11 }, (_, j) => arc(c, foot, top, j / 10));
    });
    const other = ribs.map((rib) => rib.map(([x, y, z]) => [x, y, -z]));
    for (const side of [ribs, other]) {
      m.skin(side, { along: 1, across: 0, weight: 0.65 });
      for (const j of [4, 7]) m.path(side.map((rib) => rib[j]), 0.55);
      m.path(side[12], 2);
      m.path(side[0], 1);
    }
    m.path(ribs.map((rib) => rib[10]), 2);
    // Glass in the mouth, a little further in.
    const back = Math.sign(tx - px) * 2.5;
    const [left, right] = [ribs[12], other[12]].map((rib) => rib.map(([x, y, z]) => [x + back, y - 0.6, z * 0.97]));
    m.skin([left, right], { along: 0, across: 0, tone: 0.4 });
    for (const side of [left, right]) for (const p of side.slice(2)) m.line(p, [mix(fx + back, p[0], 0.35), floor, p[2]], 0.55);
  };

  const hall = () => {
    shell([-12, 27], [-48, 46], [-30, 18]);
    shell([-30, 23], [22, 67], [-1, 23]);
    shell([4, 25], [46, 53], [27, 18]);
    shell([31, 19], [64, 37], [49, 12]);
  };
  // North is +x, east is +z: the concert hall is the western, larger one.
  m.put(move(0, 0, -25), () => m.put(turn(-4), hall));
  m.put(move(-4, 0, 25), () => m.put(turn(4), () => m.put(([x, y, z]) => [x * 0.84, 13 + (y - 13) * 0.84, z * 0.84], hall)));
  // The restaurant.
  m.put(move(-68, 0, -38), () => m.put(([x, y, z]) => [x * 0.36, 13 + (y - 13) * 0.36, z * 0.36], () => {
    shell([-12, 27], [-48, 46], [-30, 18]);
    shell([-26, 23], [22, 60], [-1, 22]);
  }));

  // The podium, with the wide steps on the south side.
  const plan = (y, d) => [[-84, y, -50 - d], [38, y, -50 - d], [74 + d, y, -36], [78 + d, y, 0], [70 + d, y, 34], [36, y, 48 + d], [-84, y, 48 + d]];
  m.skin([plan(3, 1), plan(8, 0.5), plan(13, 0)], { closed: true, weight: 1.2 });
  m.face(plan(13, 0));
  const steps = 9;
  for (let i = 0; i < steps; i++) {
    m.box(-84 - (steps - i) * 2.8, -84, 3 + i * 10 / steps, 3 + (i + 1) * 10 / steps, -22, 48, { weight: 0.7 });
  }
  const quay = (y) => [[-111, y, -55], [39, y, -55], [78, y, -40], [84, y, 0], [75, y, 38], [37, y, 54], [-111, y, 54]];
  m.skin([quay(0), quay(3)], { closed: true });
  m.face(quay(3));
  return m;
}

/* ---------- Christ the Redeemer, 30 m on a base of 8 m ---------- */
function christ() {
  const m = kit();
  const N = 36;
  const robe = [[0, 3.6, 3], [1, 3.3, 2.75], [5, 2.85, 2.4], [10, 2.6, 2.25], [14, 2.65, 2.25], [17, 2.9, 2.3], [20, 3.2, 2.2], [22.3, 3.3, 1.9], [23.8, 2.5, 1.6], [24.6, 1.2, 1.15], [25.6, 0.85, 0.95]];
  const body = (angle, h, out = 1) => {
    const [rx, rz] = table(robe, h);
    // Deep folds at the hem that fade towards the chest.
    const fold = 1 + 0.055 * Math.max(0, 1 - h / 21) * Math.sin(angle * 9);
    return [rx * fold * out * Math.cos(angle), h, rz * fold * out * Math.sin(angle)];
  };
  const around = Array.from({ length: N }, (_, i) => i / N * Math.PI * 2);
  m.put(move(0, 8, 0), () => {
    const heights = [0, 1, 3, 5, 7.5, 10, 12, 14, 15.5, 17, 18.5, 20, 21.2, 22.3, 23.1, 23.8, 24.8, 25.6];
    m.skin(heights.map((h) => around.map((a) => body(a, h))), { closed: true, across: 2, weight: 0.75 });
    // The cloak that crosses the chest. The front is +z.
    for (let i = 0; i < 4; i++) {
      m.path(Array.from({ length: 13 }, (_, k) => body(mix(0.75, 2.75, k / 12), mix(22.6, 11, k / 12) - i * 1.5 * (0.3 + k / 12), 1.03)), i ? 0.8 : 1.7);
    }

    // Arms: a wide sleeve, then the forearm and the hand.
    const limb = (rows, look) => m.skin(rows.map(([x, top, bottom, rz]) => Array.from({ length: 14 }, (_, i) => {
      const a = i / 14 * Math.PI * 2;
      return [x, (top + bottom) / 2 + (top - bottom) / 2 * Math.sin(a), rz * Math.cos(a)];
    })), { closed: true, ...look });
    for (const s of [-1, 1]) m.put(([x, y, z]) => [x * s, y, z], () => {
      const sleeve = [[2, 24, 17.6, 1.8], [3.4, 24, 18.4, 1.7], [5, 23.9, 19, 1.55], [6.7, 23.8, 19.4, 1.4], [8.4, 23.7, 19.7, 1.3], [10, 23.65, 19.8, 1.25], [11.3, 23.6, 19.8, 1.3]];
      limb(sleeve, { weight: 0.75 });
      limb(sleeve.slice(-1).concat([[11.25, 23.1, 21.6, 0.7]]), { tone: 0.5, weight: 1.3 });
      limb([[11, 23.1, 21.7, 0.65], [12.2, 22.95, 21.95, 0.5], [12.6, 23, 21.9, 0.55], [13.4, 22.95, 22, 0.5], [14.2, 22.75, 22.3, 0.2]], { across: 2, weight: 0.9 });
      m.path([[12.5, 23, 0.45], [12.9, 23.35, 0.75], [13.3, 23.3, 0.8]], 1.3);
    });

    // The head looks down a little.
    const nod = (p) => { const t = (p[1] - 25) * 0.13; return [p[0], p[1], p[2] + t]; };
    m.put((p) => nod([p[0] * 1.12, 24.6 + (p[1] - 24.6) * 1.12, p[2] * 1.12]), () => {
      const face = [[24.9, 0.25, 0.35], [25.4, 0.7, 0.85], [26, 0.95, 1.1], [26.8, 1.12, 1.25], [27.7, 1.2, 1.32], [28.6, 1.12, 1.25], [29.3, 0.8, 0.95], [29.8, 0.15, 0.2]];
      m.skin(face.map(([h, rx, rz]) => Array.from({ length: 18 }, (_, i) => {
        const a = i / 18 * Math.PI * 2;
        return [rx * Math.cos(a), h, rz * Math.sin(a) + (h < 26 ? 0.25 : 0)];
      })), { closed: true, across: 3, weight: 0.7 });
      // Hair: a hood, open at the front, down to the shoulders.
      const hair = [[24.4, 1.75, 1.35], [25.2, 1.5, 1.4], [26.4, 1.42, 1.5], [27.8, 1.45, 1.5], [28.8, 1.3, 1.4], [29.6, 0.85, 0.95], [30, 0.1, 0.1]];
      m.skin(hair.map(([h, rx, rz]) => Array.from({ length: 17 }, (_, i) => {
        const a = mix(Math.PI * 0.8, Math.PI * 2.2, i / 16);
        return [rx * Math.cos(a), h, rz * Math.sin(a)];
      })), { across: 2, weight: 0.8 });
      m.path([[0, 28, 1.33], [0, 27, 1.62], [0, 26.85, 1.3]], 1.4);
      for (const s of [-1, 1]) m.path([[0.12 * s, 27.95, 1.36], [0.5 * s, 28.05, 1.25], [0.85 * s, 27.85, 0.98]], 1.3);
      m.path([[-0.35, 26.4, 1.3], [0, 26.5, 1.42], [0.35, 26.4, 1.3]], 1.1);
    });
  });

  // Base, terrace and the top of the hill.
  m.box(-3.5, 3.5, 0, 6.9, -3, 3, { weight: 1.3 });
  m.box(-4.1, 4.1, 6.9, 8, -3.5, 3.5, { weight: 1.3 });
  m.revolve([[7, -1.5], [7, 0]], 24, { weight: 1.1 });
  m.face(ring(7, 0, 24));
  const rough = (a, j) => 1 + 0.09 * Math.sin(a * 3 + j) + 0.06 * Math.sin(a * 7 + j * 2.3);
  m.skin([[-1.5, 7.2], [-3, 8.2], [-4.6, 9.6]].map(([y, r], j) => ring(r, y, 24).map(([x, , z]) => {
    const k = j ? rough(Math.atan2(z, x), j) : 1;
    return [x * k, y, z * k];
  })), { closed: true, weight: 0.6, tone: 0.7 });
  return m;
}

/* ---------- Matterhorn, 4,478 m ---------- */
function matterhorn() {
  const m = kit();
  // How far each ridge is from the summit, by metres below it: [drop, distance]. Shaped by hand, not measured.
  const ridges = [
    { at: 45, out: [[0, 25], [90, 105], [250, 240], [500, 470], [750, 700], [1000, 960], [1250, 1270]] }, // Hoernli
    { at: 135, out: [[0, 15], [120, 60], [350, 180], [600, 390], [900, 690], [1250, 1080]] }, // Furggen
    { at: 232, out: [[0, 55], [110, 220], [235, 430], [400, 560], [700, 750], [1000, 980], [1250, 1230]] }, // Lion
    { at: 300, out: [[0, 45], [110, 180], [400, 420], [700, 690], [1000, 980], [1250, 1270]] }, // Zmutt
  ];
  const drops = [0, 35, 80, 130, 185, 245, 310, 380, 455, 535, 620, 710, 800, 890, 980, 1070, 1160, 1250];
  const PER = 9;
  const rough = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v) - 0.5; };
  // Every row is a contour line. Between two ridges a face is nearly flat, and a little hollow.
  const rows = drops.map((drop, j) => {
    const corners = ridges.map(({ at, out }, r) => {
      const d = table(out, drop)[0] * (1 + 0.05 * rough(r, j + 50));
      // The head leans to the east.
      const lean = 70 * Math.exp(-drop / 220);
      return [d * Math.sin(at * Math.PI / 180) + lean, -d * Math.cos(at * Math.PI / 180)];
    });
    return corners.flatMap(([x, z], r) => Array.from({ length: PER }, (_, k) => {
      const [t, next] = [k / PER, corners[(r + 1) % 4]];
      const side = Math.sin(Math.PI * t);
      const inward = 1 - side * 0.12 + (k ? rough(r * PER + k, j) * 0.13 * Math.min(1, drop / 250) : 0);
      const y = (1250 - drop) * 1.12 + (k && j && j < drops.length - 1 ? rough(j, r * PER + k) * 26 : 0);
      return [mix(x, next[0], t) * inward, y, mix(z, next[1], t) * inward];
    }));
  });
  m.skin(rows, { closed: true, along: 0, across: 0 });
  m.face(rows[0]);
  rows.forEach((row, j) => {
    m.path(row, j === rows.length - 1 ? 1.2 : 0.65, true);
    if (!j) return;
    row.forEach((p, i) => {
      if (i % PER === 0) m.line(rows[j - 1][i], p, 2);
      else if (j > 5 || i % 3 === 0) { m.line(rows[j - 1][i], p, 0.65); if ((i + j) % 2) m.line(rows[j - 1][i], row[(i + 1) % row.length], 0.45); }
    });
  });
  return m;
}

/**
 * `yaw` is where the camera starts, in degrees. `names` and `cities` are what counts next to the shown name.
 * Without a `city` the game does not ask for one. `codes` are the countries that count, the shown one first.
 */
/* The tips go from vague to clear. They never hold the name, the city or the country itself. */
export const LANDMARKS = [
  {
    id: 'eiffel', name: 'Eiffel Tower', names: ['Eiffel', 'Tour Eiffel', 'Eiffelturm', 'Eiffeltoren', 'Torre Eiffel', 'Ейфелева вежа'],
    city: 'Paris', cities: ['Parijs', 'París', 'Париж'], codes: ['FR'], at: { lat: 48.8584, lng: 2.2945 }, yaw: 28, build: eiffel,
    tips: ['It was built for a world fair and was meant to be taken down after 20 years.', 'It is made of iron and grows about 15 cm on a hot day.', 'It is named after the engineer whose company built it.'],
  },
  {
    id: 'taj', name: 'Taj Mahal', names: ['Tadj Mahal', 'Tadsch Mahal', 'Тадж-Махал'],
    city: 'Agra', cities: ['Агра'], codes: ['IN'], at: { lat: 27.1751, lng: 78.0421 }, yaw: 24, build: taj,
    tips: ['It looks like a palace, but it is a tomb.', 'It is made of white marble and stands on the river Yamuna.', 'The emperor Shah Jahan had it built for his wife.'],
  },
  {
    id: 'opera', name: 'Sydney Opera House', names: ['Opera House', 'Sydney Opera', 'Opera of Sydney', 'Oper Sydney', 'Opernhaus Sydney', 'Operahuis', 'Opéra de Sydney', 'Ópera de Sídney', 'Сіднейська опера'],
    city: 'Sydney', cities: ['Sidney', 'Sídney', 'Сідней'], codes: ['AU'], at: { lat: -33.8568, lng: 151.2153 }, yaw: 28, build: opera,
    tips: ['A Danish architect won the contest to design it.', 'Its roof has more than a million tiles and looks like sails or shells.', 'People come here for music. It stands on a harbour in the southern hemisphere.'],
  },
  {
    id: 'christ', name: 'Christ the Redeemer', names: ['Christ Redeemer', 'Redeemer', 'Cristo Redentor', 'Christ statue', 'Statue of Christ', 'Jesus statue', 'Statue of Jesus', 'Corcovado', 'Christusstatue', 'Christusbeeld', 'Cristo Redentore', 'Christ Rédempteur', 'Христос-Спаситель'],
    city: 'Rio de Janeiro', cities: ['Rio', 'Río de Janeiro', 'Ріо-де-Жанейро', 'Ріо'], codes: ['BR'], at: { lat: -22.9519, lng: -43.2105 }, yaw: 25, build: christ,
    tips: ['It is hit by lightning a few times every year.', 'It is 30 metres high and stands on top of a mountain of 700 metres.', 'It looks out over beaches such as Copacabana.'],
  },
  {
    id: 'matterhorn', name: 'Matterhorn', names: ['Mont Cervin', 'Cervin', 'Monte Cervino', 'Cervino', 'Маттергорн'],
    codes: ['CH', 'IT'], at: { lat: 45.9763, lng: 7.6586 }, yaw: 130, build: matterhorn,
    tips: ['Nobody built this one.', 'It is 4,478 metres high, and a border runs over the top.', 'It was on the box of a famous chocolate bar with triangles.'],
  },
  {
    id: 'basil', name: 'Saint Basil’s Cathedral', names: ['Saint Basil', 'St Basil', 'St Basils', 'St Basil’s Cathedral', 'Basil’s Cathedral', 'Cathedral of Vasily the Blessed', 'Pokrovsky Cathedral', 'Basilius-Kathedrale', 'Basiliuskathedrale', 'Basiliuskathedraal', 'Pokrovkathedraal', 'Catedral de San Basilio', 'San Basilio', 'Cathédrale Saint-Basile', 'Saint-Basile', 'Собор Василія Блаженного', 'Покровський собор', 'Собор Василия Блаженного'],
    city: 'Moscow', cities: ['Moskou', 'Moskau', 'Moscú', 'Moscou', 'Moskva', 'Москва'], codes: ['RU'], at: { lat: 55.7525, lng: 37.6231 }, yaw: 20, build: europe.basil,
    tips: ['Every tower has its own colours and its own pattern.', 'It is a group of nine chapels on one base.', 'Ivan the Terrible had it built. It stands on Red Square.'],
  },
  {
    id: 'motherland', name: 'The Motherland Calls', names: ['Motherland Calls', 'Motherland', 'Mother Russia', 'Mother Motherland', 'Mutter Heimat ruft', 'Mutter Heimat', 'Moeder Vaderland roept', 'Moeder Vaderland', 'Moederland roept', 'La Madre Patria llama', 'Madre Patria', 'La Mère-Patrie appelle', 'La Mère Patrie', 'Rodina Mat', 'Rodina-mat zovyot', 'Mamayev Kurgan', 'Батьківщина-мати кличе', 'Батьківщина-мати', 'Родина-мать зовёт', 'Родина-мать'],
    city: 'Volgograd', cities: ['Wolgograd', 'Volgogrado', 'Stalingrad', 'Волгоград'], codes: ['RU'], at: { lat: 48.7423, lng: 44.5371 }, yaw: 20, build: europe.motherland,
    tips: ['When it was finished in 1967, it was the highest statue in the world.', 'It remembers a battle of the Second World War. Exactly 200 steps lead up to it.', 'The city below it on the Volga was once named after Stalin.'],
  },
  {
    id: 'ukraine', name: 'Mother Ukraine', names: ['Motherland Monument', 'Motherland', 'Ukrainian Motherland', 'Mutter Ukraine', 'Mutter-Heimat-Statue', 'Mutter Heimat', 'Moeder Oekraïne', 'Moeder Vaderland', 'Madre Ucrania', 'Madre Patria', 'Mère Ukraine', 'La Mère Patrie', 'Mother Motherland', 'Rodina Mat', 'Batkivshchyna Maty', 'Ukraina Maty', 'Україна-мати', 'Батьківщина-мати', 'Монумент Батьківщина-мати'],
    city: 'Kyiv', cities: ['Kiev', 'Kiew', 'Kyjiw', 'Kyjiv', 'Київ'], codes: ['UA'], at: { lat: 50.4266, lng: 30.5631 }, yaw: 14, build: europe.ukraine,
    tips: ['With its base it is 102 metres high, and it is made of stainless steel.', 'It stands on a museum about the Second World War, above the Dnipro.', 'In 2023 the hammer and sickle on the shield made way for a trident.'],
  },
  {
    id: 'culture', name: 'Palace of Culture and Science', names: ['Palace of Culture', 'Palace of Science', 'Kulturpalast', 'Palast der Kultur und Wissenschaft', 'Kulturpalast Warschau', 'Paleis van Cultuur en Wetenschap', 'Cultuurpaleis', 'Palacio de la Cultura y la Ciencia', 'Palacio de Cultura', 'Palais de la culture et de la science', 'Palais de la culture', 'Pałac Kultury i Nauki', 'Pałac Kultury', 'PKiN', 'Палац культури і науки', 'Палац культури'],
    city: 'Warsaw', cities: ['Warszawa', 'Warschau', 'Varsovia', 'Varsovie', 'Варшава'], codes: ['PL'], at: { lat: 52.2319, lng: 21.0067 }, yaw: 32, build: europe.culture,
    tips: ['It was a gift from Stalin, and not everybody was happy with it.', 'It is 237 metres high and has theatres, museums and a cinema.', 'It stands in a capital on the Vistula.'],
  },
  {
    id: 'stmary', name: 'Saint Mary’s Basilica', names: ['St Mary’s Basilica', 'St Marys', 'Saint Mary', 'St Mary’s Church', 'Church of Our Lady', 'Marienkirche', 'Marienbasilika', 'Mariabasiliek', 'Mariakerk', 'Basílica de Santa María', 'Santa María', 'Basilique Sainte-Marie', 'Sainte-Marie', 'Kościół Mariacki', 'Mariacki', 'Bazylika Mariacka', 'Маріацький костел', 'Маріацький собор'],
    city: 'Krakow', cities: ['Kraków', 'Cracow', 'Krakau', 'Cracovia', 'Cracovie', 'Краків'], codes: ['PL'], at: { lat: 50.0617, lng: 19.9393 }, yaw: 24, build: europe.stmary,
    tips: ['Its two towers have different heights. A legend blames two brothers.', 'Every hour a trumpet plays from the tower, and the tune stops halfway.', 'It stands on one of the largest medieval squares in Europe, in an old royal city.'],
  },
  {
    id: 'kinderdijk', name: 'Kinderdijk windmills', names: ['Kinderdijk', 'Mills of Kinderdijk', 'Windmills of Kinderdijk', 'Windmills', 'Windmill', 'Windmühlen von Kinderdijk', 'Windmühlen', 'Windmühle', 'Molens van Kinderdijk', 'Kinderdijkse molens', 'Molens', 'Molen', 'Windmolens', 'Windmolen', 'Molinos de Kinderdijk', 'Molinos', 'Molino', 'Moulins de Kinderdijk', 'Moulins', 'Moulin', 'Млини Кіндердейка', 'Кіндердейк', 'Вітряки', 'Вітряк', 'Млин'],
    codes: ['NL'], at: { lat: 51.8836, lng: 4.6399 }, yaw: 22, build: europe.kinderdijk,
    tips: ['There are nineteen of them, built around 1740.', 'They did not grind grain. They pumped water.', 'They kept a polder dry, in a country that lies partly below the sea.'],
  },
  {
    id: 'erasmus', name: 'Erasmus Bridge', names: ['Erasmus', 'Erasmusbrücke', 'Erasmusbrug', 'The Swan', 'De Zwaan', 'Puente de Erasmo', 'Pont Érasme', 'Міст Еразма', 'Міст Еразма Роттердамського'],
    city: 'Rotterdam', cities: ['Róterdam', 'Роттердам'], codes: ['NL'], at: { lat: 51.9091, lng: 4.4867 }, yaw: 20, build: europe.erasmus,
    tips: ['People call it The Swan.', 'It opened in 1996 and is 139 metres high.', 'It carries the name of a thinker, and crosses a river in a large port city.'],
  },
  {
    id: 'cubes', name: 'Cube Houses', names: ['Cube House', 'Cubic Houses', 'Kubushäuser', 'Würfelhäuser', 'Kubuswoningen', 'Kubuswoning', 'Kubushuizen', 'Paalwoningen', 'Casas cubo', 'Casas cúbicas', 'Maisons cubiques', 'Maisons cubes', 'Кубічні будинки', 'Будинки-куби'],
    city: 'Rotterdam', cities: ['Róterdam', 'Роттердам'], codes: ['NL'], at: { lat: 51.9202, lng: 4.4906 }, yaw: 24, build: europe.cubes,
    tips: ['People really live here, but a quarter of the floor space is hard to use.', 'The architect Piet Blom saw every home as a tree, and all of them as a wood.', 'They are bright yellow and stand near a market hall in a large port city.'],
  },
  {
    id: 'bigben', name: 'Big Ben', names: ['Elizabeth Tower', 'Bigben', 'Clock Tower', 'Palace of Westminster', 'Houses of Parliament', 'Westminster', 'Біг-Бен'],
    city: 'London', cities: ['Londen', 'Londres', 'Лондон'], codes: ['GB'], at: { lat: 51.5007, lng: -0.1246 }, yaw: 28, build: europe.bigben,
    tips: ['Its famous name really belongs to the bell inside.', 'It has four dials of seven metres, and old pennies help to keep the time right.', 'It stands next to a parliament on the Thames.'],
  },
  {
    id: 'towerbridge', name: 'Tower Bridge', names: ['Towerbridge', 'Puente de la Torre', 'Тауерський міст', 'Тауер-Бридж'],
    city: 'London', cities: ['Londen', 'Londres', 'Лондон'], codes: ['GB'], at: { lat: 51.5055, lng: -0.0754 }, yaw: 22, build: europe.towerbridge,
    tips: ['It opens about 800 times a year.', 'It looks medieval, but it has a steel frame and dates from 1894.', 'Many people give it the name of another bridge on the Thames.'],
  },
  {
    id: 'eye', name: 'London Eye', names: ['The Eye', 'Millennium Wheel', 'Riesenrad', 'Reuzenrad', 'Ojo de Londres', 'Noria de Londres', 'Grande roue', 'Лондонське око'],
    city: 'London', cities: ['Londen', 'Londres', 'Лондон'], codes: ['GB'], at: { lat: 51.5033, lng: -0.1196 }, yaw: 32, build: europe.eye,
    tips: ['It never stops for you to get in, because it goes round so slowly.', 'It opened for the year 2000 and has 32 capsules.', 'It stands across the river from Big Ben.'],
  },
  {
    id: 'stonehenge', name: 'Stonehenge', names: ['Stone Henge', 'Стоунхендж'],
    codes: ['GB'], at: { lat: 51.1789, lng: -1.8262 }, yaw: 24, build: europe.stonehenge,
    tips: ['It is about 4,500 years old, and nobody knows for sure what it was for.', 'On the longest day of the year the sun rises in line with it.', 'It stands on a grassy plain near Salisbury.'],
  },
  {
    id: 'liberty', name: 'Statue of Liberty', names: ['Lady Liberty', 'Liberty', 'Liberty Statue', 'Liberty Enlightening the World', 'Freiheitsstatue', 'Vrijheidsbeeld', 'Estatua de la Libertad', 'Statue de la Liberté', 'Статуя Свободи'],
    city: 'New York', cities: ['New York City', 'NYC', 'Nueva York', 'Нью-Йорк'], codes: ['US'], at: { lat: 40.6892, lng: -74.0445 }, yaw: 24, build: world.liberty,
    tips: ['It was a gift from one country to another.', 'It is made of copper, and it was brown before it turned green.', 'Ships with immigrants passed it on their way to Ellis Island.'],
  },
  {
    id: 'empire', name: 'Empire State Building', names: ['Empire State', 'Емпайр-Стейт-Білдінг', 'Емпайр Стейт'],
    city: 'New York', cities: ['New York City', 'NYC', 'Manhattan', 'Nueva York', 'Нью-Йорк'], codes: ['US'], at: { lat: 40.7484, lng: -73.9857 }, yaw: 32, build: world.empire,
    tips: ['It took little more than a year to build, and was the highest building in the world for about 40 years.', 'Its mast was meant for airships.', 'King Kong climbed it in 1933.'],
  },
  {
    id: 'goldengate', name: 'Golden Gate Bridge', names: ['Golden Gate', 'Golden Gate-brug', 'Puente Golden Gate', 'Puente de la Puerta Dorada', 'Pont du Golden Gate', 'Золоті Ворота', 'Міст Золоті Ворота'],
    city: 'San Francisco', cities: ['San Fran', 'Сан-Франциско'], codes: ['US'], at: { lat: 37.8199, lng: -122.4783 }, yaw: 34, build: world.goldengate,
    tips: ['Its name promises another colour than the one it has.', 'It is orange, so that ships can see it in the fog.', 'It opened in 1937 and crosses the entrance of a bay in California.'],
  },
  {
    id: 'needle', name: 'Space Needle', names: ['Needle', 'Спейс-Нідл', 'Космічна голка'],
    city: 'Seattle', cities: ['Сіетл'], codes: ['US'], at: { lat: 47.6205, lng: -122.3493 }, yaw: 20, build: world.needle,
    tips: ['It was built for the world fair of 1962.', 'The idea started as a sketch of a balloon on a string, and it ended as a flying saucer.', 'It stands in a rainy city that is known for coffee and grunge.'],
  },
  {
    id: 'gateway', name: 'Gateway Arch', names: ['The Arch', 'Arch', 'St Louis Arch', 'Gateway to the West', 'Arco Gateway', 'Gran Arco', 'Арка в Сент-Луїсі', 'Ворота на Захід', 'Арка'],
    city: 'St. Louis', cities: ['St Louis', 'Saint Louis', 'San Luis', 'Сент-Луїс'], codes: ['US'], at: { lat: 38.6247, lng: -90.1848 }, yaw: 24, build: world.gateway,
    tips: ['It is exactly as wide as it is high: 192 metres.', 'Small round trams take visitors up through the inside.', 'It stands on the Mississippi and honours the people who went west.'],
  },
  {
    id: 'capitol', name: 'United States Capitol', names: ['Capitol', 'US Capitol', 'Capitol Building', 'Capitol Hill', 'Kapitol', 'Kapitol der Vereinigten Staaten', 'Capitool', 'Kapitool', 'Capitolio', 'Capitolio de los Estados Unidos', 'Capitole', 'Capitole des États-Unis', 'Капітолій', 'Капітолій США'],
    city: 'Washington', cities: ['Washington DC', 'Washington D.C.', 'DC', 'Вашингтон'], codes: ['US'], at: { lat: 38.8899, lng: -77.0091 }, yaw: 26, build: world.capitol,
    tips: ['Its white dome looks like stone, but it is made of cast iron.', 'British soldiers set it on fire in 1814.', 'The Senate and the House of Representatives meet here.'],
  },
  {
    id: 'cn', name: 'CN Tower', names: ['CN', 'C N Tower', 'Canadian National Tower', 'CN-toren', 'Torre CN', 'Tour CN', 'Сі-Ен Тауер', 'Вежа Сі-Ен'],
    city: 'Toronto', cities: ['Торонто'], codes: ['CA'], at: { lat: 43.6426, lng: -79.3871 }, yaw: 24, build: world.cn,
    tips: ['For more than 30 years nothing in the world that stood on its own was higher.', 'You can stand on a glass floor at 342 metres, or walk around the outside on a rope.', 'A railway company built it, near Lake Ontario.'],
  },
  {
    id: 'castillo', name: 'Chichén Itzá', names: ['Chichen Itza', 'El Castillo', 'Castillo', 'Temple of Kukulcan', 'Kukulcan', 'Pyramid of Kukulcan', 'Pyramide des Kukulcán', 'Tempel van Kukulkan', 'Templo de Kukulkán', 'Pirámide de Kukulkán', 'Temple de Kukulcán', 'Чичен-Іца', 'Ель-Кастільйо', 'Піраміда Кукулькана'],
    codes: ['MX'], at: { lat: 20.6829, lng: -88.5686 }, yaw: 28, build: world.castillo,
    tips: ['Its stairs have 365 steps in total, one for every day of the year.', 'Twice a year a shadow like a snake crawls down the stairs.', 'The Maya built it in the jungle of Yucatán.'],
  },
  {
    id: 'moai', name: 'Moai', names: ['Moais', 'Easter Island Statues', 'Easter Island Heads', 'Easter Island', 'Statues of Easter Island', 'Osterinsel', 'Osterinsel-Statuen', 'Paaseiland', 'Paaseilandbeelden', 'Beelden van Paaseiland', 'Isla de Pascua', 'Île de Pâques', 'Statues de l’île de Pâques', 'Rapa Nui', 'Моаї', 'Острів Пасхи'],
    codes: ['CL'], at: { lat: -27.1258, lng: -109.2769 }, yaw: 26, build: world.moai,
    tips: ['There are almost a thousand of them, and nearly all look inland.', 'Many people only know the heads, but they have bodies too.', 'They stand on an island in the Pacific, more than 3,500 km from the mainland it belongs to.'],
  },
  {
    id: 'giza', name: 'Pyramids of Giza', names: ['Pyramids', 'Pyramid', 'Giza Pyramids', 'Great Pyramid', 'Great Pyramid of Giza', 'Pyramid of Khufu', 'Pyramid of Cheops', 'Pyramiden von Gizeh', 'Pyramiden', 'Piramides van Gizeh', 'Piramides', 'Pirámides de Guiza', 'Pirámides', 'Pyramides de Gizeh', 'Pyramides', 'Піраміди Гізи', 'Піраміди'],
    city: 'Giza', cities: ['Gizeh', 'Gizah', 'Guiza', 'Cairo', 'Kairo', 'Caïro', 'El Cairo', 'Le Caire', 'Гіза', 'Каїр'], codes: ['EG'], at: { lat: 29.9773, lng: 31.1325 }, yaw: 24, build: world.giza,
    tips: ['It is the only one of the Seven Wonders of the ancient world that still stands.', 'The largest held the record for the highest building for more than 3,800 years.', 'They are tombs of pharaohs, and the Sphinx lies next to them.'],
  },
  {
    id: 'khalifa', name: 'Burj Khalifa', names: ['Khalifa', 'Khalifa Tower', 'Burj Dubai', 'Burdsch Chalifa', 'Torre Jalifa', 'Tour Khalifa', 'Бурдж-Халіфа'],
    city: 'Dubai', cities: ['Dubái', 'Dubaï', 'Дубай'], codes: ['AE'], at: { lat: 25.1972, lng: 55.2744 }, yaw: 20, build: world.khalifa,
    tips: ['You can see the sun set twice: once at the bottom and once more at the top.', 'It is 828 metres high, a world record since 2010.', 'Tom Cruise climbed on the outside of it in a Mission: Impossible film.'],
  },
  {
    id: 'alarab', name: 'Burj Al Arab', names: ['Al Arab', 'Burj el Arab', 'Burj al-Arab Hotel', 'Burdsch al-Arab', 'Tower of the Arabs', 'Бурдж-ель-Араб', 'Бурдж аль-Араб'],
    city: 'Dubai', cities: ['Dubái', 'Dubaï', 'Дубай'], codes: ['AE'], at: { lat: 25.1412, lng: 55.1853 }, yaw: 58, build: world.alarab,
    tips: ['It is a hotel on its own small island.', 'Federer and Agassi once played tennis on its helipad.', 'It has the shape of a sail and stands at a beach on the Persian Gulf.'],
  },
  {
    id: 'petronas', name: 'Petronas Towers', names: ['Petronas', 'Petronas Twin Towers', 'Twin Towers', 'KLCC', 'Zwillingstürme', 'Petronas-Türme', 'Petronas Torens', 'Tweelingtorens', 'Torres Petronas', 'Torres Gemelas', 'Tours Petronas', 'Tours jumelles', 'Вежі Петронас', 'Петронас'],
    city: 'Kuala Lumpur', cities: ['KL', 'Куала-Лумпур'], codes: ['MY'], at: { lat: 3.1579, lng: 101.7116 }, yaw: 20, build: world.petronas,
    tips: ['Seen from above, the floors have the shape of a star.', 'From 1998 to 2004 they were the highest buildings in the world.', 'They carry the name of an oil company in Southeast Asia.'],
  },
  {
    id: 'marina', name: 'Marina Bay Sands', names: ['Marina Bay', 'MBS', 'Marina Sands', 'Марина Бей Сендс', 'Марина-Бей-Сендс'],
    city: 'Singapore', cities: ['Singapur', 'Singapour', 'Сінгапур'], codes: ['SG'], at: { lat: 1.2834, lng: 103.8607 }, yaw: 30, build: world.marina,
    tips: ['It is a hotel with a casino, and one of the most expensive buildings ever made.', 'On the roof there is a pool of 150 metres.', 'It stands in a country that is also a city.'],
  },
  {
    id: 'taipei', name: 'Taipei 101', names: ['101', 'Taipei One O One', '101 Tower', 'Taipei World Financial Center', 'Тайбей 101'],
    city: 'Taipei', cities: ['Taipeh', 'Taipéi', 'Тайбей'], codes: ['TW'], at: { lat: 25.0337, lng: 121.5645 }, yaw: 30, build: world.taipei,
    tips: ['It looks like a stalk of bamboo, in eight parts of eight floors.', 'Inside hangs a steel ball of 660 tonnes, against storms and earthquakes.', 'Its name holds the number of its floors.'],
  },
  {
    id: 'tokyo', name: 'Tokyo Tower', names: ['Tokio Tower', 'Tokyo-toren', 'Torre de Tokio', 'Tour de Tokyo', 'Токійська вежа', 'Токійська телевежа'],
    city: 'Tokyo', cities: ['Tokio', 'Tōkyō', 'Токіо'], codes: ['JP'], at: { lat: 35.6586, lng: 139.7454 }, yaw: 28, build: world.tokyo,
    tips: ['It looks like a famous tower in Europe, but it is a little higher.', 'It is painted orange and white, so that planes can see it.', 'It was built in 1958 to send out television. In films Godzilla likes to knock it over.'],
  },
  {
    id: 'torii', name: 'Itsukushima Shrine', names: ['Itsukushima', 'Itsukushima Torii', 'Itsukushima Gate', 'Miyajima', 'Floating Torii', 'Torii', 'Torii Gate', 'Great Torii', 'Itsukushima-Schrein', 'Itsukushima-schrijn', 'Santuario Itsukushima', 'Sanctuaire d’Itsukushima', 'Святилище Іцукушіма', 'Іцукушіма', 'Ворота торії', 'Торії', 'Міядзіма'],
    codes: ['JP'], at: { lat: 34.2973, lng: 132.3182 }, yaw: 22, build: world.torii,
    tips: ['At high tide it seems to float. At low tide you can walk up to it.', 'It is not fixed in the ground. It stands by its own weight.', 'It is the red gate of a Shinto shrine, on an island near Hiroshima.'],
  },
  {
    id: 'heaven', name: 'Temple of Heaven', names: ['Heaven Temple', 'Hall of Prayer for Good Harvests', 'Tiantan', 'Himmelstempel', 'Hemeltempel', 'Tempel van de Hemel', 'Templo del Cielo', 'Temple du Ciel', 'Храм Неба'],
    city: 'Beijing', cities: ['Peking', 'Pekín', 'Pékin', 'Пекін'], codes: ['CN'], at: { lat: 39.8822, lng: 116.4066 }, yaw: 20, build: world.heaven,
    tips: ['It is made of wood, and it was built without a single nail.', 'The roofs are blue. The building is round, and the ground it belongs to is square.', 'Emperors of the Ming and Qing dynasties came here to pray for a good harvest.'],
  },
  {
    id: 'pearl', name: 'Oriental Pearl Tower', names: ['Oriental Pearl', 'Pearl Tower', 'Oriental Pearl TV Tower', 'Shanghai Tower', 'Oriental-Pearl-Tower', 'Parel van het Oosten', 'Torre Perla Oriental', 'Perla Oriental', 'Perle de l’Orient', 'Tour de la Perle de l’Orient', 'Східна перлина', 'Телевежа Східна перлина'],
    city: 'Shanghai', cities: ['Schanghai', 'Shanghái', 'Sjanghai', 'Шанхай'], codes: ['CN'], at: { lat: 31.2397, lng: 121.4998 }, yaw: 24, build: world.pearl,
    tips: ['An old poem about pearls that fall on a plate of jade inspired it.', 'It is a television tower of 468 metres with eleven balls.', 'It stands on the Huangpu, across from the Bund.'],
  },
  {
    id: 'wall', name: 'Great Wall of China', names: ['Great Wall', 'Chinese Wall', 'The Wall', 'Chinesische Mauer', 'Große Mauer', 'Chinese Muur', 'Grote Muur', 'Gran Muralla China', 'Gran Muralla', 'Muralla China', 'Grande Muraille de Chine', 'Grande Muraille', 'Muraille de Chine', 'Великий китайський мур', 'Китайський мур', 'Велика китайська стіна', 'Китайська стіна'],
    codes: ['CN'], at: { lat: 40.4319, lng: 116.5704 }, yaw: 20, build: world.wall,
    tips: ['People say that you can see it from the Moon, but that is not true.', 'With all its branches it is about 21,000 km long.', 'It had to keep out the riders from the northern steppes.'],
  },
  {
    id: 'lotus', name: 'Lotus Temple', names: ['Lotus', 'Bahai Temple', 'Bahá’í House of Worship', 'Lotustempel', 'Lotostempel', 'Lotus-Tempel', 'Templo del Loto', 'Temple du Lotus', 'Храм Лотоса'],
    city: 'Delhi', cities: ['New Delhi', 'Neu-Delhi', 'Nieuw-Delhi', 'Nueva Delhi', 'Делі', 'Нью-Делі'], codes: ['IN'], at: { lat: 28.5535, lng: 77.2588 }, yaw: 20, build: world.lotus,
    tips: ['It has nine sides and nine doors, and everybody is welcome.', 'It is a house of worship of the Bahá’í faith.', 'It is made of 27 leaves of white marble, like a flower on the water.'],
  },
  {
    id: 'angkor', name: 'Angkor Wat', names: ['Angkor', 'Ankor Wat', 'Angkor Vat', 'Ангкор-Ват', 'Ангкор'],
    city: 'Siem Reap', cities: ['Siemreap', 'Siĕm Réab', 'Сіємреап'], codes: ['KH'], at: { lat: 13.4125, lng: 103.867 }, yaw: 24, build: world.angkor,
    tips: ['It is often called the largest religious monument in the world.', 'It was built for the Hindu god Vishnu and later became Buddhist.', 'The Khmer built it in the 12th century, and it is on the flag of its country.'],
  },
  {
    id: 'colosseum', name: 'Colosseum', names: ['Coliseum', 'Flavian Amphitheatre', 'Kolosseum', 'Coliseo', 'Colisée', 'Colosseo', 'Колізей'],
    city: 'Rome', cities: ['Rom', 'Roma', 'Рим'], codes: ['IT'], at: { lat: 41.8902, lng: 12.4922 }, yaw: 28, build: europe.colosseum,
    tips: ['It had room for 50,000 people or more, who came in free.', 'Earthquakes broke a part of the outer wall, and the stones were used elsewhere.', 'Gladiators fought here.'],
  },
  {
    id: 'pisa', name: 'Leaning Tower of Pisa', names: ['Leaning Tower', 'Tower of Pisa', 'Pisa Tower', 'Schiefer Turm von Pisa', 'Schiefer Turm', 'Toren van Pisa', 'Scheve toren', 'Scheve toren van Pisa', 'Torre de Pisa', 'Torre inclinada', 'Torre inclinada de Pisa', 'Tour de Pise', 'Tour penchée', 'Tour penchée de Pise', 'Torre di Pisa', 'Пізанська вежа'],
    city: 'Pisa', cities: ['Pise', 'Піза'], codes: ['IT'], at: { lat: 43.723, lng: 10.3966 }, yaw: 0, build: europe.pisa,
    tips: ['It is the bell tower of the cathedral next to it.', 'Something went wrong when the builders were only at the third floor.', 'Visitors like to hold it up in their photos.'],
  },
  {
    id: 'parthenon', name: 'Parthenon', names: ['Acropolis', 'Parthenon Temple', 'Akropolis', 'Partenón', 'Acrópolis', 'Parthénon', 'Acropole', 'Парфенон', 'Акрополь'],
    city: 'Athens', cities: ['Athen', 'Athene', 'Atenas', 'Athènes', 'Афіни'], codes: ['GR'], at: { lat: 37.9715, lng: 23.7267 }, yaw: 34, build: europe.parthenon,
    tips: ['It has been a temple, a church and a mosque.', 'It blew up in 1687, because gunpowder was stored inside.', 'It was built for the goddess Athena, on a hill above a capital.'],
  },
  {
    id: 'brandenburg', name: 'Brandenburg Gate', names: ['Brandenburger Tor', 'Brandenburger Gate', 'Brandenburger Poort', 'Puerta de Brandeburgo', 'Porte de Brandebourg', 'Бранденбурзькі ворота', 'Бранденбурзька брама'],
    city: 'Berlin', cities: ['Berlijn', 'Berlín', 'Берлін'], codes: ['DE'], at: { lat: 52.5163, lng: 13.3777 }, yaw: 22, build: europe.brandenburg,
    tips: ['Napoleon took the statue on top home with him, but it came back.', 'For 28 years nobody could walk through it.', 'A wall ran right past it until 1989.'],
  },
  {
    id: 'neuschwanstein', name: 'Neuschwanstein Castle', names: ['Neuschwanstein', 'Schloss Neuschwanstein', 'Kasteel Neuschwanstein', 'Slot Neuschwanstein', 'Castillo de Neuschwanstein', 'Château de Neuschwanstein', 'Замок Нойшванштайн', 'Нойшванштайн'],
    codes: ['DE'], at: { lat: 47.5576, lng: 10.7498 }, yaw: 24, build: europe.neuschwanstein,
    tips: ['It looks medieval, but it is younger than the first steam trains.', 'It inspired the castle of Sleeping Beauty in Disneyland.', 'King Ludwig II of Bavaria built it in the Alps.'],
  },
  {
    id: 'arc', name: 'Arc de Triomphe', names: ['Arc of Triumph', 'Triumphal Arch', 'Arch of Triumph', 'Triumphbogen', 'Triomfboog', 'Arco del Triunfo', 'Arco de Triunfo', 'Arc de Triomphe de l’Étoile', 'Тріумфальна арка'],
    city: 'Paris', cities: ['Parijs', 'París', 'Париж'], codes: ['FR'], at: { lat: 48.8738, lng: 2.295 }, yaw: 26, build: europe.arc,
    tips: ['Napoleon ordered it, but he did not live to see it finished.', 'A flame burns under it for an unknown soldier.', 'Twelve avenues meet around it. One of them is the Champs-Élysées.'],
  },
  {
    id: 'louvre', name: 'Louvre Pyramid', names: ['Louvre', 'The Louvre', 'Louvre Museum', 'Pyramid of the Louvre', 'Louvre-Pyramide', 'Piramide van het Louvre', 'Louvrepiramide', 'Het Louvre', 'Pirámide del Louvre', 'Museo del Louvre', 'Pyramide du Louvre', 'Musée du Louvre', 'Піраміда Лувру', 'Лувр'],
    city: 'Paris', cities: ['Parijs', 'París', 'Париж'], codes: ['FR'], at: { lat: 48.861, lng: 2.3358 }, yaw: 22, build: europe.louvre,
    tips: ['Many people hated it when it opened in 1989.', 'It is made of glass and stands in the courtyard of an old palace.', 'It is the entrance to the museum of the Mona Lisa.'],
  },
  {
    id: 'montsaintmichel', name: 'Mont-Saint-Michel', names: ['Mont Saint Michel', 'Mont St Michel', 'Mount Saint Michael', 'Saint Michel', 'Le Mont-Saint-Michel', 'Monte Saint-Michel', 'Мон-Сен-Мішель'],
    codes: ['FR'], at: { lat: 48.636, lng: -1.5115 }, yaw: 20, build: europe.montsaintmichel,
    tips: ['At very high tide it becomes an island.', 'It has been an abbey, a fortress and a prison.', 'It lies in a bay in Normandy.'],
  },
  {
    id: 'atomium', name: 'Atomium', names: ['The Atomium', 'Атоміум'],
    city: 'Brussels', cities: ['Brüssel', 'Brussel', 'Bruselas', 'Bruxelles', 'Брюссель'], codes: ['BE'], at: { lat: 50.8949, lng: 4.3415 }, yaw: 14, build: europe.atomium,
    tips: ['It was built for the world fair of 1958.', 'It shows a crystal of iron, 165 billion times as large.', 'It has nine shiny balls and stands in the capital of the European Union.'],
  },
  {
    id: 'sagrada', name: 'Sagrada Família', names: ['Sagrada Familia', 'La Sagrada Familia', 'Sagrada', 'Basilica of the Holy Family', 'Holy Family', 'Templo Expiatorio de la Sagrada Familia', 'Саграда Фамілія', 'Собор Святого Сімейства'],
    city: 'Barcelona', cities: ['Barcelone', 'Барселона'], codes: ['ES'], at: { lat: 41.4036, lng: 2.1744 }, yaw: 30, build: europe.sagrada,
    tips: ['The work on it started in 1882.', 'Its architect died under a tram and is buried in it.', 'Antoni Gaudí designed it, in a city on the Mediterranean.'],
  },
  {
    id: 'hagia', name: 'Hagia Sophia', names: ['Ayasofya', 'Aya Sofya', 'Aya Sofia', 'Agia Sofia', 'Saint Sophia', 'St Sophia', 'Holy Wisdom', 'Sophienkirche', 'Santa Sofía', 'Sainte-Sophie', 'Свята Софія', 'Айя-Софія', 'Софійський собор'],
    city: 'Istanbul', cities: ['Istanboel', 'Estambul', 'İstanbul', 'Constantinople', 'Konstantinopel', 'Стамбул'], codes: ['TR'], at: { lat: 41.0086, lng: 28.9802 }, yaw: 28, build: europe.hagia,
    tips: ['It was finished in 537, and was the largest church in the world for almost a thousand years.', 'It has been a church, a mosque, a museum and a mosque again.', 'It stands near the Bosporus, in a city on two continents.'],
  },
  {
    id: 'harbour', name: 'Sydney Harbour Bridge', names: ['Harbour Bridge', 'Harbor Bridge', 'Sydney Bridge', 'Sydney Harbor Bridge', 'The Coathanger', 'Coathanger', 'Hafenbrücke', 'Havenbrug', 'Puente de la Bahía de Sídney', 'Puente de la bahía', 'Pont du port de Sydney', 'Pont de Sydney', 'Харбор-Бридж', 'Міст Гарбор-Брідж'],
    city: 'Sydney', cities: ['Sidney', 'Sídney', 'Сідней'], codes: ['AU'], at: { lat: -33.8523, lng: 151.2108 }, yaw: 24, build: world.harbour,
    tips: ['People call it The Coathanger.', 'You can climb over the top of the arch, 134 metres above the water.', 'On New Year’s Eve its fireworks are among the first that the world gets to see.'],
  },
  {
    id: 'brasilia', name: 'Cathedral of Brasília', names: ['Brasilia Cathedral', 'Cathedral of Brasilia', 'Metropolitan Cathedral', 'Metropolitan Cathedral of Brasilia', 'Kathedrale von Brasília', 'Kathedrale von Brasilia', 'Kathedraal van Brasilia', 'Catedral de Brasilia', 'Catedral Metropolitana', 'Cathédrale de Brasilia', 'Catedral de Brasília', 'Кафедральний собор Бразиліа', 'Собор Бразиліа'],
    city: 'Brasília', cities: ['Brasilia', 'Бразиліа'], codes: ['BR'], at: { lat: -15.7983, lng: -47.8755 }, yaw: 20, build: world.brasilia,
    tips: ['You enter it through a dark tunnel, and then it is full of light.', 'Its sixteen columns look like a crown, or like hands that reach for the sky.', 'Oscar Niemeyer designed it, for a capital that was built from nothing in the 1950s.'],
  },
  {
    id: 'hallgrim', name: 'Hallgrímskirkja', names: ['Hallgrimskirkja', 'Hallgrims Church', 'Church of Hallgrimur', 'Hallgrímur Church', 'Hallgrimskirche', 'Hallgrímskerk', 'Iglesia de Hallgrímur', 'Église de Hallgrímur', 'Хатлгрімскірк’я', 'Гатльґрімскірк’я', 'Хальгрімскіркья'],
    city: 'Reykjavik', cities: ['Reykjavík', 'Reikiavik', 'Рейк’явік', 'Рейкявік'], codes: ['IS'], at: { lat: 64.1417, lng: -21.9266 }, yaw: 24, build: europe.hallgrim,
    tips: ['Its front looks like columns of cooled lava.', 'It took 41 years to build and is named after a poet.', 'It stands above the most northern capital of an independent country.'],
  },
  {
    id: 'azadi', name: 'Azadi Tower', names: ['Azadi', 'Freedom Tower', 'Shahyad Tower', 'Borj-e Azadi', 'Azadi Monument', 'Azadi-Turm', 'Freiheitsturm', 'Azaditoren', 'Vrijheidstoren', 'Torre Azadi', 'Torre de la Libertad', 'Tour Azadi', 'Tour de la Liberté', 'Вежа Азаді', 'Вежа Свободи', 'Азаді'],
    city: 'Tehran', cities: ['Teheran', 'Teherán', 'Téhéran', 'Тегеран'], codes: ['IR'], at: { lat: 35.6997, lng: 51.3381 }, yaw: 28, build: world.azadi,
    tips: ['It was built in 1971 to celebrate 2,500 years of an empire.', 'It is covered with 8,000 blocks of white marble, and its name means freedom.', 'It is the gate to a capital at the foot of the Alborz mountains.'],
  },
  {
    id: 'petra', name: 'Petra', names: ['The Treasury', 'Treasury', 'Al-Khazneh', 'Khazneh', 'Petra Treasury', 'Treasury of Petra', 'Schatzhaus', 'Schatzhaus des Pharao', 'Schatkamer', 'Schatkamer van Petra', 'El Tesoro', 'Tesoro de Petra', 'Le Trésor', 'Trésor de Petra', 'Pétra', 'Петра', 'Ель-Хазне', 'Скарбниця'],
    codes: ['JO'], at: { lat: 30.3221, lng: 35.4515 }, yaw: 20, build: world.petra,
    tips: ['It was not built, but cut out of pink rock from top to bottom.', 'You reach it on foot, through a narrow gorge.', 'The Nabataeans made it. Indiana Jones found the Holy Grail inside.'],
  },
];
