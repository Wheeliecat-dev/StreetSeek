/**
 * Building blocks for a landmark. Units are metres, y is up.
 * A model is faces (they hide what is behind them) and lines (what you see).
 */
export const mix = (a, b, t) => a + (b - a) * t;
export const lerp = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

/** Reads a value from a table of [position, ...values], in straight steps. */
export function table(rows, at) {
  if (at <= rows[0][0]) return rows[0].slice(1);
  for (let i = 1; i < rows.length; i++) {
    if (at <= rows[i][0]) return lerp(rows[i - 1], rows[i], (at - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0])).slice(1);
  }
  return rows.at(-1).slice(1);
}

export const turn = (degrees) => {
  const [c, s] = [Math.cos(degrees * Math.PI / 180), Math.sin(degrees * Math.PI / 180)];
  return ([x, y, z]) => [x * c + z * s, y, z * c - x * s];
};
export const move = (dx, dy, dz) => ([x, y, z]) => [x + dx, y + dy, z + dz];

export const ring = (r, y, n, cx = 0, cz = 0, phase = 0) => Array.from({ length: n }, (_, i) => {
  const a = (i + phase) / n * Math.PI * 2;
  return [cx + r * Math.cos(a), y, cz + r * Math.sin(a)];
});

const ONION = [[0.72, 0], [0.93, 0.08], [1.05, 0.2], [1.04, 0.33], [0.9, 0.46], [0.66, 0.59], [0.4, 0.71], [0.18, 0.83], [0.06, 0.92], [0.01, 1]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const archPoints = (w, h, { pointed, flat, n }) => {
  if (flat) return [[-w / 2, 0], [-w / 2, h], [w / 2, h], [w / 2, 0]];
  const rise = pointed ? w * 0.62 : w / 2;
  const half = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n * Math.PI / 2;
    return [w / 2 * Math.cos(t), h - rise + rise * (pointed ? 0.8 * Math.sin(t) + 0.2 * i / n : Math.sin(t))];
  });
  return [[-w / 2, 0], ...half.map(([x, y]) => [-x, y]), ...half.slice(0, -1).reverse(), [w / 2, 0]];
};
/** The same "random" numbers every time, from -0.5 to 0.5. */
export const rough = (i, j = 0) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v) - 0.5; };
export const steps = (from, to, n) => Array.from({ length: n + 1 }, (_, i) => mix(from, to, i / n));

