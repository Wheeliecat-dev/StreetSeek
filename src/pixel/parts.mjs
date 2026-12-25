// Things that more than one place uses: cars, ground, yard things and far flats. Sizes are in metres.
import { BOLD, INK, THIN, clamp, rnd } from './gfx.mjs';
import { plain, texture } from './common.mjs';

const PPM = 22, px = 1 / PPM, FRAME = '#f4f1ea', SHINE = '#6d93b3', CH = 26;
export const GLASS = '#3d5876', glass = plain(GLASS);
export function pane(s, x, y, w, h, n, c = FRAME, curtain = 0) {
  s.rect(x - px * 2, y - px * 2, w + px * 4, h + px * 4, c); s.rect(x, y, w, h, GLASS); s.poly([[x, y], [x + w * 0.7, y], [x, y + h * 0.7]], SHINE);
  if (curtain > 0.62) { s.rect(x, y, w * 0.24, h, curtain > 0.8 ? '#f0c9a0' : '#e9e4f0'); s.rect(x + w * 0.78, y, w * 0.22, h, curtain > 0.8 ? '#f0c9a0' : '#e9e4f0'); }
  if (curtain > 0.93) s.rect(x, y, w, h, '#ffdf94');
  for (let i = 1; i < n; i++) s.rect(x + (i * w) / n - px, y, px * 2, h, c);
}
export const farBlock = (seed) => texture(24, 28, 6, (s, w, h) => { s.rect(0, 0, w, h, seed % 2 ? '#e4d9cf' : '#cfd6df'); for (let y = 1; y < h - 1; y += 2.8) for (let x = 0.8; x < w - 1; x += 2.4) { s.rect(x, y, 1.4, 1.4, rnd(x * 3 + y * 7 + seed) > 0.9 ? '#ffe09a' : '#7088a3'); if (Math.round(x / 2.4) % 3 === 0) s.rect(x - 0.2, y + 0.9, 1.8, 0.9, rnd(x + y + seed) > 0.5 ? '#b9c9c2' : '#d8b48c'); } });
export const roofTop = plain('#b9b1b0'), concrete = plain('#cfc8c4'), white = plain('#f4f1ea');

