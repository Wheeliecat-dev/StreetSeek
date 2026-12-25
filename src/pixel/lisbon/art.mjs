// All pictures of the Lisbon street, drawn in code. Sizes are in metres; ppm is pixels per metre.
import { BOLD, INK, Surf, THIN, clamp, rnd, textWidth } from '../gfx.mjs';

import { plain, texture } from '../common.mjs';

const PPM = 22, px = 1 / PPM;
function windowAt(s, x, y, w, h, { shutters, pots, lit }) {
  const frame = '#fff8ea';
  s.rect(x - 0.16, y - 0.16, w + 0.32, h + 0.3, frame); s.rect(x - 0.16, y + h + 0.1, w + 0.32, px * 2, '#b9a58c');
  s.rect(x, y, w, h, lit ? '#f7c766' : '#3c5a80'); s.poly([[x, y], [x + w, y], [x, y + h * 0.75]], lit ? '#ffe09a' : '#5d83a8');
  s.rect(x + w / 2 - px, y, px * 2, h, frame); s.rect(x, y + h * 0.35, w, px * 2, frame);
  if (shutters) for (const sx of [x - 0.55, x + w + 0.18]) { s.rect(sx, y - 0.05, 0.38, h + 0.1, shutters[0]); for (let i = 0; i < h / 0.18; i++) s.rect(sx + px, y + i * 0.18, 0.38 - 2 * px, px, shutters[1]); }
  if (pots) for (let i = 0; i < 3; i++) { const cx = x - 0.05 + i * (w / 2.2); s.ell(cx + 0.1, y + h - 0.12, 0.2, 0.18, '#4c9b57'); s.rect(cx, y + h - 0.22, px * 2, px * 2, i % 2 ? '#ff6f7d' : '#ffd45e'); s.rect(cx + 0.15, y + h - 0.1, px * 2, px * 2, '#ff6f7d'); s.rect(cx, y + h, 0.22, 0.16, '#c5613b'); }
}
export const FLOOR = 3.1, GROUND = 4;
export const heightOf = (o) => GROUND + (o.floors ?? 2) * FLOOR + 0.5;
/** Where the upper windows are: the middle of each one, and the height of its foot above the street. */
export const windowsOf = (w, o) => Array.from({ length: o.windows ?? 3 }, (_, i) => (w / (o.windows ?? 3)) * (i + 0.5));
export const sill = (f) => GROUND + f * FLOOR + 0.55;

