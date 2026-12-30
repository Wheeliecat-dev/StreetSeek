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
  };
  return m;
}