export const car = (C, D) => ({
  side: texture(4, 1.5, 40, (s) => { s.poly([[0, 0.55], [0.75, 0.52], [1.2, 0], [2.75, 0], [3.2, 0.52], [4, 0.58], [4, 1.18], [0, 1.18]], C); s.rect(0, 0.62, 4, 0.04, '#ffffff'); s.rect(0, 0.95, 4, 0.23, D); s.poly([[0.92, 0.5], [1.28, 0.1], [1.92, 0.1], [1.92, 0.5]], GLASS); s.poly([[2.02, 0.5], [2.02, 0.1], [2.68, 0.1], [3.03, 0.5]], GLASS); s.poly([[2.02, 0.5], [2.02, 0.1], [2.5, 0.1], [2.1, 0.5]], SHINE); for (const x of [1.96, 1.05, 2.95]) s.rect(x, 0.55, 0.02, 0.6, D); s.rect(1.7, 0.7, 0.2, 0.04, '#e8f6fa'); s.rect(2.75, 0.7, 0.2, 0.04, '#e8f6fa'); s.rect(0, 1.06, 4, 0.07, '#c2bbc8'); for (const x of [0.75, 3.2]) { s.ell(x, 1.18, 0.38, 0.38, D); s.ell(x, 1.2, 0.3, 0.3, '#191224'); s.ell(x, 1.2, 0.15, 0.15, '#d8d3de'); } }),
  rear: texture(1.6, 1.5, 40, (s, w) => { s.rect(0.15, 1.15, 0.22, 0.35, '#191224'); s.rect(w - 0.37, 1.15, 0.22, 0.35, '#191224'); s.rect(0, 0.55, w, 0.65, C); s.rect(0, 0.62, w, 0.04, D); for (const x of [0.06, w - 0.34]) { s.rect(x, 0.72, 0.28, 0.2, '#e4323c'); s.rect(x, 0.72, 0.28, 0.06, '#ff9d3c'); } s.rect(0, 1.02, w, 0.12, '#c2bbc8'); }),
  front: texture(1.6, 1.5, 40, (s, w) => { s.rect(0.15, 1.15, 0.22, 0.35, '#191224'); s.rect(w - 0.37, 1.15, 0.22, 0.35, '#191224'); s.rect(0, 0.55, w, 0.65, C); s.rect(0.08, 0.66, w - 0.16, 0.3, '#3b3848'); for (let i = 0; i < 6; i++) s.rect(0.5, 0.69 + i * 0.045, 0.6, 0.02, '#c2bbc8'); for (const x of [0.25, w - 0.25]) { s.ell(x, 0.81, 0.13, 0.13, '#c2bbc8'); s.ell(x, 0.81, 0.1, 0.1, '#fffbe0'); } s.rect(0, 1.02, w, 0.12, '#c2bbc8'); }),
  top: plain(C),
});
export const yard = texture(6, 6, CH, (s, w, h) => { s.rect(0, 0, w, h, '#9896a8'); for (let i = 0; i < 420; i++) s.rect(rnd(i) * w, rnd(i + 999) * h, 2 / CH, 1 / CH, i % 2 ? '#a5a3b3' : '#8b899c'); s.rect(3.4, 2, 1.6, 1.1, '#8b899c'); });
export const tiles = texture(2, 2, CH, (s) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { s.rect(x / 4, y / 4, 0.25, 0.25, '#aaa3a6'); s.rect(x / 4 + 1 / CH, y / 4 + 1 / CH, 0.21, 0.21, (x + y) % 4 === 0 ? '#d9a08f' : rnd(x + y * 8) > 0.6 ? '#cfc8c6' : '#c4bdbd'); } });
export const grass = texture(6, 6, 20, (s, w, h) => { s.rect(0, 0, w, h, '#74b765'); for (let i = 0; i < 520; i++) s.rect(rnd(i) * w, rnd(i + 777) * h, 0.05, 0.1 + rnd(i + 3) * 0.12, i % 3 ? '#5fa257' : '#92cd77'); for (let i = 0; i < 26; i++) s.rect(rnd(i + 50) * w, rnd(i + 90) * h, 0.1, 0.1, '#ffd83d'); });
export const pole = plain('#f4f1ea');
const dim = plain(INK);
export const swing = texture(3, 2.4, 26, (s) => { const c = '#3f9f8a'; s.line(0.1, 2.4, 0.5, 0.1, 0.09, c); s.line(0.9, 2.4, 0.5, 0.1, 0.09, c); s.line(2.1, 2.4, 2.5, 0.1, 0.09, c); s.line(2.9, 2.4, 2.5, 0.1, 0.09, c); s.rect(0.4, 0.05, 2.2, 0.1, '#e4525c'); s.rect(1.1, 0.1, 0.04, 1.7, INK); s.rect(1.85, 0.1, 0.04, 1.7, INK); s.rect(1.02, 1.75, 0.95, 0.12, '#ffc52e'); });
export const cat = texture(0.7, 0.6, 40, (s) => { s.ell(0.3, 0.42, 0.2, 0.17, '#e59a4c'); s.ell(0.5, 0.22, 0.13, 0.12, '#e59a4c'); s.poly([[0.38, 0.18], [0.4, 0.02], [0.5, 0.12]], '#e59a4c'); s.poly([[0.52, 0.12], [0.6, 0.02], [0.63, 0.18]], '#e59a4c'); s.rect(0.46, 0.2, 0.03, 0.04, INK); s.rect(0.55, 0.2, 0.03, 0.04, INK); s.bend([[0.14, 0.5], [0.02, 0.4], [0.06, 0.2]], 0.06, '#c97b33'); for (let i = 0; i < 3; i++) s.rect(0.2 + i * 0.08, 0.28, 0.03, 0.12, '#c97b33'); s.rect(0.38, 0.5, 0.1, 0.1, '#ffffff'); });
export const walker = texture(0.8, 1.8, 40, (s) => { s.rect(0.24, 1.05, 0.14, 0.68, '#3c4a78'); s.rect(0.42, 1.05, 0.14, 0.68, '#33406a'); s.rect(0.2, 1.7, 0.2, 0.09, '#ffffff'); s.rect(0.42, 1.7, 0.2, 0.09, '#ffffff'); s.rrect(0.17, 0.42, 0.46, 0.68, 0.1, '#e07f52'); s.rect(0.1, 0.5, 0.12, 0.5, '#c5613b'); s.rect(0.58, 0.5, 0.12, 0.3, '#c5613b'); s.rect(0.6, 0.68, 0.12, 0.16, '#ffffff'); s.ell(0.4, 0.22, 0.16, 0.19, '#f0c7a4'); s.ell(0.4, 0.12, 0.18, 0.13, '#5b3a2c'); s.rect(0.34, 0.22, 0.03, 0.04, INK); s.rect(0.45, 0.22, 0.03, 0.04, INK); });
export const lamp = texture(1.6, 7, 20, (s) => { s.rect(0.1, 0.2, 0.14, 6.8, '#a9a3ad'); s.line(0.15, 0.25, 1.1, 0.1, 0.1, '#a9a3ad'); s.rect(0.9, 0.08, 0.6, 0.14, '#5d5768'); s.rect(1, 0.22, 0.4, 0.07, '#fff3a8'); });
export const shelter = texture(4, 2.3, 26, (s, w, h) => { for (const x of [0, 1.3, 2.6, 3.9]) s.rect(x, 0, 0.1, h, '#5d5768'); s.rect(0, 0, w, 0.1, '#5d5768'); s.rect(0, 1.9, w, 0.08, '#5d5768'); s.rect(0.2, 1.45, 3.6, 0.1, '#c98a4e'); s.rect(1.55, 0.3, 0.8, 1, '#ffffff'); s.rect(1.62, 0.37, 0.66, 0.5, '#8fc7e8'); s.ell(1.95, 0.7, 0.16, 0.16, '#ffc52e'); s.rect(1.62, 0.95, 0.66, 0.05, INK); s.rect(1.62, 1.07, 0.45, 0.05, INK); });