export function facade(w, o) {
  const h = heightOf(o);
  return texture(w, h, PPM, (s) => {
    s.rect(0, 0, w, h, o.wall);
    if (o.tiles) for (let y = 0; y < h / 0.5; y++) for (let x = 0; x < w / 0.5; x++) {
      const X = x * 0.5, Y = y * 0.5;
      s.rect(X, Y, 0.5, 0.5, o.tiles[0]); s.poly([[X + 0.25, Y + 0.06], [X + 0.44, Y + 0.25], [X + 0.25, Y + 0.44], [X + 0.06, Y + 0.25]], o.tiles[1]);
      s.rect(X + 0.2, Y + 0.2, 0.1, 0.1, o.tiles[0]); s.rect(X, Y, px, px * 2, o.tiles[1]); s.rect(X, Y, px * 2, px, o.tiles[1]);
    } else for (let i = 0; i < w * h * 0.8; i++) s.rect(rnd(i + w * 7) * w, rnd(i + 300 + h) * h, 0.2 + rnd(i) * 0.3, px, o.low);
    s.rect(0, 0, w, 0.3, '#fff4e0'); s.rect(0, 0.28, w, px * 2, '#b9a58c');
    s.rect(0, 0, 0.22, h, '#f3e4cb'); s.rect(w - 0.22, 0, 0.22, h, '#d8c4a6');
    for (let f = 0; f < (o.floors ?? 2); f++) windowsOf(w, o).forEach((c, i) => windowAt(s, c - 0.45, h - sill(f) - 1.75, 0.9, 1.75, { shutters: o.shutters, pots: o.pots && f !== o.balcony && (i + f) % 2 === 0, lit: rnd(f * 7 + i * 3 + w) > 0.86 }));
    s.rect(0, h - 0.7, w, 0.7, '#c9b797'); s.rect(0, h - 0.7, w, px * 2, '#e8d9bd');
    if (o.shop) return pastryShop(s, w, h);
    if (o.arch) { // the street goes on under this house
      s.ell(w / 2, h - 4.6, 2.6, 2.2, '#f3e4cb'); s.rect(w / 2 - 2.6, h - 4.6, 5.2, 4.6, '#f3e4cb');
      s.ell(w / 2, h - 4.5, 2.2, 1.9, '#2f2a55'); s.rect(w / 2 - 2.2, h - 4.5, 4.4, 4.5, '#2f2a55');
      s.ell(w / 2, h - 3.4, 1.3, 1.2, '#dff1f3'); s.rect(w / 2 - 1.3, h - 3.4, 2.6, 2.6, '#dff1f3'); s.rect(w / 2 - 1.3, h - 2.2, 0.7, 1.4, '#f4a7a0'); s.rect(w / 2 + 0.7, h - 2.5, 0.6, 1.7, '#ffd983'); s.poly([[w / 2 - 1.3, h - 0.8], [w / 2 + 1.3, h - 0.8], [w / 2 + 2.2, h], [w / 2 - 2.2, h]], '#8b7f96');
      return;
    }
    const dx = w * (o.door ?? 0.5) - 0.6, dc = o.doors ?? ['#2f7d5b', '#23624a'];
    s.ell(dx + 0.6, h - 2.4, 0.78, 0.7, '#f3e4cb'); s.rect(dx - 0.18, h - 2.4, 1.56, 2.4, '#f3e4cb'); s.ell(dx + 0.6, h - 2.35, 0.58, 0.55, '#3c5a80'); s.rect(dx, h - 2.3, 1.2, 2.3, dc[0]);
    s.rect(dx + 0.58, h - 2.3, px, 2.3, INK); for (const x of [0.12, 0.74]) { s.rect(dx + x, h - 2.1, 0.34, 0.8, dc[1]); s.rect(dx + x, h - 1.05, 0.34, 0.75, dc[1]); } s.rect(dx + 0.5, h - 1.15, px * 2, px * 3, '#ffd45e');
    for (let x = 0.9; x < w - 1.6; x += 2.4) if (Math.abs(x + 0.45 - dx - 0.6) > 1.7 && !(o.keep && x + 1.4 > o.keep[0] && x - 0.6 < o.keep[1])) windowAt(s, x, h - 2.75, 0.95, 1.4, { shutters: o.shutters, pots: o.pots });
  });
}
function pastryShop(s, w, h) {
  s.rect(0.3, h - 3.3, w - 0.6, 3.3, '#24583f'); s.rect(0.3, h - 3.3, w - 0.6, 0.1, '#3a8560');
  s.rect(0.7, h - 2.55, 4.6, 1.75, '#f7c766'); s.rect(0.7, h - 2.55, 4.6, 0.5, '#ffe09a');
  for (const y of [h - 1.72, h - 1.08]) { s.rect(0.7, y, 4.6, 0.08, '#8a5a34'); for (let i = 0; i < 9; i++) { const x = 1 + i * 0.5; s.rect(x - 0.17, y - 0.16, 0.36, 0.16, '#d9822f'); s.rect(x - 0.12, y - 0.24, 0.26, 0.1, '#ffd45e'); s.rect(x - 0.03, y - 0.22, 0.09, 0.05, '#8a4a1f'); } }
  s.rect(2.95, h - 2.55, 0.1, 1.75, '#24583f'); s.rect(0.7, h - 0.8, 4.6, 0.12, '#3a8560');
  s.rect(6, h - 2.6, 1.5, 2.6, '#173c2b'); s.rect(6.15, h - 2.45, 1.2, 1.6, '#f7c766'); s.poly([[6.15, h - 2.45], [7.1, h - 2.45], [6.15, h - 1.4]], '#ffe09a'); s.rect(6.4, h - 2.2, 0.75, 0.35, '#fff8ea'); s.rect(7.25, h - 1.3, px * 2, 0.25, '#ffd45e');
  s.rect(8, h - 2.2, 0.7, 1.1, '#fff8ea'); for (let i = 0; i < 5; i++) s.rect(8.1, h - 2.05 + i * 0.18, 0.5 - (i % 2) * 0.15, px, '#6b4a3a');
}
export function church(w, h) {
  return texture(w, h, 20, (s) => {
    const m = w / 2;
    for (const x of [0.2, w - 3.4]) { s.rect(x, 2.4, 3.2, h, '#fbf4e6'); s.rect(x, 2.4, 0.25, h, '#d9c9b0'); s.rect(x + 2.95, 2.4, 0.25, h, '#d9c9b0'); s.ell(x + 1.6, 2.4, 1.5, 1.5, '#d9683f'); s.rect(x - 0.1, 2.4, 3.4, 0.3, '#ffffff'); s.rect(x + 1.5, 0, 0.2, 1.1, INK); s.rect(x + 1.25, 0.35, 0.7, 0.2, INK); s.ell(x + 1.6, 4.4, 0.6, 0.7, '#3c3a66'); s.rect(x + 1, 4.4, 1.2, 1.5, '#3c3a66'); s.ell(x + 1.6, 5, 0.35, 0.4, '#ffc145'); }
    s.rect(3.2, 5, w - 6.4, h, '#fbf4e6'); s.poly([[3.2, 5.2], [m, 2.4], [w - 3.2, 5.2]], '#fbf4e6'); s.poly([[3.2, 5.2], [m, 2.4], [w - 3.2, 5.2], [w - 3.2, 5.5], [m, 2.8], [3.2, 5.5]], '#d9c9b0');
    s.ell(m, 7, 1.1, 1.1, '#d9c9b0'); s.ell(m, 7, 0.85, 0.85, '#4f86cf'); s.rect(m - 0.05, 6.1, 0.1, 1.8, '#eef4ff'); s.rect(m - 0.9, 6.95, 1.8, 0.1, '#eef4ff');
    s.rect(0.2, 9.2, w - 0.4, 0.25, '#d9c9b0');
    for (const x of [1.8, w - 1.8, m - 3, m + 3]) { s.rect(x - 0.65, 10.3, 1.3, 2.3, '#4f86cf'); s.rect(x - 0.5, 10.45, 1, 2, '#eef4ff'); s.ell(x, 11.1, 0.28, 0.3, '#4f86cf'); s.rect(x - 0.25, 11.4, 0.5, 0.8, '#4f86cf'); }
    s.ell(m, h - 3, 1.5, 1.4, '#d9c9b0'); s.rect(m - 1.5, h - 3, 3, 3, '#d9c9b0'); s.ell(m, h - 3, 1.2, 1.1, '#8a4a2f'); s.rect(m - 1.2, h - 3, 2.4, 3, '#8a4a2f'); s.rect(m - 0.04, h - 4, 0.08, 4, INK); for (const x of [-0.95, 0.25]) for (const y of [2.7, 1.3]) s.rect(m + x, h - y, 0.7, 1, '#6d3724');
    s.rect(0, h - 0.7, m - 1.6, 0.7, '#c9b797'); s.rect(m + 1.6, h - 0.7, m, 0.7, '#c9b797');
  });
}
export const wallTexture = (wall, low) => texture(4, 4, 16, (s) => { s.rect(0, 0, 4, 4, wall); for (let i = 0; i < 14; i++) s.rect(rnd(i + 5) * 4, rnd(i + 31) * 4, 0.3, 1 / 16, low); });
export const roof = texture(2.4, 2.4, 20, (s) => { s.rect(0, 0, 2.4, 2.4, '#d9683f'); for (let y = 0; y < 6; y++) for (let x = 0; x < 10; x++) { s.rect(x * 0.24, y * 0.4, 0.1, 0.4, '#b94f32'); s.rect(x * 0.24 + 0.14, y * 0.4, 0.05, 0.4, '#f08c58'); s.rect(x * 0.24, y * 0.4, 0.24, 0.05, '#a8452c'); } });
export const railing = texture(1.8, 0.95, 24, (s) => { s.rect(0, 0, 1.8, 0.08, '#2a2438'); s.rect(0, 0.82, 1.8, 0.06, '#2a2438'); for (let i = 0; i <= 10; i++) s.rect(i * 0.175, 0, 0.045, 0.95, '#2a2438'); for (let i = 0; i < 5; i++) s.ring(0.27 + i * 0.35, 0.45, 0.13, 0.05, '#2a2438'); });

