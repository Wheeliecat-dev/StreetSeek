import { kit, mix, move, ring, table, turn } from './kit.mjs';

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
export const LANDMARKS = [
  {
    id: 'eiffel', name: 'Eiffel Tower', names: ['Eiffel', 'Tour Eiffel', 'Eiffelturm', 'Eiffeltoren', 'Torre Eiffel', 'Ейфелева вежа'],
    city: 'Paris', cities: ['Parijs', 'París', 'Париж'], codes: ['FR'], at: { lat: 48.8584, lng: 2.2945 }, yaw: 28, build: eiffel,
  },
  {
    id: 'taj', name: 'Taj Mahal', names: ['Tadj Mahal', 'Tadsch Mahal', 'Тадж-Махал'],
    city: 'Agra', cities: ['Агра'], codes: ['IN'], at: { lat: 27.1751, lng: 78.0421 }, yaw: 24, build: taj,
  },
  {
    id: 'opera', name: 'Sydney Opera House', names: ['Opera House', 'Sydney Opera', 'Opera of Sydney', 'Oper Sydney', 'Opernhaus Sydney', 'Operahuis', 'Opéra de Sydney', 'Ópera de Sídney', 'Сіднейська опера'],
    city: 'Sydney', cities: ['Sidney', 'Sídney', 'Сідней'], codes: ['AU'], at: { lat: -33.8568, lng: 151.2153 }, yaw: 28, build: opera,
  },
  {
    id: 'christ', name: 'Christ the Redeemer', names: ['Christ Redeemer', 'Redeemer', 'Cristo Redentor', 'Christ statue', 'Statue of Christ', 'Jesus statue', 'Statue of Jesus', 'Corcovado', 'Christusstatue', 'Christusbeeld', 'Cristo Redentore', 'Christ Rédempteur', 'Христос-Спаситель'],
    city: 'Rio de Janeiro', cities: ['Rio', 'Río de Janeiro', 'Ріо-де-Жанейро', 'Ріо'], codes: ['BR'], at: { lat: -22.9519, lng: -43.2105 }, yaw: 25, build: christ,
  },
  {
    id: 'matterhorn', name: 'Matterhorn', names: ['Mont Cervin', 'Cervin', 'Monte Cervino', 'Cervino', 'Маттергорн'],
    codes: ['CH', 'IT'], at: { lat: 45.9763, lng: 7.6586 }, yaw: 130, build: matterhorn,
  },
];