/** Gives a kit a function for parked cars. dir 1: its front looks to +z, dir -1: to you at the start. */
export const parking = ({ quad, dark, solid }) => function car(t, x0, z, dir, y, plated) {
  const m = t.shape, L = m?.L ?? 4, W = m?.W ?? 1.6, H = m?.H ?? 1.5, x1 = x0 + W, at = (d) => (dir > 0 ? z + L - d : z + d); dark(x0 - 0.25, x1 + 0.25, z - 0.2, z + L + 0.2, y + 0.015);
  for (const [x, l] of [[x0, 1], [x1, 0.85]]) quad(t.side, [[x, y + H, at(0)], [x, y + H, at(L)], [x, y, at(L)], [x, y, at(0)]], { light: l });
  for (const d of [0, L]) { const f = at(d), a = f === z ? x0 : x1, b = f === z ? x1 : x0; quad(d ? t.rear : t.front, [[a, y + H, f], [b, y + H, f], [b, y, f], [a, y, f]], { light: 0.93 }); }
  const up = (tex, d0, y0, d1, y1, i = 0, lift = 0) => quad(tex, [[x0 + i, y + y1 + lift, at(d1)], [x1 - i, y + y1 + lift, at(d1)], [x1 - i, y + y0 + lift, at(d0)], [x0 + i, y + y0 + lift, at(d0)]]);
  // The outline of the car, piece by piece. The old square car has the fixed one.
  const p = m?.p ?? [[0, 0.95], [0.75, 0.98, 1], [1.2, 1.5], [2.75, 1.5, 1], [3.2, 0.98], [4, 0.92]];
  for (let i = 0; i + 1 < p.length; i++) { const [d0, h0, clear] = p[i], [d1, h1] = p[i + 1]; if (t.bed && d0 >= m.bed - 0.1) { up(t.top, d0, h0, d1, h1); up(t.bed, d0 + 0.06, h0, d1 - 0.1, h1, 0.12, 0.02); } else { up(t.top, d0, h0, d1, h1); if (clear) up(t.glass ?? glass, d0 + 0.03, h0, d1 - 0.03, h1, m ? 0.1 : 0, 0.02); } if (t.stripe && !clear) for (const s of [-0.32, 0.1]) quad(t.stripe, [[x0 + W / 2 + s, y + h1 + 0.02, at(d1)], [x0 + W / 2 + s + 0.22, y + h1 + 0.02, at(d1)], [x0 + W / 2 + s + 0.22, y + h0 + 0.02, at(d0)], [x0 + W / 2 + s, y + h0 + 0.02, at(d0)]]); }
  if (t.sign) { const zs = at(p[2][0] + 1), xs = x0 + W / 2; for (const s of [-1, 1]) { const f = zs + s * 0.08; quad(t.sign, [[xs + s * 0.45, y + H + 0.26, f], [xs - s * 0.45, y + H + 0.26, f], [xs - s * 0.45, y + H - 0.02, f], [xs + s * 0.45, y + H - 0.02, f]]); } for (const s of [-1, 1]) { const e = xs + s * 0.45; quad(dim, [[e, y + H + 0.26, zs - s * 0.08], [e, y + H + 0.26, zs + s * 0.08], [e, y + H - 0.02, zs + s * 0.08], [e, y + H - 0.02, zs - s * 0.08]]); } quad(dim, [[xs - 0.45, y + H + 0.26, zs + 0.08], [xs + 0.45, y + H + 0.26, zs + 0.08], [xs + 0.45, y + H + 0.26, zs - 0.08], [xs - 0.45, y + H + 0.26, zs - 0.08]]); }
  if (plated) { const f = z - 0.03, [pw, ph] = plated.size ?? [1.04, 0.22], c = x0 + W / 2, b = y + 0.45 - (ph - 0.22) / 2 + (m?.tall ? 0.14 : 0); quad(plated, [[c - pw / 2, b + ph, f], [c + pw / 2, b + ph, f], [c + pw / 2, b, f], [c - pw / 2, b, f]], { clue: 'plate' }); }
  solid.push([x0, x1, z, z + L]);
};
export const lime = texture(6, 8.4, 15, (s) => {
  s.rect(2.8, 5.4, 0.4, 3, '#6d5a50'); s.rect(3.08, 5.4, 0.12, 3, '#51423c');
  for (const [x, y, r] of [[3, 1.7, 1.5], [1.9, 3, 1.6], [4.1, 3, 1.6], [1.6, 4.6, 1.5], [4.4, 4.6, 1.5], [3, 4.9, 1.7]]) s.ell(x, y, r, r * 0.95, '#5f9f45');
  for (const [x, y, r] of [[2.7, 1.4, 1], [1.6, 2.7, 1.1], [3.7, 2.6, 1.1], [1.3, 4.2, 1], [4, 4.2, 1.1], [2.7, 4.5, 1]]) s.ell(x, y, r, r * 0.85, '#85c257');
  for (let i = 0; i < 70; i++) { const a = rnd(i) * 6.28, r = rnd(i + 70) * 2.4; s.rect(3 + Math.cos(a) * r, 3.3 + Math.sin(a) * r * 1.1, 0.2, 0.14, i % 2 ? '#b0dc74' : '#5f9f45'); }
});
export const shopFront = texture(6.6, 2.9, 30, (s, w, h) => {
  s.rect(0, 0, w, h, '#e9e4dc'); s.rect(0, h - 0.3, w, 0.3, '#8d8790');
  for (const x of [0.25, 4.5]) { s.rect(x, 0.35, 1.85, 1.9, '#5d5768'); s.rect(x + 0.07, 0.42, 1.71, 1.76, '#b7dbe0'); for (let r = 0; r < 3; r++) { s.rect(x + 0.07, 0.95 + r * 0.55, 1.71, 0.06, '#8a5a34'); for (let i = 0; i < 7; i++) { const c = ['#e4525c', '#ffc52e', '#4c9b57', '#fff4e0', '#b86bc9'][Math.floor(rnd(i + r * 9 + x) * 5)]; s.rect(x + 0.14 + i * 0.23, 0.68 + r * 0.55, 0.16, 0.27, c); s.rect(x + 0.17 + i * 0.23, 0.6 + r * 0.55, 0.09, 0.1, c); } } }
  s.rect(2.5, 0.3, 1.6, 2.6, '#5d5768'); for (const x of [2.58, 3.34]) { s.rect(x, 0.4, 0.68, 2.4, '#7fa9bd'); s.poly([[x, 0.4], [x + 0.6, 0.4], [x, 1.8]], '#b7dbe0'); s.rect(x + 0.28, 1.5, 0.1, 0.45, '#f4f1ea'); }
  s.rect(3.42, 0.7, 0.5, 0.36, '#ffc52e'); s.text(THIN, '24', 3.67, 0.76, INK, 1 / 30, 0.5);
});