export const awning = texture(5.4, 1.2, 24, (s, w) => { for (let i = 0; i < 12; i++) s.rect((i * w) / 12, 0, w / 12, 1.2, i % 2 ? '#fff4e0' : '#e4525c'); });
export const valance = texture(5.4, 0.35, 24, (s, w) => { for (let i = 0; i < 12; i++) { const c = i % 2 ? '#e6d8c0' : '#c23f4b'; s.rect((i * w) / 12, 0, w / 12, 0.18, c); s.ell((i * w) / 12 + w / 24, 0.18, w / 24, 0.16, c); } });
export const board = texture(6.2, 0.95, 40, (s, w, h) => { s.rect(0, 0, w, h, '#f2b84a'); s.rect(0.06, 0.06, w - 0.12, h - 0.12, '#173c2b'); s.text(BOLD, 'PASTELARIA', w / 2 + 0.02, 0.13, '#0c2219', 3 / 40, 0.5); s.text(BOLD, 'PASTELARIA', w / 2, 0.09, '#ffe09a', 3 / 40, 0.5); });
export const streetSign = texture(2.05, 1.05, 80, (s, w, h) => {
  s.rect(0, 0, w, h, '#1f4c9a'); s.rect(0.04, 0.04, w - 0.08, h - 0.08, '#eef4ff'); s.rect(0.09, 0.09, w - 0.18, h - 0.18, '#2f66bd'); s.rect(0.115, 0.115, w - 0.23, h - 0.23, '#f8fbff');
  for (let x = 0.2; x < w; x += 0.35) s.rect(x, 0, 1 / 80, h, '#c9d8f2'); for (let y = 0.17; y < h; y += 0.35) s.rect(0, y, w, 1 / 80, '#c9d8f2');
  for (const [x, y] of [[0.19, 0.19], [w - 0.19, 0.19], [0.19, h - 0.19], [w - 0.19, h - 0.19]]) { s.ell(x, y, 0.06, 0.06, '#f2b84a'); s.ell(x, y, 0.025, 0.025, '#1f4c9a'); }
  s.text(BOLD, 'RUA DE', w / 2, 0.2, '#1a3f86', 2 / 80, 0.5); s.text(BOLD, 'SAO BENTO', w / 2, 0.625, '#1a3f86', 2 / 80, 0.5);
  const u = 2 / 80, ax = w / 2 - textWidth(BOLD, 'SAO BENTO', u) / 2 + 7 * u; for (const [x, y] of [[0, 1], [1, 0], [2, 0], [3, 1], [4, 1], [5, 0]]) s.rect(ax + x * u, 0.535 + y * u, u, u, '#1a3f86');
});
export const cafeBoard = texture(1.8, 0.7, 40, (s, w, h) => { s.rect(0, 0, w, h, '#8a4a2f'); s.rect(0.06, 0.06, w - 0.12, h - 0.12, '#fff4e0'); s.text(BOLD, 'CAFÉ', w / 2, 0.14, '#b23646', 2 / 40, 0.5); });
export const menu = texture(0.8, 1.15, 90, (s, w, h) => { s.rect(0, 0, w, h, '#8a5a34'); s.rect(0.05, 0.05, w - 0.1, h - 0.2, '#263b3a'); s.text(THIN, 'HOJE', w / 2, 0.13, '#ffc145', 1 / 90, 0.5); s.text(THIN, 'SARDINHAS', w / 2, 0.3, '#f5f1ff', 1 / 90, 0.5); s.text(THIN, 'ASSADAS', w / 2, 0.41, '#f5f1ff', 1 / 90, 0.5); s.text(THIN, '9€', w / 2, 0.54, '#8fe3cb', 1 / 90, 0.5); s.ell(0.38, 0.8, 0.2, 0.07, '#a9c3d6'); s.poly([[0.55, 0.8], [0.68, 0.72], [0.68, 0.88]], '#a9c3d6'); s.rect(0.25, 0.77, 0.03, 0.03, INK); });
export const lantern = texture(0.9, 1.2, 30, (s) => { s.rect(0, 0.1, 0.9, 0.07, INK); s.line(0.5, 0.5, 0.88, 0.12, 0.05, INK); s.poly([[0.1, 0.35], [0.6, 0.35], [0.5, 1], [0.2, 1]], '#ffe09a'); s.rect(0.06, 0.28, 0.58, 0.09, INK); s.rect(0.18, 0.98, 0.34, 0.07, INK); s.rect(0.33, 0.35, 0.05, 0.64, INK); });

