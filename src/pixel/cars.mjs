// Cars that fit the country. Every model is one outline seen from the side: [metres from the front, height, 1 when glass starts here].
import { BOLD, INK } from './gfx.mjs';
import { plain, texture } from './common.mjs';
import { GLASS } from './parts.mjs';

const SHINE = '#6d93b3', TYRE = '#191224', TRIM = '#34323f';
const M = {
  // Europe today
  hatch: { L: 4.1, W: 1.75, H: 1.5, p: [[0, 0.72], [0.2, 0.84], [1.05, 0.97, 1], [1.85, 1.46], [3.15, 1.5, 1], [3.85, 1.08], [4.1, 0.98]], win: [[1.3, 0.98], [1.93, 1.38], [3.1, 1.4], [3.55, 1.02]], bars: [2.45], wheels: [0.78, 3.28], r: 0.33 },
  city: { L: 3.5, W: 1.62, H: 1.52, p: [[0, 0.76], [0.2, 0.9], [0.72, 1, 1], [1.4, 1.48], [2.85, 1.5, 1], [3.35, 1.06], [3.5, 0.98]], win: [[0.98, 1], [1.5, 1.38], [2.75, 1.4], [3.1, 1.04]], bars: [2.15], wheels: [0.62, 2.88], r: 0.31 },
  estate: { L: 4.7, W: 1.8, H: 1.48, p: [[0, 0.7], [0.2, 0.82], [1.25, 0.95, 1], [2.05, 1.44], [4.05, 1.47, 1], [4.55, 1.02], [4.7, 0.96]], win: [[1.5, 0.97], [2.12, 1.36], [4, 1.38], [4.3, 1.02]], bars: [2.65, 3.45], wheels: [0.86, 3.72], r: 0.34, rails: 1 },
  electric: { L: 4.7, W: 1.85, H: 1.46, p: [[0, 0.66], [0.25, 0.8], [1.1, 0.93, 1], [2.05, 1.42], [2.9, 1.45, 1], [4.2, 1.06], [4.7, 0.98]], win: [[1.42, 0.96], [2.12, 1.35], [2.9, 1.37], [3.85, 1.04]], bars: [2.6], wheels: [0.86, 3.78], r: 0.36, smooth: 1 },
  crossover: { L: 4.4, W: 1.82, H: 1.68, p: [[0, 0.88], [0.18, 1], [1.1, 1.1, 1], [1.8, 1.62], [3.5, 1.67, 1], [4.1, 1.18], [4.4, 1.08]], win: [[1.32, 1.12], [1.9, 1.54], [3.45, 1.56], [3.85, 1.16]], bars: [2.55], wheels: [0.84, 3.5], r: 0.37, clad: 1 },
  van: { L: 5.2, W: 1.95, H: 2.05, p: [[0, 0.95], [0.2, 1.08], [0.75, 1.2, 1], [1.45, 1.98], [5.05, 2.03], [5.2, 1.95]], win: [[1, 1.18], [1.52, 1.76], [2.15, 1.78], [2.15, 1.18]], bars: [], wheels: [0.86, 4.18], r: 0.35, boxy: 1 },
  // London taxi
  cab: { L: 4.6, W: 1.8, H: 1.78, p: [[0, 0.86], [0.15, 1.02], [1.25, 1.12, 1], [1.7, 1.74], [3.6, 1.76, 1], [4.2, 1.16], [4.6, 1.02]], win: [[1.45, 1.12], [1.82, 1.64], [3.5, 1.64], [3.8, 1.16]], bars: [2.55], wheels: [0.8, 3.6], r: 0.34, round: 1, sign: 'TAXI' },
  // North America
  pickup: { L: 5.8, W: 2, H: 1.92, p: [[0, 1.08], [0.12, 1.2], [1.5, 1.26, 1], [2.05, 1.88], [3.75, 1.9, 1], [3.95, 1.26], [5.8, 1.24]], win: [[1.72, 1.28], [2.18, 1.78], [3.6, 1.8], [3.7, 1.28]], bars: [2.85], wheels: [1, 4.7], r: 0.43, chrome: 1, tall: 1, bed: 4 },
  suv: { L: 5.3, W: 2, H: 1.9, p: [[0, 1.02], [0.12, 1.16], [1.4, 1.22, 1], [2, 1.85], [4.85, 1.88, 1], [5.15, 1.24], [5.3, 1.12]], win: [[1.62, 1.24], [2.14, 1.76], [4.75, 1.78], [4.9, 1.24]], bars: [2.9, 3.9], wheels: [0.98, 4.2], r: 0.42, chrome: 1, tall: 1, rails: 1 },
  sedan: { L: 4.95, W: 1.88, H: 1.46, p: [[0, 0.72], [0.2, 0.84], [1.4, 0.96, 1], [2.2, 1.42], [3.35, 1.44, 1], [4.2, 1.06], [4.95, 1]], win: [[1.7, 0.98], [2.28, 1.34], [3.3, 1.36], [3.8, 1.05]], bars: [2.75], wheels: [0.94, 3.86], r: 0.35, chrome: 1 },
  coupe: { L: 4.8, W: 1.92, H: 1.36, p: [[0, 0.8], [0.15, 0.9], [1.75, 0.96, 1], [2.45, 1.33], [3.1, 1.34, 1], [4.05, 1.04], [4.8, 1.02]], win: [[2.02, 0.98], [2.52, 1.26], [3.05, 1.27], [3.5, 1.02]], bars: [], wheels: [0.96, 3.76], r: 0.38, stripes: 1 },
};
const slant = (s, x, y, w, h, c = SHINE) => s.poly([[x, y], [x + w * 0.6, y], [x, y + h * 0.8]], c);
/** A car in a colour C with a darker shade D. sign: a lit sign on the roof. */
export function make(model, C, D, { sign, stripes } = {}) {
  const m = M[model], { L, W, H, p, r } = m, low = 0.24, lights = m.tall ? 0.86 : p[0][1] - 0.06, back = p[p.length - 1][1], tint = m.tall || m.smooth ? '#2b3a4c' : GLASS;
  const side = texture(L, H, 40, (s) => { const y = (v) => H - v;
    s.poly([...p.map(([d, v]) => [d, y(v)]), [L, y(low + 0.1)], [L - 0.1, y(low)], [0.1, y(low)], [0, y(low + 0.1)]], C);
    if (m.bed) s.rect(m.bed, y(1.24), L - m.bed, 0.05, TRIM);
    s.rect(0.08, y(0.5), L - 0.16, 0.26, m.clad || m.boxy ? TRIM : D); s.rect(0.1, y(0.3), L - 0.2, 0.06, TRIM); s.rect(0.5, y(p[2][1] - 0.13), L - 0.9, 0.03, D);
    s.poly(m.win.map(([d, v]) => [d, y(v)]), tint); const [a, b, c] = m.win; s.poly([[a[0] + 0.05, y(a[1])], [b[0], y(b[1])], [Math.min(b[0] + 0.55, c[0]), y(b[1])], [a[0] + 0.45, y(a[1])]], SHINE);
    for (const x of m.bars) s.rect(x - 0.04, y(H), 0.08, H - a[1] + 0.02, C);
    for (const x of [a[0] + 0.1, ...m.bars]) { s.rect(x, y(a[1] - 0.02), 0.025, a[1] - 0.48, D); s.rect(x + 0.12, y(a[1] - 0.14), 0.2, 0.045, m.chrome ? '#eceaf0' : D); }
    if (m.boxy) s.rect(2.2, y(1.9), 0.03, 1.35, D); if (m.rails) s.rect(b[0] + 0.1, y(H), c[0] - b[0], 0.045, TRIM); if (m.chrome) s.rect(0.4, y(0.56), L - 0.8, 0.04, '#d3ced8');
    s.rect(a[0] - 0.02, y(a[1] + 0.12), 0.2, 0.13, D); // mirror
    s.poly([[0, y(lights + 0.05)], [0.42, y(lights + 0.1)], [0.3, y(lights - 0.08)], [0, y(lights - 0.1)]], '#f4f8ff'); s.rect(L - 0.24, y(back - 0.05), 0.24, 0.14, '#e4323c');
    for (const x of m.wheels) { s.ell(x, y(r + 0.03), r + 0.07, r + 0.07, m.clad ? TRIM : D); s.ell(x, y(r), r, r, TYRE); s.ell(x, y(r), r * 0.68, r * 0.68, '#b9bcc8'); s.ell(x, y(r), r * 0.5, r * 0.5, '#6d6b7a'); for (let k = 0; k < 5; k++) { const q = k * 1.257; s.line(x, y(r), x + Math.cos(q) * r * 0.62, y(r) + Math.sin(q) * r * 0.62, 0.05, '#d8dae2'); } }
  });
  const end = (front) => texture(W, H, 40, (s) => { const y = (v) => H - v, top = front ? p[0][1] : back;
    for (const x of [0.12, W - 0.36]) s.rect(x, y(0.32), 0.24, 0.32, TYRE); s.rrect(0, y(top), W, top - low, 0.08, C); s.rect(0, y(0.46), W, 0.22, m.clad || m.boxy || m.tall ? TRIM : D);
    if (m.chrome && m.tall) s.rect(0, y(0.6), W, 0.16, '#d3ced8');
    if (front) {
      if (m.smooth) s.rect(0.3, y(0.4), W - 0.6, 0.1, TRIM); else if (m.tall) { s.rect(0.36, y(top - 0.06), W - 0.72, 0.38, '#d3ced8'); for (let i = 0; i < 4; i++) s.rect(0.4, y(top - 0.09) + i * 0.09, W - 0.8, 0.05, TRIM); } else { s.rect(0.42, y(top - 0.05), W - 0.84, 0.14, TRIM); s.rect(0.32, y(0.44), W - 0.64, 0.14, TRIM); }
      for (const x of [0.05, W - 0.4]) if (m.round) { s.ell(x + 0.18, y(lights - 0.02), 0.14, 0.14, '#d3ced8'); s.ell(x + 0.18, y(lights - 0.02), 0.11, 0.11, '#fffbe0'); } else { s.rect(x, y(lights + 0.02), 0.35, m.tall ? 0.22 : 0.13, '#f4f8ff'); s.rect(x, y(lights + 0.02), 0.35, 0.04, '#ffffff'); }
      if (m.round) { s.rect(W / 2 - 0.3, y(top - 0.02), 0.6, 0.32, '#d3ced8'); for (let i = 0; i < 6; i++) s.rect(W / 2 - 0.26 + i * 0.09, y(top - 0.05), 0.05, 0.26, TRIM); }
    } else {
      if (m.boxy) { for (const x of [0.2, W / 2 + 0.06]) { s.rect(x, y(1.8), W / 2 - 0.26, 0.6, tint); slant(s, x, y(1.8), W / 2 - 0.26, 0.6); } s.rect(W / 2 - 0.015, y(top), 0.03, top - low, D); s.rect(W / 2 + 0.08, y(1), 0.16, 0.05, D); }
      if (m.smooth || model === 'coupe' || model === 'electric') s.rect(0.06, y(back - 0.07), W - 0.12, model === 'coupe' ? 0.14 : 0.08, '#e4323c'); else for (const x of [0.04, W - (m.tall ? 0.26 : 0.4)]) { s.rect(x, y(back - 0.06), m.tall ? 0.22 : 0.36, m.tall ? 0.42 : 0.17, '#e4323c'); s.rect(x, y(back - 0.12), m.tall ? 0.22 : 0.16, 0.05, '#ff9d8c'); }
      if (m.bed) s.rect(W / 2 - 0.2, y(1.1), 0.4, 0.06, TRIM); s.rect(W / 2 - 0.56, y(0.74), 1.12, 0.05, D);
    }
  });
  const top = plain(C), name = sign ?? m.sign;
  return { side, front: end(true), rear: end(false), top, glass: plain(tint), bed: m.bed && plain(TRIM), shape: m, stripe: stripes && plain(stripes), sign: name && texture(0.9, 0.28, 44, (s, w, h) => { s.rect(0, 0, w, h, INK); s.rect(0.03, 0.03, w - 0.06, h - 0.06, '#ffce3a'); s.text(BOLD, name, w / 2, 0.04, INK, 1 / 44, 0.5); }) };
}
/** Paints for a street: the same few colours that most real cars have. */
export const PAINT = { white: ['#eef0f3', '#c5c8d2'], grey: ['#8f95a3', '#737987'], silver: ['#c3c8d0', '#a1a6b2'], black: ['#3a3b47', '#282935'], blue: ['#3d6596', '#2c4c74'], red: ['#b83a42', '#8e2a34'], green: ['#4f7468', '#3b5a50'], teal: ['#3f8f9f', '#2f707f'], sand: ['#d0c2a6', '#afa188'], orange: ['#d9793a', '#b05e2a'], yellow: ['#f0c23c', '#c99a22'], mint: ['#a9d0c0', '#86ae9e'] };
export const cars = (list) => list.map(([model, colour, extra]) => make(model, ...PAINT[colour], extra));