/** All around: air from top to horizon, clouds, and what paint draws around the middle of the horizon, in degrees. */
export const skyline = (air, [light, low], paint = () => {}) => texture(360, 62, 5.6875, (s, w, h) => {
  s.air(air);
  s.at(w / 2, h, 1, () => { for (const [x, y, k] of [[-152, -30, 1.2], [-104, -42, 1], [-58, -28, 1.3], [-14, -34, 1], [22, -24, 0.9], [58, -40, 1.3], [104, -28, 1], [150, -38, 1.1]]) for (const [dx, dy, W, H] of [[-10, 0, 22, 2.4], [-6, -1.9, 13, 2], [-1, -3.4, 7, 1.7], [-13, 1.8, 24, 1.2]]) s.rect(x + dx * k, y + dy * k, W * k, H * k, dy > 0 ? low : light); paint(s); });
});

/** A name over a shop, and a shop front w wide: window left, door right. show draws what lies in the window. */
export const board = (text, w, back, ink) => texture(w, 0.75, 40, (s, _, h) => { s.rect(0, 0, w, h, back); s.rect(0, 0, w, 0.05, ink); s.rect(0, h - 0.05, w, 0.05, ink); s.text(BOLD, text, w / 2, 0.13, ink, 2 / 40, 0.5); });
export const place = (w, paint, show) => texture(w, 2.9, 30, (s, _, h) => { s.rect(0, 0, w, h, paint); s.rect(0.2, 0.2, w - 2, 2.1, INK); s.rect(0.27, 0.27, w - 2.14, 1.96, '#ffe3a8'); show(s, w - 2); s.rect(0.2, 2.45, w - 2, 0.06, '#e3b54a'); s.rect(w - 1.6, 0.2, 1.4, 2.7, INK); s.rect(w - 1.52, 0.28, 1.24, 2.55, paint); s.rect(w - 1.38, 0.42, 0.96, 1.6, '#ffe3a8'); s.poly([[w - 1.38, 0.42], [w - 0.6, 0.42], [w - 1.38, 1.4]], '#fff6dc'); });