export const tramFront = texture(2.4, 4.3, 40, (s, w) => {
  const y = 0.9;
  s.line(1.2, y, 1.5, 0, 0.05, INK); s.rrect(0.1, y, w - 0.2, 0.4, 0.15, '#c9b797'); s.rect(0.15, y + 0.25, w - 0.3, 0.12, '#8d7a62');
  s.rect(0, y + 0.35, w, 1.5, '#fff4e0'); s.rrect(0.72, y + 0.02, 0.96, 0.4, 0.06, INK); s.text(BOLD, '28', 1.21, y + 0.1, '#ffc145', 1 / 40, 0.5);
  for (const [x, ww] of [[0.2, 0.5], [0.8, 0.8], [1.7, 0.5]]) { s.rect(x - 0.04, y + 0.5, ww + 0.08, 1.12, '#a8432f'); s.rect(x, y + 0.54, ww, 1.04, '#355476'); s.poly([[x, y + 0.54], [x + ww * 0.8, y + 0.54], [x, y + 1.3]], '#6f9bc0'); }
  s.ell(1.2, y + 1.24, 0.13, 0.14, '#f0bd93'); s.rect(1.05, y + 1.36, 0.3, 0.22, '#27407a'); s.rect(1.06, y + 1.08, 0.28, 0.08, '#27407a');
  s.rect(0, y + 1.8, w, 1.2, '#ffc52e'); s.rect(0, y + 1.8, w, 0.09, '#ffe07a'); s.rect(0, y + 2.75, w, 0.28, '#d9952a'); s.rect(0, y + 1.93, w, 0.05, '#a8432f');
  s.ell(1.2, y + 2.33, 0.24, 0.24, '#8d6a1e'); s.ell(1.2, y + 2.33, 0.19, 0.19, '#fffbe0'); s.ell(0.35, y + 2.5, 0.08, 0.08, '#e4525c'); s.ell(2.05, y + 2.5, 0.08, 0.08, '#e4525c');
  s.rect(0.2, y + 3.02, w - 0.4, 0.22, '#2a2438'); s.rect(0.65, y + 2.95, 1.1, 0.13, '#4a4060'); s.rect(0.35, y + 3.2, 0.2, 0.2, '#191224'); s.rect(w - 0.55, y + 3.2, 0.2, 0.2, '#191224');
});
export const tramSide = texture(8.6, 3.4, PPM, (s, w) => {
  s.rect(0, 0, w, 0.4, '#c9b797'); s.rect(0, 0.33, w, 1.5, '#fff4e0');
  for (let i = 0; i < 7; i++) { const x = 0.35 + i * 1.17; s.rect(x - 0.05, 0.5, 0.95, 1.1, '#a8432f'); s.rect(x, 0.55, 0.85, 1, '#355476'); s.poly([[x, 0.55], [x + 0.7, 0.55], [x, 1.2]], '#6f9bc0'); if (i % 2) s.ell(x + 0.45, 1.3, 0.16, 0.2, i === 3 ? '#8a5230' : '#f0bd93'); }
  s.rect(0, 1.8, w, 1.2, '#ffc52e'); s.rect(0, 1.8, w, 0.09, '#ffe07a'); s.rect(0, 1.95, w, 0.05, '#a8432f'); s.rect(0, 2.75, w, 0.28, '#d9952a');
  s.rect(0.3, 3, w - 0.6, 0.22, '#2a2438'); for (const x of [2.4, 3.6, 5, 6.2]) s.ell(x, 3.12, 0.28, 0.28, '#191224');
});

