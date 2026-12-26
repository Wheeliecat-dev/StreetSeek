// What every place shares: pictures, common things, and the tools to build with.
import { INK, Surf, rnd } from './gfx.mjs';

export function texture(w, h, ppm, draw) {
  const s = new Surf(Math.round(w * ppm), Math.round(h * ppm));
  s.s = ppm;
  draw(s, w, h);
  return { levels: [{ w: s.w, h: s.h, d: s.d }] }; // the graphics card makes the smaller copies

}
export const plain = (c) => texture(1, 1, 2, (s) => s.rect(0, 0, 1, 1, c));

export const shadow = texture(4, 4, 8, (s) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const q = Math.hypot(x - 15.5, y - 15.5) / 16; if (q < 0.72 || (q < 1 && (x + y) % 2)) s.px(x, y, '#756a86'); } });
export const pigeon = texture(0.6, 0.5, 40, (s) => { s.ell(0.27, 0.28, 0.2, 0.13, '#8d8ba6'); s.poly([[0.02, 0.2], [0.2, 0.22], [0.15, 0.36]], '#6d6b88'); s.ell(0.46, 0.14, 0.08, 0.08, '#6d6b88'); s.rect(0.42, 0.2, 0.08, 0.08, '#4fae9a'); s.rect(0.53, 0.13, 0.06, 0.03, '#f2b84a'); s.rect(0.24, 0.4, 0.025, 0.1, '#e4525c'); s.rect(0.32, 0.4, 0.025, 0.1, '#e4525c'); });
/** The other beat of its wings. */
export const pigeonDown = texture(0.6, 0.5, 40, (s) => { s.ell(0.27, 0.22, 0.2, 0.09, '#8d8ba6'); s.poly([[0.16, 0.2], [0.36, 0.2], [0.2, 0.48]], '#a5a3bd'); s.poly([[0.28, 0.22], [0.42, 0.22], [0.38, 0.42]], '#6d6b88'); s.ell(0.47, 0.16, 0.07, 0.07, '#6d6b88'); s.rect(0.54, 0.16, 0.05, 0.025, '#f2b84a'); });
export const pigeonFly = texture(0.6, 0.5, 40, (s) => { s.poly([[0.1, 0], [0.34, 0.24], [0.2, 0.3]], '#a5a3bd'); s.poly([[0.42, 0], [0.4, 0.28], [0.26, 0.28]], '#6d6b88'); s.ell(0.27, 0.3, 0.2, 0.09, '#8d8ba6'); s.ell(0.47, 0.24, 0.07, 0.07, '#6d6b88'); s.rect(0.54, 0.24, 0.05, 0.025, '#f2b84a'); });
export const plant = texture(1, 1.7, 30, (s) => { s.poly([[0.2, 1.05], [0.8, 1.05], [0.7, 1.7], [0.3, 1.7]], '#c5613b'); s.rect(0.15, 1, 0.7, 0.14, '#e07f52'); s.ell(0.5, 0.6, 0.42, 0.48, '#3f8f52'); s.ell(0.42, 0.5, 0.28, 0.3, '#5fb866'); for (let i = 0; i < 8; i++) s.rect(0.15 + rnd(i) * 0.7, 0.25 + rnd(i + 9) * 0.65, 0.07, 0.07, i % 2 ? '#ff9ec4' : '#ff6f7d'); });

export { LIGHT, face };
/** Which way a wall faces: its points are counted from its own left end, so u runs right and out comes towards you. */
const face = {
  R: (at, a, b) => (u, y, out = 0) => [at - out, y, b - u],
  L: (at, a) => (u, y, out = 0) => [at + out, y, a + u],
  S: (at, a) => (u, y, out = 0) => [a + u, y, at - out],
  N: (at, a, b) => (u, y, out = 0) => [b - u, y, at + out],
};
const LIGHT = { R: 1, L: 0.8, S: 0.9, N: 0.86 };

