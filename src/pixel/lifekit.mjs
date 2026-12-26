// What life.mjs puts in a street: people seen from four sides, small things, little shops, and what is normal in each part of the world.
// Nothing here has words or a flag on it, so that it never gives a city away. Sizes are in metres.
import { INK, rnd } from './gfx.mjs';
import { texture } from './common.mjs';
import * as S from './street.mjs';
import { bread, books, clothes, fruit, jars, meats, sweets } from './town.mjs';
import { bowls, buns, roast, sticks } from './asia.mjs';

const { flat } = S;
/** Makes a picture the first time it is needed. */
const once = (make) => { let t; return () => (t ??= make()); };

// People
const shade = (c, k = 0.8) => `#${[1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;
/** Someone from the front, the back and both sides, two steps each. wear: 'trousers', 'skirt', 'shorts', 'gown', 'sari' or 'wrap'. */
export function human({ skin, hair, top, legs = '#3c4a78', wear = 'trousers', hat, hatC = '#e9e6da', long, bag, size = 1 }) {
  const low = shade(top), dim = shade(legs), foot = '#2b2636', bare = wear === 'shorts' || wear === 'skirt';
  const body = (s, x, w, step, side) => {
    const up = step ? [0, 0.09] : [0.09, 0], at = side ? [x + w / 2 - 0.07 - (step ? 0.13 : 0.03), x + w / 2 - 0.07 + (step ? 0.13 : 0.03)] : [x + 0.06, x + w - 0.2];
    if (wear !== 'gown') at.forEach((q, i) => { s.rect(q, 1.05, 0.14, 0.68 - up[i], bare ? skin : i ? dim : legs); if (wear === 'shorts') s.rect(q - 0.01, 1.05, 0.16, 0.3, legs); s.rect(q - (side ? 0 : 0.02), 1.7 - up[i], side ? 0.2 : 0.18, 0.09, foot); });
    if (wear === 'skirt') s.poly([[x, 0.95], [x + w, 0.95], [x + w + 0.06, 1.4], [x - 0.06, 1.4]], legs);
    if (wear === 'wrap') { s.rect(x, 1, w, 0.6, legs); for (let i = 0; i < 3; i++) s.rect(x, 1.1 + i * 0.17, w, 0.03, dim); }
    if (wear === 'gown' || wear === 'sari') { const c = wear === 'sari' ? legs : top; for (const q of [0, 0.2]) s.rect(x + w * 0.2 + q, 1.7, 0.16, 0.09, foot); s.poly([[x, 0.8], [x + w, 0.8], [x + w + 0.05, 1.72], [x - 0.05, 1.72]], c); s.rect(x + w * 0.45, 1, 0.03, 0.7, shade(c)); }
  };
  const lid = (s, cx, back) => {
    if (hat === 'cap') { s.rect(cx - 0.18, 0.02, 0.36, 0.13, hatC); if (!back) s.rect(cx - 0.2, 0.13, 0.4, 0.04, shade(hatC)); }
    if (hat === 'brim') { s.rect(cx - 0.16, 0, 0.32, 0.12, hatC); s.rect(cx - 0.28, 0.11, 0.56, 0.05, shade(hatC, 0.9)); }
    if (hat === 'cone') s.poly([[cx - 0.36, 0.2], [cx + 0.36, 0.2], [cx, 0]], hatC);
    if (hat === 'scarf') { s.ell(cx, 0.13, 0.2, 0.14, hatC); for (const q of [-0.2, 0.12]) s.rect(cx + q, 0.13, 0.08, 0.32, hatC); s.rect(cx - 0.16, 0.37, 0.32, 0.12, hatC); if (back) s.ell(cx, 0.24, 0.2, 0.24, hatC); }
  };
  const face = (back, step) => texture(0.8, 1.8, 40, (s) => {
    const [a, b] = step ? [0, 0.08] : [0.08, 0]; body(s, 0.19, 0.42, step);
    for (const [x, d] of [[0.09, a], [0.59, b]]) { s.rect(x, 0.5, 0.12, 0.42 + d, low); s.rect(x, 0.92 + d, 0.12, 0.09, skin); }
    s.rrect(0.18, 0.42, 0.44, 0.66, 0.1, top); if (wear === 'sari') s.poly([[0.18, 0.42], [0.36, 0.42], [0.62, 0.98], [0.48, 1.08], [0.18, 0.76]], legs);
    if (bag === 'back') { if (back) s.rrect(0.22, 0.46, 0.36, 0.44, 0.08, '#8a5a34'); else for (const x of [0.24, 0.5]) s.rect(x, 0.43, 0.06, 0.38, '#8a5a34'); }
    s.ell(0.4, 0.22, 0.16, 0.19, skin); if (long) { s.rect(0.2, 0.12, 0.08, 0.36, hair); s.rect(0.52, 0.12, 0.08, 0.36, hair); }
    if (back) s.ell(0.4, 0.18, 0.18, long ? 0.24 : 0.18, hair); else { s.ell(0.4, 0.1, 0.18, 0.11, hair); for (const x of [0.33, 0.44]) s.rect(x, 0.22, 0.03, 0.04, INK); }
    lid(s, 0.4, back); if (bag === 'hand') { s.rect(0.57, 1 + b, 0.2, 0.28, '#e3c07a'); s.rect(0.62, 0.95 + b, 0.1, 0.05, '#8a5a34'); }
  });
  const from = (step, d) => texture(0.8, 1.8, 40, (s, W) => {
    const X = (x, w = 0) => (d > 0 ? x : W - x - w); body(s, 0.26, 0.28, step, true); const swing = step ? 0.12 : 0;
    s.rrect(0.26, 0.42, 0.28, 0.66, 0.09, top); if (bag === 'back') s.rrect(X(0.1, 0.2), 0.46, 0.2, 0.42, 0.06, '#8a5a34');
    s.line(0.4, 0.54, X(0.4 + swing), 0.92, 0.11, low); s.ell(X(0.4 + swing), 0.96, 0.06, 0.06, skin); if (bag === 'hand') s.rect(X(0.3 + swing, 0.22), 1.02, 0.22, 0.28, '#e3c07a');
    s.ell(X(0.42), 0.22, 0.16, 0.19, skin); s.rect(X(0.56, 0.05), 0.23, 0.05, 0.05, skin); s.rect(X(0.5, 0.03), 0.2, 0.03, 0.05, INK); s.ell(X(0.38), 0.11, 0.18, 0.12, hair); s.rect(X(0.22, 0.12), 0.1, 0.12, long ? 0.38 : 0.18, hair); lid(s, 0.4);
  });
  const pair = (f, v) => [f(v, 0), f(v, 1)];
  /** One hand up, for someone who talks or waves. */
  const wave = texture(0.8, 1.8, 40, (s) => { body(s, 0.19, 0.42, 0); s.rect(0.09, 0.5, 0.12, 0.48, low); s.rect(0.09, 0.98, 0.12, 0.08, skin); s.rrect(0.18, 0.42, 0.44, 0.66, 0.1, top); s.line(0.6, 0.52, 0.7, 0.72, 0.11, low); s.line(0.7, 0.72, 0.66, 0.44, 0.1, low); s.ell(0.66, 0.4, 0.06, 0.06, skin); s.ell(0.4, 0.22, 0.16, 0.19, skin); if (long) { s.rect(0.2, 0.12, 0.08, 0.36, hair); s.rect(0.52, 0.12, 0.08, 0.36, hair); } s.ell(0.4, 0.1, 0.18, 0.11, hair); for (const x of [0.33, 0.44]) s.rect(x, 0.22, 0.03, 0.04, INK); s.rect(0.37, 0.31, 0.06, 0.03, '#8a3a3a'); lid(s, 0.4); });
  /** Head and arms on a window sill. */
  const bust = texture(0.8, 0.8, 40, (s) => { s.rrect(0.16, 0.42, 0.48, 0.4, 0.1, top); s.rect(0.06, 0.62, 0.68, 0.13, low); s.rect(0.34, 0.62, 0.12, 0.12, skin); s.ell(0.4, 0.22, 0.16, 0.19, skin); if (long) { s.rect(0.2, 0.12, 0.08, 0.36, hair); s.rect(0.52, 0.12, 0.08, 0.36, hair); } s.ell(0.4, 0.1, 0.18, 0.11, hair); for (const x of [0.33, 0.44]) s.rect(x, 0.22, 0.03, 0.04, INK); lid(s, 0.4); });
  return { front: pair(face, false), back: pair(face, true), right: [from(0, 1), from(1, 1)], left: [from(0, -1), from(1, -1)], wave, bust, w: 0.8 * size, h: 1.8 * size };
}

// Animals and other things that move
export const dog = ['#a8703c', '#3b3848', '#e6dccb'].map((c) => once(() => { const one = (d, k) => texture(1, 0.7, 40, (s, W) => { const X = (x, w = 0) => (d > 0 ? x : W - x - w), e = shade(c); for (const [x, q] of [[0.22, k], [0.32, -k], [0.6, k], [0.7, -k]]) s.rect(X(x + q * 0.04, 0.07), 0.42, 0.07, 0.27, e); s.rrect(X(0.18, 0.6), 0.24, 0.6, 0.24, 0.08, c); s.rrect(X(0.66, 0.24), 0.06, 0.24, 0.24, 0.07, c); s.rect(X(0.86, 0.1), 0.18, 0.1, 0.1, c); s.rect(X(0.93, 0.04), 0.17, 0.04, 0.04, INK); s.rect(X(0.68, 0.07), 0.04, 0.07, 0.15, e); s.rect(X(0.8, 0.03), 0.13, 0.03, 0.04, INK); s.line(X(0.18), 0.28, X(0.06), 0.1 + k * 0.05, 0.05, c); s.rect(X(0.66, 0.05), 0.24, 0.05, 0.08, '#e4323c'); }); return { right: [one(1, 0), one(1, 1)], left: [one(-1, 0), one(-1, 1)] }; }));
export const bird = once(() => [texture(0.9, 0.5, 30, (s) => { s.bend([[0.02, 0.1], [0.28, 0.08], [0.45, 0.3]], 0.07, '#4a4a5c'); s.bend([[0.88, 0.1], [0.62, 0.08], [0.45, 0.3]], 0.07, '#4a4a5c'); s.ell(0.45, 0.3, 0.09, 0.07, '#4a4a5c'); }), texture(0.9, 0.5, 30, (s) => { s.bend([[0.05, 0.42], [0.28, 0.24], [0.45, 0.28]], 0.07, '#4a4a5c'); s.bend([[0.85, 0.42], [0.62, 0.24], [0.45, 0.28]], 0.07, '#4a4a5c'); s.ell(0.45, 0.3, 0.09, 0.07, '#4a4a5c'); })]);
export const puff = once(() => texture(1, 1, 16, (s) => { s.ell(0.5, 0.55, 0.4, 0.34, '#e9e8ee'); s.ell(0.35, 0.4, 0.25, 0.24, '#f7f6fa'); s.ell(0.66, 0.42, 0.22, 0.2, '#dcdbe4'); }));
export const ball = once(() => texture(0.3, 0.3, 40, (s) => { s.ell(0.15, 0.15, 0.14, 0.14, '#ffffff'); for (const [x, y] of [[0.12, 0.05], [0.04, 0.16], [0.2, 0.17]]) s.rect(x, y, 0.07, 0.07, INK); }));

// Things on the ground
export const bike = (c, crate) => texture(1.8, 1.15, 40, (s) => { for (const x of [0.36, 1.42]) { s.ring(x, 0.78, 0.35, 0.05, INK); s.ring(x, 0.78, 0.05, 0.05, '#8d8790'); } for (const [a, b, d, e] of [[0.36, 0.78, 0.6, 0.35], [0.36, 0.78, 0.82, 0.8], [0.6, 0.42, 0.82, 0.8], [0.82, 0.8, 1.26, 0.36], [0.62, 0.46, 1.24, 0.34], [1.42, 0.78, 1.22, 0.14]]) s.line(a, b, d, e, 0.06, c); s.rect(0.46, 0.26, 0.28, 0.08, INK); s.line(1.22, 0.14, 1, 0.12, 0.05, INK); if (crate) { s.rect(1.24, 0.12, 0.46, 0.3, '#a8703c'); s.rect(1.24, 0.2, 0.46, 0.03, '#7a4a2a'); } });
export const bikes = ['#2b2a38', '#3f6fa3', '#8f3044', '#2f5f48', '#d9793a'].map((c, i) => once(() => bike(c, i % 3 === 0)));
export const moto = ['#c8333b', '#3b3848', '#3f6fa3', '#e9e6e0'].map((c) => once(() => texture(1.7, 1.1, 40, (s) => { for (const x of [0.3, 1.38]) { s.ell(x, 0.84, 0.25, 0.25, '#191224'); s.ell(x, 0.84, 0.12, 0.12, '#b9bcc8'); } s.line(0.3, 0.8, 0.5, 0.15, 0.08, '#2b2a38'); s.poly([[0.35, 0.3], [0.62, 0.25], [0.72, 0.72], [1.55, 0.62], [1.5, 0.45], [0.8, 0.5]], c); s.rect(0.5, 0.68, 0.85, 0.14, c); s.rrect(0.78, 0.36, 0.78, 0.13, 0.05, '#2b2a38'); s.rect(0.36, 0.12, 0.3, 0.06, '#2b2a38'); s.rect(0.33, 0.28, 0.1, 0.1, '#fffbe0'); s.rect(1.52, 0.5, 0.09, 0.09, '#e4323c'); })));
export const bin = ['#4a6a5a', '#5d6472', '#7a5a48'].map((c) => once(() => texture(0.6, 1.1, 40, (s) => { s.rrect(0.04, 0.1, 0.52, 0.95, 0.06, c); s.rect(0.02, 0.06, 0.56, 0.12, shade(c, 0.75)); for (const x of [0.16, 0.28, 0.4]) s.rect(x, 0.3, 0.04, 0.62, shade(c, 0.85)); s.rect(0.14, 0.19, 0.32, 0.05, INK); s.rect(0.08, 1.02, 0.1, 0.08, INK); s.rect(0.42, 1.02, 0.1, 0.08, INK); })));
export const pots = [['#c5613b', '#ff6f7d'], ['#6d7a8a', '#ffd23c'], ['#8a5a34', '#ffffff'], ['#3f6f8f', '#c98ae0']].map(([c, f], k) => once(() => texture(0.9, 1.4, 34, (s) => { s.poly([[0.2, 0.92], [0.7, 0.92], [0.62, 1.4], [0.28, 1.4]], c); s.rect(0.16, 0.86, 0.58, 0.12, shade(c, 1.12 > 1 ? 0.9 : 1)); if (k % 2) for (let i = 0; i < 9; i++) s.bend([[0.45, 0.9], [0.45 + (i - 4) * 0.05, 0.5], [0.45 + (i - 4) * 0.1, 0.2 + (i % 3) * 0.14]], 0.06, i % 2 ? '#3f8f52' : '#5fb866'); else { s.ell(0.45, 0.55, 0.36, 0.36, '#3f8f52'); s.ell(0.38, 0.46, 0.24, 0.22, '#5fb866'); } for (let i = 0; i < 8; i++) s.rect(0.14 + rnd(i + k) * 0.6, 0.24 + rnd(i + 9 + k) * 0.5, 0.07, 0.07, f); })));
export const sacks = once(() => texture(1.3, 0.75, 34, (s) => { for (const [x, y, r, c] of [[0.3, 0.45, 0.28, '#3b3848'], [0.72, 0.4, 0.33, '#4a4758'], [1.05, 0.52, 0.22, '#3b3848']]) { s.ell(x, y, r, r * 0.95, c); s.rect(x - 0.05, y - r - 0.04, 0.1, 0.1, c); s.ell(x - r * 0.3, y - r * 0.3, r * 0.3, r * 0.25, '#6d6b7a'); } }));
export const seat = once(() => texture(0.5, 0.9, 40, (s) => { s.rect(0.05, 0, 0.4, 0.07, '#8a5a34'); s.rect(0.05, 0.16, 0.4, 0.07, '#8a5a34'); s.rect(0.03, 0.45, 0.44, 0.08, '#a8703c'); for (const x of [0.05, 0.4]) { s.rect(x, 0, 0.05, 0.9, '#6d4a30'); } }));
export const cabinet = once(() => texture(0.9, 1.2, 34, (s, w, h) => { s.rect(0, 0, w, h, '#9aa3a0'); s.rect(0, 0, w, 0.07, '#b9c0bd'); s.rect(w / 2 - 0.01, 0.1, 0.03, 0.95, '#79827f'); for (let i = 0; i < 4; i++) for (const x of [0.1, 0.52]) s.rect(x, 0.2 + i * 0.07, 0.28, 0.03, '#79827f'); s.rect(0.12, 0.62, 0.24, 0.3, '#e9dfc4'); s.rect(0.17, 0.68, 0.14, 0.08, '#c4505c'); s.rect(0.58, 0.55, 0.2, 0.2, '#ffd23c'); s.rect(0, h - 0.1, w, 0.1, '#6d7472'); }));
export const crate = (c) => texture(0.9, 0.5, 34, (s, w, h) => { s.rect(0, 0, w, h, '#a8703c'); for (const y of [0.16, 0.32]) s.rect(0, y, w, 0.03, '#7a4a2a'); s.rect(0, 0, 0.07, h, '#8a5a34'); s.rect(w - 0.07, 0, 0.07, h, '#8a5a34'); void c; });
export const heap = (cs) => texture(0.9, 0.7, 34, (s, w, h) => { s.rect(0, 0, w, h, '#7a4a2a'); for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) { const c = cs[(x + y * 2) % cs.length]; s.ell(0.09 + x * 0.145, 0.08 + y * 0.14, 0.075, 0.07, shade(c)); s.ell(0.08 + x * 0.145, 0.07 + y * 0.14, 0.055, 0.05, c); } });
export const lampTex = once(() => texture(0.5, 0.7, 36, (s) => { s.rect(0.22, 0, 0.06, 0.16, INK); s.poly([[0.08, 0.2], [0.42, 0.2], [0.34, 0.12], [0.16, 0.12]], INK); s.poly([[0.1, 0.2], [0.4, 0.2], [0.34, 0.58], [0.16, 0.58]], '#ffeeb0'); s.rect(0.16, 0.56, 0.18, 0.06, INK); }));
export const cooler = once(() => texture(0.9, 0.6, 40, (s, w, h) => { s.rect(0, 0, w, h, '#ece9e4'); s.ell(0.36, 0.3, 0.24, 0.24, '#8d8790'); s.ell(0.36, 0.3, 0.17, 0.17, '#b9b1b0'); s.rect(0.68, 0.1, 0.15, 0.4, '#c9c4cc'); }));
export const bed = once(() => texture(1.2, 0.5, 30, (s, w) => { s.rect(0, 0.3, w, 0.2, '#8a4a34'); for (let i = 0; i < 30; i++) s.ell(rnd(i) * w, 0.1 + rnd(i + 9) * 0.22, 0.08, 0.07, ['#e4525c', '#4c9b57', '#ff9ec4', '#3f8f52', '#ffd86b'][i % 5]); }));
export const dish = once(() => texture(0.8, 0.8, 34, (s) => { s.ell(0.4, 0.36, 0.34, 0.34, '#c9c4cc'); s.ell(0.37, 0.34, 0.28, 0.28, '#e9e6ea'); s.line(0.4, 0.36, 0.62, 0.14, 0.04, '#6d6b7a'); s.rect(0.36, 0.66, 0.08, 0.14, '#6d6b7a'); }));
/** Blankets for a picnic or the beach. */
export const cloth = [['#c4505c', '#fff4e0'], ['#3f6fa3', '#e9e6e0'], ['#e3b54a', '#5f8f6a']].map(([a, b]) => once(() => texture(2, 1.5, 24, (s) => { s.rect(0, 0, 2, 1.5, a); for (let x = 0; x < 8; x++) for (let y = 0; y < 6; y++) if ((x + y) % 2) s.rect(x * 0.25, y * 0.25, 0.25, 0.25, b); })));
/** Low plants: three for grass, and dry grass for earth and sand. */
export const tufts = [['#4c9b57', '#ffffff'], ['#5f8f3a', '#ffd23c'], ['#4c8a50', '#ff9ec4'], ['#a8965a', null]].map(([c, f], k) => once(() => texture(0.9, 0.5, 34, (s) => { for (let i = 0; i < 11; i++) { const x = 0.1 + i * 0.07; s.line(x, 0.5, x + (rnd(i + k * 20) - 0.5) * 0.22, 0.12 + rnd(i + k * 9) * 0.2, 0.035, i % 3 ? c : shade(c)); if (f && i % 3 === 0) s.ell(x + (rnd(i + k * 20) - 0.5) * 0.22, 0.12 + rnd(i + k * 9) * 0.2, 0.05, 0.05, f); } })));
export const mast = once(() => texture(1.4, 2.6, 24, (s) => { s.rect(0.67, 0.1, 0.06, 2.5, '#5d5768'); for (let i = 0; i < 5; i++) s.rect(0.2 + i * 0.05, 0.2 + i * 0.22, 1 - i * 0.1, 0.05, '#5d5768'); }));
/** Washing on a line. Two metres that repeat. */
export const washing = (k) => texture(4, 1.1, 30, (s, w) => { s.rect(0, 0.03, w, 0.035, '#8d8790'); for (let i = 0; i < 6; i++) { const x = 0.12 + i * 0.66, c = ['#ffffff', '#c4505c', '#8fb8d8', '#e8d6b4', '#5f8f6a', '#e3b54a', '#7a5c94', '#f4f1ea'][Math.floor(rnd(i * 3 + k * 11) * 8)], t = Math.floor(rnd(i + k * 7) * 4); if (t === 0) { s.rect(x + 0.12, 0.05, 0.3, 0.5, c); s.rect(x, 0.05, 0.54, 0.16, c); } else if (t === 1) { s.rect(x + 0.05, 0.05, 0.42, 0.12, c); s.rect(x + 0.05, 0.05, 0.17, 0.75, c); s.rect(x + 0.3, 0.05, 0.17, 0.75, c); } else if (t === 2) { s.rect(x, 0.05, 0.56, 0.85, c); s.rect(x, 0.72, 0.56, 0.06, shade(c)); } else for (const q of [0.06, 0.3]) { s.rect(x + q, 0.05, 0.1, 0.24, c); s.rect(x + q, 0.24, 0.17, 0.09, c); } for (const q of [0.1, 0.42]) s.rect(x + q, 0, 0.04, 0.1, '#a8703c'); } });
export const bunting = once(() => texture(3, 0.5, 26, (s) => { s.rect(0, 0, 3, 0.04, '#f4f1ea'); ['#e4525c', '#ffd86b', '#4c9b8f', '#f4f1ea', '#e9964c', '#6d93c3'].forEach((c, i) => s.poly([[i * 0.5 + 0.05, 0.04], [i * 0.5 + 0.45, 0.04], [i * 0.5 + 0.25, 0.46]], c)); }));
export const bulbs = once(() => texture(3, 0.4, 26, (s) => { s.rect(0, 0, 3, 0.04, INK); for (let i = 0; i < 6; i++) { s.rect(i * 0.5 + 0.23, 0.04, 0.05, 0.08, INK); s.ell(i * 0.5 + 0.25, 0.2, 0.08, 0.1, '#ffe48a'); } }));
/** Paintings for the wall at the end of a lane. */
export const murals = [
  (s, w, h) => { s.rect(0, 0, w, h, '#4c8fa8'); for (let i = 0; i < 4; i++) s.bend([[0, h * (0.62 + i * 0.1)], [w * 0.3, h * (0.55 + i * 0.1)], [w * 0.6, h * (0.68 + i * 0.1)], [w, h * (0.58 + i * 0.1)]], 0.14, ['#6fb0c4', '#3a7690', '#8fcadb', '#2f6480'][i]); s.poly([[w * 0.3, h * 0.42], [w * 0.62, h * 0.2], [w * 0.8, h * 0.42], [w * 0.62, h * 0.62]], '#f2932e'); s.poly([[w * 0.36, h * 0.42], [w * 0.14, h * 0.24], [w * 0.14, h * 0.6]], '#d9603a'); s.ell(w * 0.67, h * 0.37, 0.12, 0.12, '#ffffff'); s.ell(w * 0.68, h * 0.37, 0.06, 0.06, INK); },
  (s, w, h) => { s.rect(0, 0, w, h, '#f0c98a'); s.ell(w * 0.5, h * 0.4, h * 0.26, h * 0.26, '#e4704c'); for (let i = 0; i < 5; i++) { const x = w * (0.12 + i * 0.19); s.bend([[x, h], [x + 0.1, h * 0.7], [x, h * (0.48 + (i % 2) * 0.12)]], 0.08, '#3f7f5a'); s.ell(x, h * (0.46 + (i % 2) * 0.12), 0.24, 0.24, i % 2 ? '#c4505c' : '#7a5c94'); s.ell(x, h * (0.46 + (i % 2) * 0.12), 0.1, 0.1, '#ffd86b'); } },
  (s, w, h) => { s.rect(0, 0, w, h, '#6a5a8f'); for (let i = 0; i < 24; i++) s.rect(rnd(i) * w, rnd(i + 50) * h * 0.6, 0.06, 0.06, '#ffeeb0'); s.ell(w * 0.75, h * 0.24, 0.36, 0.36, '#ffe9a8'); s.poly([[0, h], [0, h * 0.7], [w * 0.3, h * 0.48], [w * 0.55, h * 0.74], [w * 0.8, h * 0.56], [w, h * 0.72], [w, h]], '#3f7f8f'); s.ell(w * 0.38, h * 0.72, 0.42, 0.3, '#f4f1ea'); s.ell(w * 0.55, h * 0.62, 0.2, 0.19, '#f4f1ea'); s.poly([[w * 0.55, h * 0.52], [w * 0.57, h * 0.42], [w * 0.61, h * 0.54]], '#f4f1ea'); },
  (s, w, h) => { for (let y = 0; y < h; y += 0.5) for (let x = 0; x < w; x += 0.5) { const c = ['#e4704c', '#f0c98a', '#4c8fa8', '#f4ead8', '#3f6f7f'][Math.floor(rnd(x * 5 + y * 13) * 5)]; s.poly(rnd(x + y * 3) > 0.5 ? [[x, y], [x + 0.5, y], [x, y + 0.5]] : [[x + 0.5, y], [x + 0.5, y + 0.5], [x, y + 0.5]], c); } },
].map((paint) => once(() => texture(3.4, 3, 28, paint)));

// Marks on the ground
export const marks = {
  cover: once(() => texture(0.9, 0.9, 30, (s) => { s.ell(0.45, 0.45, 0.44, 0.44, '#5f5d6b'); s.ell(0.45, 0.45, 0.38, 0.38, '#7d7b8a'); for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) if ((i + k) % 2) s.rect(0.2 + i * 0.1, 0.2 + k * 0.1, 0.08, 0.08, '#6a6877'); })),
  drain: once(() => texture(0.8, 0.45, 40, (s, w, h) => { s.rect(0, 0, w, h, '#5f5d6b'); for (let i = 0; i < 6; i++) s.rect(0.07 + i * 0.12, 0.06, 0.06, h - 0.12, '#2f2d3b'); })),
  puddle: once(() => texture(1.8, 1, 24, (s) => { s.ell(0.8, 0.5, 0.75, 0.4, '#8fa9bf'); s.ell(1.25, 0.6, 0.5, 0.3, '#8fa9bf'); s.ell(0.75, 0.45, 0.5, 0.22, '#b5cadb'); })),
  crack: once(() => texture(1.6, 0.8, 26, (s) => { s.path([[0.05, 0.5], [0.4, 0.35], [0.7, 0.5], [1.1, 0.3], [1.55, 0.4]], 0.035, '#77757f'); s.path([[0.7, 0.5], [0.85, 0.75]], 0.035, '#77757f'); })),
  leaves: once(() => texture(1.8, 1.4, 26, (s) => { for (let i = 0; i < 16; i++) s.rect(rnd(i) * 1.7, rnd(i + 40) * 1.3, 0.1, 0.07, ['#8fae4a', '#c99a3a', '#6f9a45', '#b87a3a'][i % 4]); })),
  chalk: once(() => texture(0.9, 2.6, 26, (s) => { for (let i = 0; i < 6; i++) for (const x of i % 2 ? [0, 0.45] : [0.22]) { s.rect(x, i * 0.43, 0.43, 0.43, '#f4f1ea'); s.rect(x + 0.04, i * 0.43 + 0.04, 0.35, 0.35, '#a9a5b0'); } })),
  patch: once(() => texture(2, 1.4, 16, (s, w, h) => { s.rect(0, 0, w, h, '#7d7b89'); for (let i = 0; i < 40; i++) s.rect(rnd(i) * w, rnd(i + 60) * h, 0.12, 0.06, i % 2 ? '#898796' : '#72707e'); })),
};

// Little shops: a picture on a round sign instead of a name
const icon = {
  loaf: (s) => { s.ell(0.4, 0.42, 0.25, 0.15, '#c98a4e'); for (const x of [0.28, 0.4, 0.52]) s.line(x - 0.03, 0.34, x + 0.03, 0.46, 0.03, '#8a5a34'); },
  cup: (s) => { s.rrect(0.22, 0.32, 0.3, 0.25, 0.05, '#ffffff'); s.ring(0.55, 0.43, 0.08, 0.04, '#ffffff'); for (const x of [0.3, 0.42]) s.bend([[x, 0.28], [x + 0.03, 0.22], [x, 0.16]], 0.03, '#ffffff'); },
  shears: (s) => { s.line(0.26, 0.18, 0.5, 0.5, 0.05, '#ffffff'); s.line(0.54, 0.18, 0.3, 0.5, 0.05, '#ffffff'); s.ring(0.27, 0.56, 0.08, 0.04, '#ffffff'); s.ring(0.53, 0.56, 0.08, 0.04, '#ffffff'); },
  book: (s) => { s.poly([[0.16, 0.26], [0.39, 0.32], [0.39, 0.58], [0.16, 0.52]], '#ffffff'); s.poly([[0.64, 0.26], [0.41, 0.32], [0.41, 0.58], [0.64, 0.52]], '#e9e4dc'); },
  shoe: (s) => { s.poly([[0.18, 0.28], [0.34, 0.28], [0.4, 0.42], [0.62, 0.48], [0.62, 0.56], [0.18, 0.56]], '#ffffff'); s.rect(0.18, 0.56, 0.44, 0.04, INK); },
  key: (s) => { s.ring(0.28, 0.4, 0.11, 0.05, '#ffd86b'); s.rect(0.37, 0.38, 0.27, 0.05, '#ffd86b'); s.rect(0.52, 0.42, 0.05, 0.09, '#ffd86b'); s.rect(0.6, 0.42, 0.04, 0.07, '#ffd86b'); },
  bloom: (s) => { s.rect(0.385, 0.42, 0.04, 0.22, '#7fd08a'); for (const [x, y] of [[0.4, 0.22], [0.52, 0.32], [0.47, 0.45], [0.33, 0.45], [0.28, 0.32]]) s.ell(x, y, 0.08, 0.08, '#ff9ec4'); s.ell(0.4, 0.35, 0.07, 0.07, '#ffd86b'); },
  apple: (s) => { s.ell(0.34, 0.44, 0.14, 0.16, '#ff6f5c'); s.ell(0.46, 0.44, 0.14, 0.16, '#ff6f5c'); s.line(0.4, 0.32, 0.44, 0.18, 0.04, '#8a5a34'); s.ell(0.51, 0.22, 0.08, 0.04, '#7fd08a'); },
  shirt: (s) => { s.poly([[0.28, 0.22], [0.52, 0.22], [0.67, 0.34], [0.59, 0.43], [0.53, 0.38], [0.53, 0.6], [0.27, 0.6], [0.27, 0.38], [0.21, 0.43], [0.13, 0.34]], '#ffffff'); },
  bowl: (s) => { s.inside(0.1, 0.4, 0.6, 0.3, () => s.ell(0.4, 0.4, 0.24, 0.2, '#ffffff')); s.line(0.42, 0.38, 0.62, 0.14, 0.03, '#ffd86b'); s.line(0.36, 0.38, 0.52, 0.12, 0.03, '#ffd86b'); },
  spanner: (s) => { s.line(0.26, 0.56, 0.52, 0.28, 0.08, '#ffffff'); s.ring(0.55, 0.25, 0.1, 0.06, '#ffffff'); },
  specs: (s) => { s.ring(0.27, 0.4, 0.11, 0.04, '#ffffff'); s.ring(0.53, 0.4, 0.11, 0.04, '#ffffff'); s.rect(0.36, 0.37, 0.08, 0.04, '#ffffff'); },
};
export const badge = (kind, back) => texture(0.8, 0.8, 40, (s) => { s.ell(0.4, 0.4, 0.4, 0.4, '#f4f1ea'); s.ell(0.4, 0.4, 0.36, 0.36, back); icon[kind](s); });
const chair = (s, w) => { S.counter()(s, w); s.rect(0.55, 0.6, 0.6, 0.7, '#a9c4d8'); s.rect(0.6, 0.65, 0.25, 0.6, '#cfe2e8'); s.rrect(0.65, 1.4, 0.4, 0.45, 0.06, '#c4505c'); s.rect(0.82, 1.85, 0.07, 0.35, '#8d8790'); };
const shoes = (s, w) => { for (let r = 0; r < 3; r++) { s.rect(0.27, 1.02 + r * 0.55, w - 0.14, 0.06, '#8a5a34'); for (let i = 0; i < w * 2 - 1; i++) { const x = 0.42 + i * 0.48, y = 1.02 + r * 0.55, c = ['#5b3a2c', '#2b2a38', '#c4505c', '#e8d6b4', '#3f6fa3'][(i + r * 2) % 5]; s.poly([[x, y - 0.24], [x + 0.13, y - 0.24], [x + 0.18, y - 0.11], [x + 0.34, y - 0.07], [x + 0.34, y], [x, y]], c); } } };
const tools = (s, w) => { for (let i = 0; i < w * 2.4 - 1; i++) { const x = 0.5 + i * 0.4; s.rect(x - 0.02, 0.55 + (i % 2) * 0.1, 0.05, 0.6, '#a8703c'); s.rect(x - 0.1, 0.5 + (i % 2) * 0.1, 0.2, 0.12, i % 3 ? '#8d97a6' : '#c4505c'); s.rrect(x - 0.14, 1.55, 0.28, 0.4, 0.04, ['#3f6fa3', '#e3b54a', '#4c9b57'][i % 3]); } s.rect(0.27, 1.95, w - 0.14, 0.06, '#8a5a34'); };
const frames = (s, w) => { for (let r = 0; r < 3; r++) for (let i = 0; i < w * 1.8 - 1; i++) { const x = 0.6 + i * 0.52, y = 0.7 + r * 0.5; for (const q of [-0.1, 0.1]) s.ring(x + q, y, 0.08, 0.03, ['#2b2a38', '#8a4a1f', '#c4505c'][(i + r) % 3]); } };
const blooms = S.goods(['#ff9ec4', '#e4525c', '#ffd86b', '#ffffff', '#b86bc9'], 0.13, 0.16);
/** What each little shop sells: icon, colour, window, and the boxes in front. */
export const SHOPS = {
  bakery: ['loaf', '#8a5230', bread], cafe: ['cup', '#4a3a34', S.counter(), 'tables'], barber: ['shears', '#2f5f7a', chair], books: ['book', '#5a4a6d', books, 'books'], shoes: ['shoe', '#7a4a34', shoes], keys: ['key', '#3b4a5a', tools], flowers: ['bloom', '#3f6f5a', blooms, 'flowers'],
  fruit: ['apple', '#4f7a45', fruit, 'fruit'], clothes: ['shirt', '#a0485a', clothes], hardware: ['spanner', '#55606d', tools, 'tins'], specs: ['specs', '#3f7f8f', frames], sweets: ['cup', '#b0607a', sweets], jars: ['bowl', '#8a6a3a', jars], butcher: ['bowl', '#8a3a3a', meats],
  noodles: ['bowl', '#a83a34', bowls(), 'stools'], dumplings: ['bowl', '#b0703a', buns(), 'stools'], roast: ['bowl', '#8a2f2c', roast()], sticks: ['bowl', '#a8502c', sticks(), 'stools'], rice: ['bowl', '#3f7a5a', bowls('#f4ead0', ['#4c9b57', '#e4525c', '#ffd86b']), 'stools'],
};

// What is normal where. people: skins, hair, then what they wear.
const DARK = ['#262531', '#3b2a26', '#262531'], MIX = ['#5b3a2c', '#262531', '#8a4a1f', '#d9b36a', '#b9b1b0', '#3b2a26'], FAIR = ['#d9b36a', '#5b3a2c', '#e8cf94', '#8a4a1f', '#b9b1b0', '#a8602c'];
const EUROPE = { skins: ['#f0c7a4', '#e8b48c', '#f4d3b4', '#8a5a3c', '#d9a47c'], hairs: MIX, shops: ['bakery', 'cafe', 'barber', 'books', 'shoes', 'keys', 'flowers', 'fruit', 'clothes', 'hardware', 'specs', 'sweets', 'butcher', 'cafe'], cars: ['hatch', 'city', 'estate', 'crossover', 'electric', 'van'], bikes: 0.5, washing: 0.15, coolers: 0, chimneys: 0.7, smoke: 0.3, flowers: 0.3, moto: 0.1, dish: 0.05, dogs: 1, trim: '#6d6b7a' };
const NORTH = { ...EUROPE, skins: ['#f4d3b4', '#f0c7a4', '#f4d3b4', '#a8724c'], hairs: FAIR, bikes: 0.8, washing: 0 };
const SOUTH = { ...EUROPE, skins: ['#e8b48c', '#d9a47c', '#f0c7a4', '#e0ac84'], washing: 0.7, coolers: 0.25, chimneys: 0.4, smoke: 0, flowers: 0.45, moto: 0.5, bikes: 0.2 };
const BALKAN = { ...EUROPE, skins: ['#e8b48c', '#f0c7a4', '#d9a47c'], washing: 0.5, coolers: 0.4, bikes: 0.25, dish: 0.25, cars: ['hatch', 'estate', 'city', 'sedan', 'hatch', 'van'] };
const EASTERN = { ...EUROPE, skins: ['#f0c7a4', '#f4d3b4', '#e8b48c'], hairs: FAIR, washing: 0.2, coolers: 0.2, bikes: 0.25, cars: ['sedan', 'hatch', 'crossover', 'estate', 'van'] };
const HEAT = { chimneys: 0, smoke: 0, dogs: 0.3, coolers: 0.7, washing: 0.8, flowers: 0.12, dish: 0.15, moto: 0.9, bikes: 0.3 };
const EAST = { ...EUROPE, ...HEAT, skins: ['#f0cba0', '#e8bd94', '#f4d6b0'], hairs: [...DARK, '#8d8790', '#5b3a2c'], shops: ['noodles', 'dumplings', 'roast', 'fruit', 'clothes', 'specs', 'barber', 'cafe', 'hardware', 'shoes', 'sticks'], cars: ['sedan', 'electric', 'crossover', 'electric', 'van'], bikes: 0.5, dogs: 0.6 };
const JAPAN = { ...EAST, cars: ['city', 'city', 'hatch', 'van', 'sedan'], coolers: 0.4, moto: 0.25, bikes: 0.9, washing: 0.5, lht: true };
const TROPIC = { ...EAST, skins: ['#d9a47c', '#c98f66', '#e0b088'], shops: ['rice', 'noodles', 'sticks', 'fruit', 'barber', 'clothes', 'hardware', 'cafe', 'shoes', 'jars'], hats: ['brim', 'cap'], cars: ['pickup', 'city', 'sedan', 'van', 'hatch'] };
const MUSLIM = { ...TROPIC, wears: [{ hat: 'scarf', wear: 'skirt', long: false }, {}, {}, { hat: 'scarf', wear: 'gown' }] };
const INDIA = { ...TROPIC, skins: ['#a8724c', '#8f5c3c', '#b98058', '#c98f66'], hairs: DARK, shops: ['fruit', 'jars', 'sweets', 'clothes', 'barber', 'books', 'hardware', 'rice', 'shoes'], wears: [{ wear: 'sari', long: true }, {}, { wear: 'wrap' }, {}, { wear: 'sari', long: true }, {}], cars: ['hatch', 'city', 'sedan', 'suv', 'hatch'], hats: [], dogs: 1, lht: true };
const BENGAL = { ...INDIA, wears: [{ wear: 'sari', long: true }, { wear: 'wrap' }, {}, { hat: 'scarf', wear: 'gown' }, { wear: 'wrap' }, {}] };
const TURKEY = { ...BALKAN, wears: [{}, {}, {}, { hat: 'scarf', wear: 'skirt' }, {}, {}] };
const LEVANT = { ...BALKAN, ...HEAT, skins: ['#d9a47c', '#c98f66', '#e0b088', '#b98058'], hairs: DARK, moto: 0.3, bikes: 0.1, coolers: 0.5, dish: 0.4, shops: ['fruit', 'sweets', 'jars', 'bakery', 'barber', 'clothes', 'shoes', 'hardware', 'cafe'], wears: [{ hat: 'scarf', wear: 'skirt' }, {}, {}, {}, { hat: 'scarf' }, {}] };
const AFRICA = { ...EUROPE, ...HEAT, skins: ['#6d4430', '#5a3826', '#7d5038', '#4c3022'], hairs: ['#262531', '#262531', '#2f2622'], coolers: 0.3, moto: 0.5, bikes: 0.15, dish: 0.2, shops: ['fruit', 'barber', 'clothes', 'hardware', 'shoes', 'rice', 'jars', 'cafe'], tops: ['#e3b54a', '#c4505c', '#4c9b57', '#3f6fa3', '#d9793a', '#f4f1ea', '#7a5c94'], cars: ['sedan', 'van', 'suv', 'hatch', 'pickup'] };
const LATIN = { ...SOUTH, skins: ['#d9a47c', '#c98f66', '#e8b48c', '#b98058'], hairs: [...DARK, '#5b3a2c'], chimneys: 0, coolers: 0.15, washing: 0.4, moto: 0.4, dogs: 1, shops: ['bakery', 'fruit', 'barber', 'clothes', 'shoes', 'hardware', 'cafe', 'flowers', 'butcher'], cars: ['hatch', 'sedan', 'city', 'pickup', 'van'] };
const ANDES = { ...LATIN, skins: ['#c98f66', '#b98058', '#d9a47c'], hairs: DARK, coolers: 0, moto: 0.15, wears: [{ hat: 'brim', wear: 'skirt', long: true }, {}, {}, {}, { hat: 'brim' }, {}] };
const AMERICA = { ...EUROPE, skins: ['#f0c7a4', '#8a5a3c', '#d9a47c', '#6d4430', '#e8b48c'], cars: ['suv', 'pickup', 'sedan', 'coupe', 'suv'], bikes: 0.1, coolers: 0.5, chimneys: 0, smoke: 0, washing: 0 };
const LANDS = {
  europe: [EUROPE, 'paris brussels antwerp berlin hamburg frankfurt munich zurich bern vienna prague bratislava budapest zagreb ljubljana luxembourg cologne bruges strasbourg salzburg dresden bremen lucerne krumlov vaduz lyon bordeaux toulouse ghent leipzig nuremberg graz brno geneva'], britain: [{ ...EUROPE, lht: true }, 'london edinburgh dublin galway glasgow liverpool belfast cork york'], dutch: [{ ...NORTH, bikes: 1 }, 'amsterdam rotterdam copenhagen utrecht hague aarhus'], north: [NORTH, 'stockholm oslo helsinki reykjavik gothenburg rovaniemi bergen torshavn turku tromso'], baltic: [EASTERN, 'vilnius riga tallinn krakow gdansk warsaw minsk kyiv frankivsk petersburg moscow wroclaw lviv poznan kaunas'],
  south: [SOUTH, 'lisbon porto madrid barcelona rome athens thessaloniki naples marseille seville florence split nice funchal palermo bilbao bologna milan valencia granada dubrovnik santorini monaco sanmarino aveiro andorra turin verona genoa matera malaga cordoba coimbra rhodes'], cyprus: [{ ...SOUTH, lht: true }, 'nicosia valletta'], balkan: [BALKAN, 'bucharest sarajevo podgorica kotor belgrade nis sofia skopje tirana tbilisi pristina chisinau yerevan baku sibiu plovdiv mostar zadar ohrid brasov'], greenland: [{ ...NORTH, bikes: 0, skins: ['#d9a47c', '#e0b088', '#f0c7a4', '#c98f66'], hairs: DARK }, 'nuuk'], mongolia: [{ ...BALKAN, skins: ['#e0b088', '#d9a47c', '#e8bd94'], hairs: DARK }, 'ulaanbaatar almaty bishkek'], turkey: [TURKEY, 'istanbul ankara'],
  east: [EAST, 'seoul busan beijing shanghai guangzhou shenzhen taipei'], japan: [JAPAN, 'tokyo osaka kyoto sapporo'], hongkong: [{ ...EAST, lht: true, bikes: 0 }, 'hongkong'], north_korea: [{ ...EAST, shops: [], coolers: 0, moto: 0, washing: 0, dogs: 0, cars: ['sedan'], traffic: 1 }, 'pyongyang'],
  tropic: [TROPIC, 'phnompenh manila cebu siemreap'], thai: [{ ...TROPIC, lht: true }, 'bangkok chiangmai'], viet: [{ ...TROPIC, hats: ['cone', 'cap'], skins: ['#e0b088', '#d9a47c', '#e8bd94'] }, 'hanoi saigon hoian'], malay: [{ ...MUSLIM, lht: true }, 'kualalumpur jakarta penang yogyakarta'], singapore: [{ ...TROPIC, lht: true, moto: 0.2, cars: ['sedan', 'hatch', 'crossover', 'electric'] }, 'singapore'],
  india: [INDIA, 'mumbai delhi jaipur varanasi kochi'], lanka: [{ ...INDIA }, 'colombo portlouis'], bengal: [BENGAL, 'kolkata dhaka'], pakistan: [{ ...BENGAL, wears: [{ wear: 'gown', hat: 'scarf' }, {}, { wear: 'gown' }, {}, {}] }, 'karachi lahore'],
  arabia: [{ ...MUSLIM, skins: ['#c98f66', '#b98058', '#a8724c'], hairs: DARK, washing: 0, moto: 0, bikes: 0, dogs: 0, cars: ['suv', 'sedan', 'pickup', 'suv'], tops: ['#f4f1ea', '#2b2a38'], wears: [{ wear: 'gown', hat: 'scarf', top: '#ffffff', hatC: '#f4f1ea' }, { wear: 'gown', hat: 'scarf', top: '#2b2a38', hatC: '#2b2a38' }, { wear: 'gown', top: '#f4f1ea', hat: 'scarf', hatC: '#e8c4c4' }, {}] }, 'riyadh'],
  venice: [{ ...SOUTH, moto: 0, bikes: 0 }, 'venice'], asia_middle: [{ ...BALKAN, skins: ['#e0b088', '#d9a47c', '#e8bd94'], hairs: DARK, bikes: 0.2 }, 'tashkent samarkand bukhara'], nepal: [{ ...INDIA, skins: ['#d9a47c', '#c98f66', '#b98058'], wears: [{ wear: 'sari', long: true }, {}, {}, {}, {}, {}] }, 'kathmandu'],
  gulf: [{ ...MUSLIM, skins: ['#c98f66', '#b98058', '#a8724c', '#e8bd94', '#8f5c3c'], hairs: DARK, washing: 0, moto: 0.2, bikes: 0.1, dogs: 0, cars: ['suv', 'sedan', 'pickup', 'suv'], wears: [{ wear: 'gown', hat: 'scarf', top: '#ffffff', hatC: '#f4f1ea' }, {}, { wear: 'gown', hat: 'scarf', top: '#2b2a38', hatC: '#2b2a38' }, {}, {}] }, 'dubai muscat doha'], burma: [{ ...TROPIC, moto: 0, wears: [{ wear: 'wrap' }, { wear: 'wrap', long: true }, {}, { wear: 'wrap' }, { wear: 'wrap', long: true }, {}] }, 'yangon'],
  levant: [LEVANT, 'amman beirut cairo'], maghreb: [{ ...LEVANT, moto: 0.7, wears: [{ wear: 'gown', hat: 'scarf' }, {}, {}, { wear: 'gown' }, {}, {}] }, 'marrakesh tunis algiers fes chefchaouen'],
  africa: [AFRICA, 'accra lagos dakar addis kigali mindelo'], madagascar: [{ ...AFRICA, skins: ['#8f5c3c', '#a8724c', '#b98058', '#7d5038'] }, 'antananarivo'], africa_left: [{ ...AFRICA, lht: true }, 'nairobi kampala'], swahili: [{ ...AFRICA, lht: true, wears: [{ wear: 'gown', hat: 'scarf' }, {}, { hat: 'cap' }, {}, { hat: 'scarf', wear: 'skirt' }, {}] }, 'zanzibar'],
  africa_south: [{ ...AFRICA, skins: ['#6d4430', '#5a3826', '#8a5a3c', '#e8b48c', '#a8724c'], lht: true, moto: 0.1, cars: ['hatch', 'pickup', 'sedan', 'suv', 'van'] }, 'capetown johannesburg maputo'],
  namibia: [{ ...AFRICA, skins: ['#6d4430', '#5a3826', '#8a5a3c', '#e8b48c'], lht: true, moto: 0, cars: ['pickup', 'suv', 'hatch', 'pickup'] }, 'windhoek'], lao: [{ ...TROPIC, wears: [{ wear: 'wrap', long: true }, {}, {}, { wear: 'wrap', long: true }, {}, {}] }, 'luangprabang'], panama: [{ ...LATIN, skins: ['#c98f66', '#8a5a3c', '#e8b48c', '#a8724c'], moto: 0.1, cars: ['suv', 'pickup', 'sedan', 'crossover'] }, 'panama'],
  andes: [ANDES, 'cusco lapaz quito'], latin: [LATIN, 'bogota medellin mexicocity lima antigua cartagena valparaiso ushuaia oaxaca sanjose'], southcone: [{ ...LATIN, skins: ['#e8b48c', '#d9a47c', '#f0c7a4'], hairs: MIX, moto: 0.2 }, 'buenosaires montevideo santiago'], brazil: [{ ...LATIN, skins: ['#c98f66', '#8a5a3c', '#e8b48c', '#6d4430', '#a8724c'] }, 'rio salvador saopaulo brasilia'],
  cuba: [{ ...LATIN, skins: ['#c98f66', '#8a5a3c', '#e8b48c', '#6d4430'], shops: ['bakery', 'barber', 'fruit', 'cafe', 'shoes'], cars: ['sedan', 'city', 'hatch'], bikes: 0.5, coolers: 0.1, dish: 0 }, 'havana sanjuan'],
  canada: [{ ...AMERICA, bikes: 0.4, coolers: 0.2 }, 'toronto montreal vancouver'], oceania: [{ ...EUROPE, skins: ['#f0c7a4', '#f4d3b4', '#e8b48c', '#a8724c', '#f0cba0'], lht: true, cars: ['suv', 'pickup', 'hatch', 'sedan', 'crossover'], bikes: 0.3, chimneys: 0.2, smoke: 0, washing: 0, coolers: 0.2 }, 'sydney melbourne auckland wellington'],
  arctic: [{ ...NORTH, bikes: 0.1, dogs: 1, moto: 0, washing: 0, cars: ['pickup', 'suv', 'van', 'suv'] }, 'longyearbyen'],
  iran: [{ ...MUSLIM, skins: ['#e8bd94', '#d9a47c', '#e0b088'], hairs: DARK, bikes: 0.3, dogs: 0, cars: ['sedan', 'hatch', 'sedan'] }, 'isfahan'],
  china: [{ ...EAST, moto: 0.6 }, 'xian macau harbin chengdu'],
  bhutan: [{ ...INDIA, skins: ['#d9a47c', '#c98f66', '#e0b088'], wears: [{ wear: 'gown' }, {}, { wear: 'gown', top: '#8a3f3a' }, {}, {}, {}] }, 'thimphu'],
  turkmen: [{ ...BALKAN, skins: ['#e0b088', '#d9a47c', '#e8bd94'], hairs: DARK, shops: [], washing: 0, dogs: 0, bikes: 0, moto: 0, cars: ['sedan', 'suv', 'sedan'] }, 'ashgabat'],
  maldives: [{ ...MUSLIM, skins: ['#a8724c', '#8f5c3c', '#b98058'], hairs: DARK, lht: true, moto: 1, dogs: 0 }, 'male'],
  suriname: [{ ...LATIN, skins: ['#6d4430', '#8a5a3c', '#a8724c', '#c98f66', '#e8b48c'], lht: true, moto: 0.3 }, 'paramaribo'],
  curacao: [{ ...LATIN, skins: ['#6d4430', '#8a5a3c', '#a8724c', '#e8b48c'], moto: 0.1 }, 'willemstad kingston nassau'],
  egypt: [{ ...LEVANT, skins: ['#b98058', '#a8724c', '#8f5c3c'], hairs: DARK, wears: [{ wear: 'gown', top: '#c9d4dc' }, {}, { wear: 'gown', top: '#8fa3a8' }, {}, {}] }, 'luxor'],
  fiji: [{ ...LATIN, skins: ['#6d4430', '#8a5a3c', '#7d5038', '#a8724c'], hairs: DARK, lht: true, moto: 0, wears: [{ wear: 'wrap' }, {}, { wear: 'wrap', long: true }, {}, {}, {}] }, 'suva'],
  punjab: [{ ...INDIA, skins: ['#b98058', '#c98f66', '#a8724c', '#d9a47c'], wears: [{ hat: 'scarf', hatC: '#f2832e' }, { wear: 'sari', long: true }, { hat: 'scarf', hatC: '#2f5a9a' }, { wear: 'gown', hat: 'scarf', hatC: '#d84a8a' }, { hat: 'scarf', hatC: '#c8283a' }, {}] }, 'amritsar'],
  polynesia: [{ ...LATIN, skins: ['#a8724c', '#b98058', '#8a5a3c', '#c98f66', '#e8b48c'], hairs: DARK, moto: 0.4, wears: [{ wear: 'wrap' }, {}, {}, { wear: 'wrap', long: true }, {}, {}] }, 'papeete'],
  america: [AMERICA, 'honolulu vegas newyork chicago miami neworleans sanfrancisco quebec washington seattle boston nashville'],
};
/** Places with rules of their own: only: what may be added ('people', 'ground', 'things', 'air'). */
const RULES = { budapest: [], moscow: ['people'], riga: ['people'], munich: ['people', 'air'], istanbul: ['people', 'air'], frankfurt: ['people', 'things', 'air'], osaka: ['people', 'walls', 'things', 'lanes', 'ground'], athens: ['people', 'air'], podgorica: ['people', 'air'] };
export const ALL = ['people', 'walls', 'things', 'lanes', 'ground', 'air', 'cars'];
export function landOf(id) { const l = Object.values(LANDS).find(([, ids]) => ids.split(' ').includes(id))?.[0] ?? EUROPE; return { ...l, unknown: !Object.values(LANDS).some(([, ids]) => ids.split(' ').includes(id)), may: new Set(RULES[id] ?? ALL) }; }
const TOPS = ['#3f6fa3', '#c4505c', '#5f8f6a', '#e8d6b4', '#7a5c94', '#3b3848', '#e3b54a', '#f4f1ea', '#d9793a', '#8fb8c8'], LEGS = ['#3c4a78', '#2b2a38', '#6d5a48', '#4f5a68', '#8a8078'];
/** A few dozen passers-by would need too many pictures, so a city has twelve faces of its own and two children. */
export function townsfolk(land, seed) {
  const pick = (l, n) => l[Math.floor(rnd(seed + n) * l.length)];
  return Array.from({ length: 14 }, (_, i) => { const kid = i > 11, w = kid ? {} : land.wears?.[i % land.wears.length] ?? {}, lady = i % 2 === 0, skin = pick(land.skins, i * 7), hair = pick(land.hairs, i * 5 + 1), light = (c) => parseInt(c.slice(3, 5), 16); return human({ skin, hair: light(skin) < 0xa0 && light(hair) > 0x48 && parseInt(hair.slice(1, 3), 16) - parseInt(hair.slice(5, 7), 16) > 0x28 ? '#241c22' : hair, top: pick(land.tops ?? TOPS, i * 3 + 2), legs: w.wear === 'sari' ? pick(TOPS, i * 11) : pick(LEGS, i * 13), long: lady, wear: kid ? 'shorts' : lady && i % 4 === 0 ? 'skirt' : 'trousers', bag: [null, 'hand', 'back', null, null, 'hand', null][(i + seed) % 7], hat: land.hats?.length && i % 4 === 1 ? pick(land.hats, i) : i === 5 ? 'cap' : undefined, hatC: pick(['#e9e6da', '#c4505c', '#3f6fa3', '#e3c98a'], i * 17), size: kid ? 0.7 : 0.94 + rnd(seed + i * 19) * 0.1, ...w }); });
}
export { flat, once, shade };
const awnings = new Map();
export const awning = (c) => { if (!awnings.has(c)) awnings.set(c, texture(1.6, 1, 24, (s) => { for (let a = 0; a < 1.6; a += 0.8) { s.rect(a, 0, 0.4, 1, c); s.rect(a + 0.4, 0, 0.4, 1, '#fff4e0'); } s.rect(0, 0.88, 1.6, 0.12, shade(c)); })); return awnings.get(c); };