const CAR = '#5cc8e0', CARL = '#3c9ab8';
export const carSide = texture(3.6, 1.5, 40, (s) => { // the front is on the right
  s.poly([[0, 0.3], [0.12, 0], [2.1, 0], [2.6, 0.55], [3.6, 0.6], [3.6, 1.2], [0, 1.2]], CAR); s.rect(0, 0.85, 3.6, 0.35, CARL); s.rect(0, 0.6, 3.6, 0.04, '#a5e4f0');
  s.poly([[0.22, 0.12], [1.02, 0.12], [1.02, 0.52], [0.16, 0.52]], '#2e4a6b'); s.poly([[1.12, 0.12], [2.02, 0.12], [2.36, 0.52], [1.12, 0.52]], '#2e4a6b'); s.poly([[1.12, 0.12], [1.7, 0.12], [1.3, 0.52], [1.12, 0.52]], '#5d83a8');
  s.rect(1.06, 0.55, 0.02, 0.6, CARL); s.rect(2.4, 0.6, 0.02, 0.55, CARL); s.rect(1.2, 0.7, 0.2, 0.04, '#e8f6fa'); s.rect(0, 1.12, 3.6, 0.1, '#4a4060');
  for (const x of [0.72, 2.92]) { s.ell(x, 1.18, 0.38, 0.38, CARL); s.ell(x, 1.2, 0.31, 0.31, '#191224'); s.ell(x, 1.2, 0.15, 0.15, '#c2bbc8'); }
});
const carEnd = (rear) => texture(1.6, 1.5, 40, (s, w) => {
  s.rect(0.28, 1.2, 0.25, 0.3, '#191224'); s.rect(w - 0.53, 1.2, 0.25, 0.3, '#191224');
  if (rear) { s.poly([[0, 0.4], [0.12, 0], [w - 0.12, 0], [w, 0.4]], CAR); s.poly([[0.16, 0.42], [0.24, 0.12], [w - 0.24, 0.12], [w - 0.16, 0.42]], '#2e4a6b'); s.poly([[0.24, 0.12], [0.8, 0.12], [0.5, 0.42], [0.16, 0.42]], '#5d83a8'); s.rect(0, 0.4, w, 0.8, CAR); s.rect(0.05, 0.6, 0.18, 0.3, '#e4525c'); s.rect(w - 0.23, 0.6, 0.18, 0.3, '#e4525c'); }
  else { s.rect(0, 0.6, w, 0.6, CAR); s.rect(0.4, 0.72, 0.8, 0.22, '#4a4060'); s.ell(0.22, 0.82, 0.14, 0.14, '#fff3a8'); s.ell(w - 0.22, 0.82, 0.14, 0.14, '#fff3a8'); }
  s.rect(0, 1.05, w, 0.2, '#4a4060');
});
export const carRear = carEnd(true), carFront = carEnd(false), carTop = plain(CAR), carGlass = plain('#2e4a6b');
// Until 2020: blue strip with P, and a yellow strip with year above month.
export const plate = texture(1, 0.21, 88, (s) => {
  const u = 1 / 88; s.rect(0, 0, 1, 0.21, INK); s.rect(u, u, 86 * u, 16 * u, '#ffffff'); s.rect(u, u, 9 * u, 16 * u, '#2450a8'); s.text(THIN, 'P', 3 * u, 9 * u, '#ffffff', u); for (const [x, y] of [[5, 2], [3, 3], [7, 3], [3, 5], [7, 5], [5, 6]]) s.rect(x * u, y * u, u, u, '#ffd45e');
  s.rect(74 * u, u, 13 * u, 16 * u, '#ffc52e'); s.text(THIN, '14', 75 * u, 1 * u, INK, u); s.text(THIN, '08', 75 * u, 10 * u, INK, u);
  const t = '36-SB-28'; [...t].forEach((c, i) => c === '-' ? s.rect((13 + i * 7.4) * u, 8 * u, 4 * u, 2 * u, INK) : s.text(BOLD, c, (12 + i * 7.4) * u, 4 * u, INK, u));
});
export const postBox = texture(1.8, 1.45, 60, (s, w) => { // the whole way round, with the front in the middle
  s.rect(0, 0, w, 1.45, '#d8343f'); for (let i = 0; i < 9; i++) s.rect(i * 0.225, 0, 0.03, 1.45, '#bd2935'); s.rect(0, 0, w, 0.08, '#f0616a'); s.rect(0, 1.25, w, 0.2, '#8a1f2a'); s.rect(0, 0.22, w, 0.04, '#8a1f2a');
  s.rect(0.65, 0.12, 0.5, 0.06, INK); s.rect(0.5, 0.34, 0.8, 0.2, '#fff4e0'); s.text(THIN, 'CORREIO', 0.91, 0.39, '#b1202c', 1 / 60, 0.5); s.rect(0.68, 0.64, 0.44, 0.55, '#bd2935'); s.rect(0.71, 0.67, 0.38, 0.49, '#d8343f'); s.rect(0.78, 0.74, 0.24, 0.2, '#fff4e0'); for (let i = 0; i < 3; i++) s.rect(0.81, 0.78 + i * 0.05, 0.18, 0.017, '#6b4a3a');
});
export const postTop = plain('#e84a54');