/** Builds something that spread() must move in one piece, such as a tram or a station. */
export function whole(K, build) { const lists = [K.quads, K.sprites, K.solid], from = lists.map((l) => l.length); build(); (K.quads.whole ??= []).push(lists.flatMap((l, i) => l.slice(from[i]))); }

/** An empty place, with the tools to fill it. x is right, y is up, z is away from you at the start. Metres. */
export function kit() {
  const quads = [], sprites = [], solid = [];
  /** One flat piece: corners from top left, clockwise. uv is how often the picture repeats. */
  function quad(tex, p, { light = 1, clue, sway = 0, uv = [1, 1], flat } = {}) { const q = { tex, p, light, clue, sway, uv, flat }; quads.push(q); return q; }
  const put = (P, tex, u, y, w, h, out, o) => quad(tex, [P(u, y + h, out), P(u + w, y + h, out), P(u + w, y, out), P(u, y, out)], o);
  function box(P, tex, u, y, w, h, o0, o1, light, o = {}) { const n = quads.length;
    put(P, tex, u, y, w, h, o1, { ...o, light });
    // A menu that stands free has its text on both sides.
    if (o.clue === 'menu' && o0 < 0) quad(tex, [P(u + w, y + h, o0), P(u, y + h, o0), P(u, y, o0), P(u + w, y, o0)], { ...o, light: light * 0.9 });
    quad(o.top ?? tex, [P(u, y + h, o0), P(u + w, y + h, o0), P(u + w, y + h, o1), P(u, y + h, o1)], { ...o, light });
    quad(o.top ?? tex, [P(u, y, o0), P(u + w, y, o0), P(u + w, y, o1), P(u, y, o1)], { ...o, light: light * 0.6 });
    for (const x of [u, u + w]) quad(o.side ?? tex, [P(x, y + h, o0), P(x, y + h, o1), P(x, y, o1), P(x, y, o0)], { ...o, light: light * 0.85 });
    (quads.boxes ??= []).push(quads.slice(n));
  }
  const floor = (tex, x0, x1, z0, z1, y, w, d, o = {}) => quad(tex, [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], { uv: [(x1 - x0) / w, (z1 - z0) / d], flat: 1, ...o });
  /** A dark patch under something that stands on the ground. */
  const dark = (x0, x1, z0, z1, y = 0.02) => quad(shadow, [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], { flat: 1 });
  /** Something that always turns towards you. */
  const sprite = (tex, x, y, z, w, h, o = {}) => { const s = { tex, x, y, z, w, h, light: 1, ...o }; sprites.push(s); return s; };
  const flock = (places) => places.map(([x, z, y = 0], i) => ({ i, home: [x, z, y], up: 0, s: sprite(pigeon, x, y, z, 0.48, 0.4) }));
  /** Someone who goes up and down between z0 and z1 for ever, and steps aside when you stand in the way. */
  const goers = [], stroll = (who, x, z0, z1, y, { speed = 1.1, from = (z0 + z1) / 2, dir = 1, ...o } = {}) => goers.push({ who, x, z0, z1, speed, dir, gone: 0, s: sprite(who.front[0], x, y, from, who.w, who.h, o) });
  const tick = (dt, me) => { for (const g of goers) { const { s } = g, ahead = (me.z - s.z) * g.dir; const near = Math.abs(me.x - g.x) < 1.1 && ahead > -0.8 && ahead < 1.2 + g.speed * 1.2, to = near ? me.x + (g.x < me.x ? -1.1 : 1.1) : g.x; s.x += Math.max(-1.6 * dt, Math.min(1.6 * dt, to - s.x)); s.z += g.dir * g.speed * dt; g.gone += g.speed * dt; if (s.z > g.z1) g.dir = -1; if (s.z < g.z0) g.dir = 1; const step = ahead > 0 ? g.who.front : g.who.back; s.tex = step[Math.floor(g.gone * 1.8) % step.length]; } };
  return { quads, sprites, solid, quad, put, box, floor, dark, sprite, flock, stroll, tick };
}