/** Someone who walks: two steps from the front and two from the back. has: 'bread', 'bag' or 'skirt'. */
export const person = ({ skin = '#f0c7a4', hair = '#5b3a2c', top = '#e07f52', low = '#c5613b', legs = '#3c4a78', has = '' } = {}) => {
  const one = (back, step) => texture(0.8, 1.8, 40, (s) => {
    const [a, b] = step ? [0, 0.1] : [0.1, 0]; for (const [x, up] of [[0.25, a], [0.42, b]]) { s.rect(x, 1.05, 0.14, 0.68 - up, legs); s.rect(x - 0.02, 1.7 - up, 0.18, 0.09, INK); }
    s.rect(0.09, 0.5, 0.12, 0.45 + a, low); s.rect(0.59, 0.5, 0.12, 0.45 + b, low); s.rect(0.09, 0.95 + a, 0.12, 0.08, skin); s.rect(0.59, 0.95 + b, 0.12, 0.08, skin);
    s.rrect(0.18, 0.42, 0.44, 0.68, 0.1, top); if (has === 'skirt') s.poly([[0.2, 0.95], [0.6, 0.95], [0.68, 1.38], [0.12, 1.38]], legs);
    s.ell(0.4, 0.22, 0.16, 0.19, skin); if (back) s.ell(0.4, 0.18, 0.18, 0.18, hair); else { s.ell(0.4, 0.1, 0.18, 0.11, hair); s.rect(0.33, 0.22, 0.03, 0.04, INK); s.rect(0.44, 0.22, 0.03, 0.04, INK); } if (has === 'skirt') { s.rect(0.21, 0.12, 0.07, 0.3, hair); s.rect(0.52, 0.12, 0.07, 0.3, hair); }
    if (has === 'bread') { s.line(0.66, 1, 0.74, 0.38, 0.09, '#d99a4c'); s.line(0.58, 1, 0.62, 0.42, 0.09, '#c98436'); s.rect(0.54, 0.82, 0.2, 0.24, '#ffffff'); } if (has === 'bag') { s.rect(0.57, 1 + b, 0.2, 0.3, '#e3b54a'); s.rect(0.62, 0.95 + b, 0.1, 0.05, '#8a5a34'); }
  });
  return { front: [one(false, 0), one(false, 1)], back: [one(true, 0), one(true, 1)], w: 0.8, h: 1.8 };
};
export const cyclist = (() => { const one = (back, step) => texture(0.8, 1.85, 40, (s) => { s.rect(0.36, 1.12, 0.08, 0.73, INK); s.rect(0.12, 0.93, 0.56, 0.05, INK); s.rect(0.22, 1.02, 0.13, step ? 0.42 : 0.6, '#3b3848'); s.rect(0.45, 1.02, 0.13, step ? 0.6 : 0.42, '#3b3848'); s.rrect(0.19, 0.42, 0.42, 0.66, 0.1, '#ffc52e'); s.line(0.2, 0.52, 0.14, 0.92, 0.1, '#e3a01c'); s.line(0.6, 0.52, 0.66, 0.92, 0.1, '#e3a01c'); s.ell(0.4, 0.24, 0.15, 0.17, back ? '#5b3a2c' : '#d9a47c'); s.ell(0.4, 0.14, 0.18, 0.13, '#eceaf0'); if (!back) { s.rect(0.33, 0.24, 0.03, 0.04, INK); s.rect(0.44, 0.24, 0.03, 0.04, INK); s.ell(0.4, 1.06, 0.06, 0.06, '#fff3a8'); } else { s.rect(0.24, 0.48, 0.32, 0.4, '#5f8f7a'); s.ell(0.4, 1.12, 0.05, 0.05, '#e4323c'); } }); return { front: [one(false, 0), one(false, 1)], back: [one(true, 0), one(true, 1)], w: 0.8, h: 1.85 }; })();
/** Someone on a chair or bench, with a cup. */
export const sitter = (top, hair, skin = '#f0c7a4') => texture(0.7, 1.3, 40, (s) => { s.rect(0.2, 0.86, 0.13, 0.4, '#3c4a78'); s.rect(0.38, 0.86, 0.13, 0.4, '#33406a'); s.rect(0.17, 1.22, 0.17, 0.08, INK); s.rect(0.37, 1.22, 0.17, 0.08, INK); s.rect(0.18, 0.78, 0.35, 0.14, '#3c4a78'); s.rrect(0.14, 0.38, 0.43, 0.46, 0.1, top); s.rect(0.08, 0.46, 0.1, 0.3, top); s.rect(0.5, 0.46, 0.1, 0.16, top); s.rect(0.46, 0.56, 0.14, 0.08, skin); s.rect(0.43, 0.48, 0.1, 0.1, '#ffffff'); s.ell(0.35, 0.21, 0.15, 0.17, skin); s.ell(0.35, 0.1, 0.17, 0.1, hair); s.rect(0.28, 0.2, 0.03, 0.04, INK); s.rect(0.39, 0.2, 0.03, 0.04, INK); });