const CH = 26;
const cobbles = (s, x0, y0, w, h) => { s.rect(x0, y0, w, h, '#a79bab'); for (let j = 0; j < h * 6; j++) for (let i = 0; i < w * 4 + 1; i++) { const x = x0 + i / 4 + (j % 2) / 8, y = y0 + j / 6; s.rect(x - 0.12, y, 0.22, 0.14, ['#b5a9b6', '#a79bab', '#9a8ea3', '#beb3bd'][Math.floor(rnd(i * 3 + j * 17) * 4)]); s.rect(x - 0.12, y + 0.12, 0.22, 0.04, '#8b7f96'); } };
export const road = texture(7.2, 6, CH, (s, w, h) => { cobbles(s, 0, 0, w, h); for (const x of [-1.7, 1.7]) for (const e of [-0.45, 0.45]) { s.rect(w / 2 + x + e - 0.09, 0, 0.18, h, '#7d7189'); s.rect(w / 2 + x + e - 0.04, 0, 0.08, h, '#e6e0ea'); } });
export const pavement = texture(2.4, 6, CH, (s, w, h) => {
  s.rect(0, 0, w, h, '#f4ecdf'); for (let j = 0; j < h * 7; j++) for (let i = 0; i < w * 7; i++) if (rnd(i * 5 + j * 13) > 0.55) s.rect(i / 7 + (j % 2) / 14, j / 7, 0.1, 0.09, '#e6dccd');
  for (let y = 0; y < h * CH; y++) { const Y = y / CH, wave = Math.sin((Y / h) * Math.PI * 4) * 0.32; for (const m of [0.45, 1.25]) s.rect(m + wave, Y, 0.38, 1 / CH, y % 4 ? '#4a4060' : '#5b5073'); }
});
export const flatStone = texture(2, 2, CH, (s) => { s.rect(0, 0, 2, 2, '#e9dfd0'); for (let j = 0; j < 14; j++) for (let i = 0; i < 14; i++) if (rnd(i * 5 + j * 13) > 0.5) s.rect(i / 7 + (j % 2) / 14, j / 7, 0.1, 0.09, '#d6cabb'); });
export const kerb = plain('#bdb2bd');
export const square = texture(36, 14, 18, (s, w, h) => { // x from -18, z from -8 going back
  cobbles(s, 0, 0, w, h); const cx = 9, r = [7.3, 10.7];
  s.inside(cx, 0, 20, h, () => r.forEach((R) => [-0.45, 0.45].forEach((e) => { s.ring(cx, 0, R + e + 0.1, 0.2, '#7d7189'); s.ring(cx, 0, R + e + 0.05, 0.1, '#e6e0ea'); })));
  r.forEach((R) => [-0.45, 0.45].forEach((e) => { s.rect(0, R + e - 0.1, cx, 0.2, '#7d7189'); s.rect(0, R + e - 0.05, cx, 0.1, '#e6e0ea'); }));
});
export const river = texture(16, 16, 8, (s) => { s.rect(0, 0, 16, 16, '#62a0cd'); for (let i = 0; i < 70; i++) s.rect(rnd(i) * 16, rnd(i + 90) * 16, 1 + rnd(i + 5) * 1.4, 0.13, i % 4 ? '#8ec0de' : '#e2f3f8'); });
export const parapet = texture(12, 1, 24, (s) => { s.rect(0, 0, 12, 1, '#f3e4cb'); s.rect(0, 0, 12, 0.16, '#fff8ea'); for (let i = 0; i < 24; i++) { s.poly([[i * 0.5 + 0.25, 0.3], [i * 0.5 + 0.42, 0.55], [i * 0.5 + 0.25, 0.8], [i * 0.5 + 0.08, 0.55]], '#4f86cf'); } });