export function kit() {
  const tris = [];
  const lines = [];
  let place = (p) => p;

  const m = {
    tris, lines,
    /** Draws with every point moved by `t`. Can be nested. */
    put(t, draw) {
      const outer = place;
      place = (p) => outer(t(p));
      draw();
      place = outer;
    },
    /** Four times around, for everything with four equal sides. */
    sides(draw, start = 0) { for (let i = 0; i < 4; i++) m.put(turn(start + i * 90), () => draw(i)); },
    /** `weight` is how thick the line is on the screen. */
    line(a, b, weight = 1) { lines.push({ a: place(a), b: place(b), weight }); },
    path(points, weight = 1, closed = false) {
      for (let i = closed ? 0 : 1; i < points.length; i++) m.line(points.at(i - 1), points[i], weight);
    },
    /** A flat shape without dents. `tone` below 1 is darker, for niches and glass. */
    face(points, tone = 1) {
      const p = points.map(place);
      for (let i = 2; i < p.length; i++) tris.push({ p: [p[0], p[i - 1], p[i]], tone });
    },
    /** A surface through rows of points. `along` and `across` draw every so many lines, 0 for none. */
    skin(rows, { closed = false, along = 1, across = 1, tone = 1, weight = 1 } = {}) {
      const n = rows[0].length;
      rows.forEach((row, j) => {
        if (along && (j % along === 0 || j === rows.length - 1)) m.path(row, weight, closed);
        if (!j) return;
        for (let i = 0; i < n; i++) {
          if (across && (i % across === 0 || (!closed && i === n - 1))) m.line(rows[j - 1][i], row[i], weight);
          if (i === n - 1 && !closed) continue;
          const k = (i + 1) % n;
          m.face([rows[j - 1][i], rows[j - 1][k], row[k]], tone);
          m.face([rows[j - 1][i], row[k], row[i]], tone);
        }
      });
    },
    /** Turns a profile of [radius, height] around a vertical axis. */
    revolve(profile, n, { cx = 0, cz = 0, phase = 0, ...look } = {}) {
      m.skin(profile.map(([r, y]) => ring(r, y, n, cx, cz, phase)), { closed: true, ...look });
    },
    box(x0, x1, y0, y1, z0, z1, { tone = 1, weight = 1 } = {}) {
      const at = (y) => [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]];
      m.skin([at(y0), at(y1)], { closed: true, tone, weight });
      m.face(at(y1), tone);
      m.face(at(y0), tone);
    },
    /** A block around the middle that gets narrower towards the top. `rows` are [height, half width, half depth]. */
    stack(rows, { cx = 0, cz = 0, ...look } = {}) {
      const at = ([y, x, z = x]) => [[cx - x, y, cz - z], [cx + x, y, cz - z], [cx + x, y, cz + z], [cx - x, y, cz + z]];
      m.skin(rows.map(at), { closed: true, ...look });
      m.face(at(rows.at(-1)), look.tone);
    },
    /** Ovals above each other: [height, half width, half depth, middle x, middle z]. */
    loft(rows, n, look = {}) {
      m.skin(rows.map(([y, rx, rz, cx = 0, cz = 0]) => ring(1, y, n).map(([x, , z]) => [cx + x * rx, y, cz + z * rz])), { closed: true, ...look });
    },
    ball(r, y, n, { cx = 0, cz = 0, ...look } = {}) {
      m.revolve(Array.from({ length: n / 2 + 1 }, (_, i) => [r * Math.sin(i / n * 2 * Math.PI) + 1e-4, y - r * Math.cos(i / n * 2 * Math.PI)]), n, { cx, cz, ...look });
    },
    /** Half a ball, or a flatter or higher dome of height `h`. */
    dome(r, y, h, n, look = {}) {
      m.revolve(Array.from({ length: 8 }, (_, i) => [r * Math.cos(i / 7 * Math.PI / 2) + 1e-4, y + h * Math.sin(i / 7 * Math.PI / 2)]), n, look);
    },
    /** An onion dome. With `twist` its ribs run around it. */
    onion(r, y, h, n, { cx = 0, cz = 0, twist = 0, ...look } = {}) {
      m.skin(ONION.map(([a, b]) => ring(r * a, y + h * b, n, cx, cz, twist * b)), { closed: true, ...look });
    },
    /** A pointed roof. */
    cone(r, y, h, n, look = {}) { m.revolve([[r, y], [r * 0.02, y + h]], n, look); },
    /** A roof with its ridge along x. */
    gable(x0, x1, y0, y1, z0, z1, { weight = 1, tone = 1 } = {}) {
      const mid = (z0 + z1) / 2;
      const [r0, r1] = [[x0, y1, mid], [x1, y1, mid]];
      for (const z of [z0, z1]) { m.face([[x0, y0, z], [x1, y0, z], r1, r0], tone); m.line([x0, y0, z], [x1, y0, z], weight); }
      for (const [x, r] of [[x0, r0], [x1, r1]]) { m.face([[x, y0, z0], [x, y0, z1], r], tone); m.path([[x, y0, z0], r, [x, y0, z1]], weight, true); }
      m.line(r0, r1, weight);
    },
    /** A round bar through points of [x, y, z, radius], such as an arm. */
    limb(points, n = 8, look = {}) {
      m.skin(points.map((p, i) => {
        const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]];
        const d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
        const u = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
        const v = cross(d, u);
        return Array.from({ length: n }, (_, k) => {
          const [c, s] = [Math.cos(k / n * 2 * Math.PI) * p[3], Math.sin(k / n * 2 * Math.PI) * p[3]];
          return [0, 1, 2].map((j) => p[j] + u[j] * c + v[j] * s);
        });
      }), { closed: true, ...look });
    },
    /** The outline of an arch on a wall that faces +z, dark inside. Square on top with `flat`. */
    arch(cx, y0, w, h, z, { pointed = false, flat = false, tone = 0.42, weight = 0.8, n = 6 } = {}) {
      const p = archPoints(w, h, { pointed, flat, n }).map(([x, y]) => [cx + x, y0 + y, z + 0.004 * h]);
      m.face(p, tone);
      m.path(p, weight, true);
    },
    /** A wall along x with an arch right through it. */
    portal(x0, x1, y0, y1, z0, z1, { cx = (x0 + x1) / 2, w, h, pointed = false, flat = false, weight = 1, n = 10 }) {
      const p = archPoints(w, h, { pointed, flat, n }).map(([x, y]) => [cx + x, y0 + y]);
      for (const z of [z0, z1]) {
        for (const [a, b] of [[x0, cx - w / 2], [cx + w / 2, x1]]) m.face([[a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z]]);
        for (let i = 1; i < p.length; i++) m.face([[...p[i - 1], z], [...p[i], z], [p[i][0], y1, z], [p[i - 1][0], y1, z]]);
        m.path(p.map((q) => [...q, z]), weight);
        m.path([[p[0][0], y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], [x1, y0, z], [p.at(-1)[0], y0, z]], weight);
      }
      m.skin([z0, z1].map((z) => p.map((q) => [...q, z])), { along: 0, across: n, tone: 0.5, weight });
      for (const x of [x0, x1]) { m.face([[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]]); for (const y of [y0, y1]) m.line([x, y, z0], [x, y, z1], weight); }
      m.face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]);
    },
    /** Lines on a wall that faces +z. */
    grid(x0, x1, nx, y0, y1, ny, z, weight = 0.5) {
      for (let i = 0; i <= nx; i++) m.line([mix(x0, x1, i / nx), y0, z], [mix(x0, x1, i / nx), y1, z], weight);
      for (let i = 0; i <= ny; i++) m.line([x0, mix(y0, y1, i / ny), z], [x1, mix(y0, y1, i / ny), z], weight);
    },
  };
  return m;
}
