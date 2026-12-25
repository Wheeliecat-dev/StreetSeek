// The two giants of Bucharest, for the end of the street. Drawn like landmarks.mjs: from the middle of the lower edge, up is minus.
import { cross, dome, make, tier } from '../landmarks.mjs';

const C = '#f1e8d4', D = '#cdbfa3', W = '#fffaf0', K = '#7c8494', GOLD = '#f0b43a', SHINE = '#ffe594';
/** A row of tall windows with round tops, from x0 to x1, standing on y. */
const arches = (s, x0, x1, y, w, h, step) => { const n = Math.floor((x1 - x0) / step), a = (x0 + x1 - (n - 1) * step) / 2; for (let i = 0; i < n; i++) { const x = a + i * step; s.rect(x - w / 2, -y - h, w, h, K); s.ell(x, -y - h, w / 2, w / 2, K); } };
const windows = (s, x0, x1, y, step = 2.2) => { for (let x = x0 + step / 2; x < x1 - 0.5; x += step) s.rect(x - 0.45, -y - 1.5, 0.9, 1.5, K); };
/** A block with a ledge on top and a darker foot. */
const mass = (s, w, y0, y1) => { s.rect(-w / 2, -y1, w, y1 - y0, C); s.rect(-w / 2 - 0.6, -y1 - 0.5, w + 1.2, 1, W); s.rect(-w / 2, -y1 + 0.5, w, 0.45, D); };

/** The Palace of the Parliament on its hill: wide steps of pale stone, the middle one the highest. */
export const palace = make(172, 62, (s) => {
  s.poly([[-86, 0], [86, 0], [80, -7], [-80, -7]], '#6fa35c'); s.poly([[-13, 0], [13, 0], [9, -7], [-9, -7]], '#d8cfbf');
  mass(s, 156, 7, 24); mass(s, 112, 24, 33); mass(s, 74, 33, 44); mass(s, 46, 44, 53);
  // Corner blocks stand out a little from the long front.
  for (const x of [-69, 69, -46, 46]) { s.rect(x - 9, -26, 18, 19, W); s.rect(x - 9.5, -27, 19, 1, C); s.rect(x + 7.6, -26, 1.4, 19, D); arches(s, x - 8, x + 7, 9, 2, 7, 3.4); windows(s, x - 8, x + 7, 20.5); }
  for (const [a, b] of [[-60, -55], [55, 60], [-37, -20], [20, 37]]) { arches(s, a, b, 8.5, 1.8, 6, 3); windows(s, a, b, 17.4); windows(s, a, b, 20.6); }
  for (const s1 of [-1, 1]) { const span = (a, b) => (s1 < 0 ? [-b, -a] : [a, b]); windows(s, ...span(38, 55), 26.2); windows(s, ...span(38, 55), 29.4); arches(s, ...span(20, 36), 25.4, 1.7, 4, 2.9); windows(s, ...span(24, 36), 35); windows(s, ...span(24, 36), 39.4); }
  // The middle: a high porch below, a long row of columns above
  s.rect(-19, -34, 38, 27, W); s.rect(17, -34, 2, 27, D); arches(s, -17, 17, 7, 3.4, 10, 5.6); s.rect(-19, -20.4, 38, 0.8, D); for (let x = -16.5; x < 17; x += 3) { s.rect(x - 1, -32, 2, 10.5, K); s.rect(x + 1, -32, 1, 10.5, C); }
  arches(s, -21, 21, 35, 2, 5, 3.4); windows(s, -21, 21, 46); windows(s, -21, 21, 49.4); s.rect(-19.6, -35, 39.2, 1.1, C);
  s.rect(-0.15, -61, 0.3, 8, '#5d5768'); ['#23509a', '#ffd23c', '#d8202f'].forEach((c, i) => s.rect(0.15 + i * 1.3, -61, 1.3, 2.6, c));
  for (let x = -76; x < 78; x += 6.5) if (Math.abs(x) > 14) { s.ell(x, -6.4, 2.6, 2, '#4f8550'); s.ell(x - 0.6, -7, 1.6, 1.2, '#6aa05f'); }
}, 9);

/** The People's Salvation Cathedral: pale walls, tall arches and gilded domes, the middle one far above the rest. */
export const cathedral = make(64, 98, (s) => {
  const gilt = (x, y, r, w, h) => { tier(s, x, w, y, y + h, C, D, 3); s.rect(x - w / 2 - 0.5, -y - h - 0.6, w + 1, 1, GOLD); dome(s, x, y + h + 0.4, r, GOLD, SHINE, 1.1); for (const k of [-0.5, 0, 0.5]) s.line(x + r * k, -y - h - r * 0.75, x, -y - h - r * 1.45, 0.25, '#c98a24'); s.rect(x - 0.7, -y - h - r * 1.1 - 2, 1.4, 2, GOLD); cross(s, x, y + h + r * 1.1 + 1.8, r * 0.75, GOLD); };
  gilt(0, 52, 11, 19, 15);
  for (const x of [-17, 17]) gilt(x, 44, 5, 8.6, 12);
  s.rect(-26, -46, 52, 46, C); s.rect(20, -46, 6, 46, D); s.rect(-27, -47, 54, 1.4, W); s.poly([[-13, -46], [13, -46], [10, -54], [-10, -54]], W);
  for (const x of [-26, 26]) gilt(x, 34, 4.2, 7.4, 10);
  for (const x of [-26, 26]) { s.rect(x - 5, -34, 10, 34, W); s.rect(x + 3, -34, 2, 34, D); s.rect(x - 5.5, -35, 11, 1.2, C); s.rect(x - 1.2, -28, 2.4, 14, K); s.ell(x, -28, 1.2, 1.2, K); }
  for (const x of [-14, 0, 14]) { const w = x ? 8 : 13, h = x ? 34 : 38; s.rect(x - w / 2, -h, w, h, W); s.ell(x, -h, w / 2, w / 2, W); s.rect(x - w / 2 + 1.2, -h, w - 2.4, h, D); s.ell(x, -h, w / 2 - 1.2, w / 2 - 1.2, D); for (const k of x ? [0] : [-3, 0, 3]) { s.rect(x + k - 0.9, -h, 1.8, 16, K); s.ell(x + k, -h, 0.9, 0.9, K); } }
}, 9);