export const flags = (seed) => texture(12, 2.4, 26, (s, w) => { const cs = ['#ffc145', '#ff6f7d', '#8fe3cb', '#b99dff', '#5cc8e0', '#fff4e0'], sag = (x) => 0.1 + 1.1 * (1 - ((x - w / 2) / (w / 2)) ** 2); for (let i = 0; i < 24; i++) { const x = i * 0.5 + 0.1; s.line(x - 0.1, sag(x - 0.1), x + 0.42, sag(x + 0.42), 0.02, '#4a4060'); s.poly([[x, sag(x)], [x + 0.34, sag(x + 0.34)], [x + 0.17, sag(x + 0.17) + 0.5]], cs[(i + seed) % 6]); } });
export const laundry = texture(12, 2.4, 26, (s, w) => {
  s.line(0, 0.2, w / 2, 0.5, 0.02, INK); s.line(w / 2, 0.5, w, 0.2, 0.02, INK);
  const shirt = (x, y, c, low) => { s.poly([[x, y], [x + 0.9, y], [x + 1.15, y + 0.35], [x + 0.92, y + 0.45], [x + 0.85, y + 0.32], [x + 0.85, y + 1.15], [x + 0.05, y + 1.15], [x + 0.05, y + 0.32], [x - 0.02, y + 0.45], [x - 0.25, y + 0.35]], c); s.rect(x + 0.7, y + 0.35, 0.15, 0.8, low); };
  shirt(3, 0.38, '#fff4e0', '#d9c9b0'); shirt(4.7, 0.45, '#5cc8e0', '#3c9ab8'); s.rect(6.2, 0.5, 1.3, 1.3, '#ff9ec4'); s.rect(6.2, 1.5, 1.3, 0.12, '#fff4e0'); shirt(8.1, 0.4, '#ffc145', '#d9902c');
});
export const table = texture(1.1, 0.8, 40, (s) => { s.rect(0, 0, 1.1, 0.09, '#d9822f'); s.rect(0, 0.07, 1.1, 0.03, '#8a4a1f'); s.line(0.15, 0.1, 0.9, 0.78, 0.05, '#8a5a34'); s.line(0.95, 0.1, 0.2, 0.78, 0.05, '#8a5a34'); });
export const rooster = texture(0.9, 1.1, 50, (s) => { // the painted rooster of Barcelos
  s.rect(0.25, 1.02, 0.42, 0.08, '#2450a8'); s.rect(0.43, 0.82, 0.05, 0.22, '#ffc52e');
  s.bend([[0.55, 0.65], [0.82, 0.55], [0.8, 0.25]], 0.16, INK); s.bend([[0.6, 0.6], [0.73, 0.5], [0.72, 0.28]], 0.05, '#ffc52e'); s.bend([[0.66, 0.66], [0.86, 0.5], [0.86, 0.32]], 0.05, '#e4323c');
  s.ell(0.45, 0.66, 0.28, 0.21, INK); s.bend([[0.32, 0.62], [0.24, 0.42], [0.27, 0.26]], 0.19, INK); s.ell(0.26, 0.25, 0.13, 0.12, INK);
  for (const [x, y] of [[0.2, 0.1], [0.28, 0.07], [0.36, 0.11]]) s.ell(x, y, 0.06, 0.07, '#e4323c'); s.ell(0.2, 0.38, 0.05, 0.08, '#e4323c'); s.poly([[0.15, 0.22], [0.02, 0.27], [0.15, 0.31]], '#ffc52e'); s.ell(0.24, 0.23, 0.035, 0.035, '#ffffff');
  s.ell(0.42, 0.64, 0.05, 0.05, '#e4323c'); s.ell(0.5, 0.64, 0.05, 0.05, '#e4323c'); s.poly([[0.375, 0.655], [0.545, 0.655], [0.46, 0.76]], '#e4323c'); for (const [x, y, c] of [[0.3, 0.56, '#ffc52e'], [0.3, 0.73, '#5cc8e0'], [0.62, 0.72, '#ffc52e'], [0.28, 0.46, '#fff4e0'], [0.6, 0.57, '#5cc8e0'], [0.4, 0.8, '#fff4e0']]) s.ell(x, y, 0.028, 0.028, c);
});

/** All around: air, clouds, far hills and the red bridge. */
export const SKY = { ppd: 5.6875, top: 62 };
export const sky = texture(360, SKY.top, SKY.ppd, (s, w, h) => {
  const air = ['#3f9fe0', '#5fb4ea', '#86caf2', '#b3e0f6', '#dff1f3', '#fdeccb'];
  s.air(air);
  s.at(w / 2, h, 1, () => {
    const cloud = (x, y, k) => { for (const [dx, dy, r] of [[-7, 0, 3], [-3, -1.6, 4], [2, -2.4, 4.8], [7, -0.6, 3.4], [11, 0.4, 2]]) s.ell(x + dx * k, y + dy * k, r * k, r * k * 0.8, '#ffffff'); s.rect(x - 10 * k, y + 0.6 * k, 23 * k, 2 * k, '#dcecf8'); };
    [[-150, -30, 1.2], [-105, -44, 1], [-62, -33, 1.1], [-24, -45, 0.9], [9, -38, 0.75], [33, -50, 1], [70, -36, 1.2], [118, -46, 1], [160, -31, 1.2]].forEach((c) => cloud(...c));
    for (let x = -180; x < 180; x += 0.18) { const y = 1.4 + Math.sin(x * 0.21) * 0.7 + Math.sin(x * 0.7) * 0.25; s.rect(x, -y, 0.25, y, '#6f8fae'); s.rect(x, -y * 0.5, 0.25, y * 0.5, '#7fa38f'); }
    const red = '#d8453a'; s.rect(-30, -2.1, 60, 0.42, red);
    for (const x of [-3.6, 4.2]) { s.rect(x - 0.45, -7.4, 0.35, 7.4, red); s.rect(x + 0.25, -7.4, 0.35, 7.4, red); for (const y of [-7.2, -5.4, -3.6]) s.rect(x - 0.45, y, 1.05, 0.3, red); }
    for (let x = -14; x < 14; x += 0.17) { const near = x < -3.6 ? (x + 14) / 10.4 : x > 4.2 ? (14 - x) / 9.8 : Math.abs(x - 0.3) / 3.9, y = 2.2 + near ** 2 * 5; s.rect(x, -y, 0.2, 0.22, red); if (Math.round(x / 0.17) % 5 === 0) s.rect(x, -y, 0.12, y - 2, '#e88a7e'); }
  });
});
export const arms = texture(0.95, 1.2, 50, (s, w) => { s.poly([[0, 0.12], [w, 0.12], [w, 0.8], [w / 2, 1.2], [0, 0.8]], '#3b3848'); s.poly([[0.05, 0.17], [w - 0.05, 0.17], [w - 0.05, 0.78], [w / 2, 1.13], [0.05, 0.78]], '#e8c25a'); for (let i = 0; i < 5; i++) s.rect(0.02 + i * 0.2, 0, 0.12, 0.14, '#c99a34'); s.within((t) => t.poly([[0.05, 0.17], [w - 0.05, 0.17], [w - 0.05, 0.78], [w / 2, 1.13], [0.05, 0.78]], '#ffffff'), () => { for (let i = 0; i < 4; i++) s.rect(0, 0.82 + i * 0.09, w, 0.05, i % 2 ? '#ffffff' : '#3f8f6a'); }); s.poly([[0.14, 0.64], [0.81, 0.64], [0.7, 0.84], [0.25, 0.84]], INK); s.rect(0.46, 0.24, 0.03, 0.42, INK); s.poly([[0.5, 0.28], [0.7, 0.56], [0.5, 0.56]], '#ffffff'); s.poly([[0.44, 0.28], [0.27, 0.56], [0.44, 0.56]], '#ffffff'); for (const [x, d] of [[0.17, 1], [0.78, -1]]) { s.ell(x, 0.57, 0.06, 0.07, INK); s.ell(x + d * 0.03, 0.48, 0.04, 0.04, INK); s.rect(x + (d > 0 ? 0.06 : -0.1), 0.47, 0.04, 0.03, INK); } });
