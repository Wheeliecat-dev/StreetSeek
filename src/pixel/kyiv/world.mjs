// A street of panel flats on the low left bank of the Dnipro in Kyiv, in May. x is right, z runs to the river. Metres.
import * as A from './art.mjs';
import { LIGHT, face, kit } from '../common.mjs';
import * as L0 from '../landmarks.mjs';
import { close, facade, flat } from '../street.mjs';
export { ANSWER, CLUES } from './clues.mjs';

const { quads, sprites, solid, quad, put, box, floor, dark, sprite, flock } = kit();
export { quads, sprites, solid };
const rnd = (n) => { const x = Math.sin(n * 91.7 + 47.3) * 9631.7; return x - Math.floor(x); };

/** A block of flats, with all four sides. R looks at the street from the right, L from the left. */
function block(x0, x1, z0, z1, { floors, wall, low, tint, seed, sides = {}, clue = 'flats' }) {
  const h = A.heightOf(floors), walls = { R: face.R(x0, z0, z1), L: face.L(x1, z0, z1), S: face.S(z0, x0, x1), N: face.N(z1, x0, x1) };
  for (const [k, P] of Object.entries(walls)) {
    const w = 'RL'.includes(k) ? z1 - z0 : x1 - x0, o = sides[k] ?? { blind: true }, light = LIGHT[k];
    if (o === 'none') continue;
    put(P, A.panels(w, { floors, wall, low, tint, seed: seed + k.charCodeAt(0), ...o }), 0, 0, w, h, 0, { light, clue });
    const b = w / Math.max(1, Math.round(w / A.BAY));
    for (const i of o.balconies ?? []) for (let f = 1; f < floors; f++) { const t = A.balcony[Math.floor(rnd(seed + i * 5 + f * 3 + k.charCodeAt(0)) * A.balcony.length)]; box(P, t, i * b + 0.2, A.BASE + f * A.FLOOR + 0.1, 2.6, 2.4, 0, 1.1, light, { clue, top: A.concrete }); }
  }
  quad(A.roofTop, [[x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0]]);
  return walls;
}
const grey = { wall: '#e6ddd3', low: '#c9beb6', tint: '#f0c9a0' }, blue = { wall: '#d3dde4', low: '#b2bfcb', tint: '#f3e3b8' }, brick = { wall: '#f0dcc3', low: '#d6b99b', tint: '#cfe0d0' }, rose = { wall: '#ecd3c8', low: '#cfafa5', tint: '#d5dde8' };

// Left, in the shade
block(-24, -12, -8, 13, { ...grey, floors: 9, seed: 3, sides: { L: { balconies: [1, 3, 5] }, N: {} } });
block(-24, -12, 19, 34, { ...blue, floors: 9, seed: 8, sides: { L: { balconies: [0, 2, 4] }, S: {} } });
// Right, in the sun: old flats of five floors with a shop, a way into the yard, then nine floors
const shop = block(10, 20, -8, 13, { ...brick, floors: 5, seed: 5, sides: { R: { balconies: [0, 2, 4, 6] }, L: { balconies: [0, 4], stairs: [2] }, N: {} } });
block(10, 20, 18, 34, { ...grey, floors: 9, seed: 11, sides: { R: { balconies: [1, 3] }, L: { balconies: [0, 2, 4] }, S: {} } });
// Around the yard, and behind you
block(41, 52, -14, 31, { ...rose, floors: 9, seed: 21, sides: { R: { balconies: [1, 4, 7, 10, 13] }, N: { balconies: [1] } } });
block(57, 68, -14, 31, { ...blue, floors: 9, seed: 27, sides: { R: {}, L: {}, N: { balconies: [2] } } });
// Left along the river: flats with a painted end wall, on a second yard
const painted = block(-60, -42, 14, 32, { ...brick, floors: 9, seed: 37, sides: { N: { balconies: [0, 2, 3, 5] } } });
put(painted.L, A.mural, 0.5, 1.2, 17, 25, 0.05, { light: 0.95, clue: 'mural' });
block(20, 41, -20, -9, { ...blue, floors: 5, seed: 24, sides: { N: { balconies: [1, 3, 5] } } });
block(-22, 20, -34, -23, { ...rose, floors: 9, seed: 31, sides: { N: { balconies: [1, 3, 6, 8, 11, 13] } } });
[[-75, -50, 4, 1], [-64, -30, 30, 2], [52, -60, -20, 3], [-70, 0, 26, 5]].forEach(([x, z0, z1, seed]) => { const t = A.farBlock(seed); quad(t, [[x, 30, z0], [x, 30, z1], [x, 0, z1], [x, 0, z0]], { uv: [Math.abs(z1 - z0) / 24, 1], light: 0.95 }); });
for (const [x, z, s] of [[-52, -58, 6], [30, -62, 7], [-2, -64, 8]]) quad(A.farBlock(s), [[x + 24, 34, z], [x, 34, z], [x, 0, z], [x + 24, 0, z]], { light: 0.95 });

// Ground
floor(A.grass, -140, 140, -120, 34, -0.03, 6, 6);
quad(A.asphalt, [[-4.5, 0, 34], [4.5, 0, 34], [4.5, 0, -14], [-4.5, 0, -14]], { uv: [1, 6], flat: 1 });
floor(A.yard, -60, 60, -21, -14, 0, 6, 6);
floor(A.tiles, 4.5, 10, -14, 34, 0.12, 2, 2); floor(A.tiles, -7.6, -4.5, -14, 34, 0.12, 2, 2, { light: 0.86 }); floor(A.tiles, -140, 140, 34, 41, 0.12, 2, 2);
for (const x of [-4.5, 4.5]) quad(A.white, [[x, 0.12, -14], [x, 0.12, 34], [x, 0, 34], [x, 0, -14]], { light: 0.9, flat: 1 });
quad(A.white, [[-4.5, 0.12, 34], [4.5, 0.12, 34], [4.5, 0, 34], [-4.5, 0, 34]], { light: 0.85, flat: 1 });
for (const [a, b] of [[4.5, 10], [-7.6, -4.5]]) quad(A.white, [[b, 0.12, -14], [a, 0.12, -14], [a, 0, -14], [b, 0, -14]], { light: 0.85, flat: 1 });
floor(A.yard, 10, 25, 13, 18, 0.03, 6, 6); floor(A.yard, 20, 25, -9, 34, 0.03, 6, 6);
for (const x of [-140, 41 - 181]) quad(A.concrete, [[x, 0.12, 41], [140, 0.12, 41], [140, -4, 41], [x, -4, 41]]);
quad(A.water, [[-400, -3, 600], [400, -3, 600], [400, -3, 41], [-400, -3, 41]], { uv: [50, 35] });
quad(A.fence, [[-60, 1.22, 40.9], [60, 1.22, 40.9], [60, 0.12, 40.9], [-60, 0.12, 40.9]], { uv: [30, 1] });
export const groundAt = (x, z) => (z > 34 || (z > -14 && z < 34 && ((x > 4.5 && x < 10) || (x < -4.5 && x > -7.6))) ? 0.12 : 0.03);

// Across the river: the old quarter Podil, with St Andrew's Church on its hill
{ const K = { quad, put, sprite }, f = (o) => facade({ w: 15, n: 5, floors: 3, ground: 4.4, floor: 3.8, ...o }), old = [f({ wall: '#f0cf8f', low: '#dcb872', seed: 2, roof: '#5f8f7a' }), f({ wall: '#b9d2c0', low: '#a0bca9', seed: 7, floors: 2, w: 13, n: 4 }), f({ wall: '#e9b8a4', low: '#d59f8a', seed: 11, w: 17, n: 6 }), f({ wall: '#b8c8dc', low: '#a0b2c9', seed: 23, roof: '#5f8f7a' }), f({ wall: '#f4ead2', low: '#dccfb2', seed: 29, floors: 4 })], o = { clue: 'podil', light: 0.95 };
  close(K, 172, 20, [0, 3, 1, 2, 4, 1, 0, 3, 2, 1, 4, 0].map((i) => old[i]), o); close(K, 172, -150, [2, 0, 4, 1, 3, 0].map((i) => old[i]), o); quad(A.white, [[-300, 0, 170], [300, 0, 170], [300, -3, 170], [-300, -3, 170]], { light: 0.85 }); quad(flat('#7fae72'), [[-300, 0.1, 260], [300, 0.1, 260], [300, 0, 170], [-300, 0, 170]], { flat: 1 });
  L0.stand(K, L0.hill, 104, 214, undefined, { k: 1.15 }); L0.stand(K, L0.andrew, 100, 208, 'andrew', { y: 26, k: 1.05 }); L0.stand(K, L0.hill, 210, 222, undefined, { k: 1.1 }); L0.stand(K, L0.hill, 0, 226, undefined, { k: 0.75 }); }

// Shop, street sign and the house entrance in the yard
{ const P = shop.R; // counted from z = 13 back
  put(P, A.shopFront, 2.2, 0.12, 6.6, 2.9, 0.12, {}); box(P, A.shopBoard, 2.8, 3.02, 5.4, 0.9, 0, 0.35, 1, { clue: 'shop', side: A.concrete, top: A.concrete }); box(P, A.concrete, 2.2, 0, 6.6, 0.14, 0, 0.7, 0.95);
  put(P, A.streetSign, 9.2, 3.3, 2.9, 0.85, 0.06, { clue: 'sign' });
  const Q = shop.L; // counted from z = -8 on; the stairs are in the third bay
  put(Q, A.entrance, 6, 0.03, 3, 2.9, 0.06, { light: 0.86 }); box(Q, A.concrete, 5.9, 2.95, 3.2, 0.18, 0, 1.5, 0.9); put(Q, A.entranceSign, 6.5, 3, 2, 0.7, 1.52, { light: 0.95, clue: 'entrance' }); }

// The yard on the left: a way in from the street, and a row of garages
floor(A.yard, -42, -7.6, 13, 19, 0.03, 6, 6); floor(A.yard, -42, -24, 10, 13, 0.03, 6, 6); floor(A.yard, -34, -29, 19, 34, 0.03, 5, 6);
{ const P = face.N(10, -41, -25); for (let i = 0; i < 5; i++) box(P, A.garage[i % 3], i * 3.2, 0, 3.1, 2.4, -5.5, 0, 0.92, { side: A.garageSide, top: A.garageSide }); }

// Along the river: a tank of kvass
{ const P = face.N(36, 28, 31); dark(27.8, 31.2, 34.4, 36.2, 0.14); box(P, A.kvass, 0, 0.6, 3, 1.35, -1.3, 0, 0.98, { clue: 'kvass', side: A.kvassEnd, top: A.kvassTop }); for (const u of [0.5, 2]) for (const o of [-1.2, -0.15]) box(P, A.wheel, u, 0.14, 0.5, 0.5, o - 0.1, o, 0.9); }
sprite(A.seller, 27, 0.12, 35.6, 1.1, 1.75); sprite(A.angler, -13, 0.12, 40.3, 1.6, 2.4); sprite(A.angler, 47, 0.12, 40.3, 1.6, 2.4); sprite(A.granny, -37, 0.03, 12, 1.7, 1.4);

// The metro crosses the Dnipro on a bridge, to the north
{ const x0 = 84, x1 = 98, z0 = -60, z1 = 168, P = face.R(x0, z0, z1), c = { clue: 'metro' }, n = z1 - z0;
  put(P, A.deck, 0, 6.6, n, 1.6, 0, { ...c, uv: [n / 8, 1] }); quad(A.concrete, [[x0, 8.2, z1], [x1, 8.2, z1], [x1, 8.2, z0], [x0, 8.2, z0]], c); quad(A.pier, [[x0, 6.6, z1], [x1, 6.6, z1], [x1, 6.6, z0], [x0, 6.6, z0]], c);
  for (let u = 6; u < n; u += 18) box(P, A.pier, u, -3.5, 2, 10.05, -13, -1, 0.92, c);
  for (let i = 0; i < 5; i++) box(P, A.metro, 24 + i * 19.4, 8.6, 19, 3.1, -4, -1.2, 1, { ...c, side: A.metroEnd, top: A.metroTop }); }

// Coffee stand, looking at the street from the left pavement
{ const P = face.L(-7.7, 2, 5); box(P, A.kiosk, 0, 0.12, 3, 2.6, -1.9, 0, 0.95, { side: A.white, top: A.white }); box(P, A.kioskTop, 0, 2.72, 3, 0.7, -1.9, 0.25, 0.95, { side: A.white, top: A.white }); put(P, A.kioskMenu, 1.96, 1.1, 1, 1.25, 0.04, { light: 1, clue: 'coffee' }); }

// Yellow bus at its stop, seen from behind
{ const x0 = 1.9, x1 = 4.2, z0 = 19.5, z1 = 26.5, h = 2.95, c = { clue: 'bus' }; dark(x0 - 0.4, x1 + 0.2, z0 - 0.3, z1 + 0.3);
  quad(A.busRear, [[x0, h, z0], [x1, h, z0], [x1, 0.05, z0], [x0, 0.05, z0]], c); quad(A.busSide(true), [[x1, h, z1], [x1, h, z0], [x1, 0.05, z0], [x1, 0.05, z1]].map((p) => p), { ...c, light: 0.84 });
  quad(A.busSide(false), [[x0, h, z0], [x0, h, z1], [x0, 0.05, z1], [x0, 0.05, z0]], c); quad(A.busFront, [[x1, h, z1], [x0, h, z1], [x0, 0.05, z1], [x1, 0.05, z1]], { ...c, light: 0.92 }); quad(A.busTop, [[x0, h - 0.02, z1], [x1, h - 0.02, z1], [x1, h - 0.02, z0], [x0, h - 0.02, z0]], c);
  const S = face.R(8.1, 20.5, 24.5); put(S, A.shelter, 0, 0.12, 4, 2.3, 0, { light: 0.95 }); quad(A.busTop, [[6.6, 2.5, 24.7], [8.2, 2.42, 24.7], [8.2, 2.42, 20.3], [6.6, 2.5, 20.3]], { light: 0.9 }); }

const car = A.parking({ quad, dark, solid });
car(A.redCar, -4.3, 10, -1, 0.02, A.plate); car(A.blueCar, 21.1, 19.5, 1, 0.05, A.plate2);

// Trees
for (const [x, z] of [[-9.6, -4], [-9.7, 9], [-26.5, 26], [-9.7, 23], [-9.5, 31], [6.2, 28.5], [6.1, -5], [-20, 37], [18, 37.4], [37, 37], [58, 37.2], [-38, 37.2], [-54, 37]]) { sprite(A.chestnut, x, 0.02, z, 6.4, 8.4, { clue: 'chestnut', light: x < 0 ? 0.93 : 1 }); dark(x - 1.8, x + 1.8, z - 1.4, z + 1.4, 0.135); }
for (const [x, z] of [[38.5, 2], [38.7, 8], [38.5, 14], [38.6, 20], [38.4, 26], [38.6, 32], [-36, 3], [-31, 2], [-27, 3]]) sprite(A.poplar, x, 0, z, 3, 12);
for (const [x, z] of [[4.9, 7.5], [4.9, 32], [-29, 39.6], [49, 39.6], [8, 39.6]]) sprite(A.lamp, x, 0.12, z, 1.6, 7);

// The yard: swans, sandpit, swing, bench
for (const [x, z] of [[27, 11], [28.6, 12.2]]) sprite(A.swan, x, 0, z, 1.4, 1.3, { clue: 'swan' });
for (let i = 0; i < 9; i++) sprite(A.tyre[i % 4], 26 + (i % 5) * 0.95, 0, i < 5 ? 10 : 13.2, 0.9, 0.45); for (const [x, z] of [[26.6, 12.4], [27.8, 11.6], [29.4, 11.2]]) sprite(A.tulips, x, 0, z, 1, 0.6);
floor(A.sand, 29, 33, 18, 22, 0.05, 2, 2); { const P = face.S(18, 29, 33); box(P, A.pole, 0, 0, 4, 0.3, -0.15, 0, 0.9); box(P, A.pole, 0, 0, 4, 0.3, -4.1, -3.95, 0.9); }
sprite(A.mushroomCap, 31, 1.75, 20, 2.6, 1); sprite(A.pole, 31, 0, 20, 0.2, 1.8); sprite(A.swing, 32, 0, 5, 3, 2.4);
sprite(A.granny, 21.4, 0.03, 3.6, 1.7, 1.4); sprite(A.cat, 22.9, 0.03, 4.4, 0.7, 0.6);
sprite(A.walker, -6.6, 0.12, 6.3, 0.8, 1.8); sprite(A.stopSign, 5, 0.12, 19, 0.7, 2.6);

export const pigeons = flock([[2.2, 4], [2.9, 4.6], [1.6, 5.2], [6.6, 2.2, 0.12], [24, 7, 0.03], [24.8, 7.6, 0.03], [23.6, 8.2, 0.03]]);
export const areas = [[-7.3, 9.6, -13, 39.5], [-15, 18, -20, -12.5], [9, 26, 13.4, 17.6], [20.5, 37, -7, 35], [-61, 67, 34.4, 39.8], [-25, -7, 13.6, 18.4], [-41.3, -24.6, 10.6, 35]];
solid.push([-9.6, -7.6, 1.8, 5.2], [1.9, 4.2, 19.5, 26.5], [7.9, 8.3, 20.5, 24.5], [26, 30.2, 9.8, 13.4], [30.6, 33.4, 4.7, 5.3], [28.9, 33.1, 17.8, 22.2], [20.6, 22.2, 3.3, 3.9], [5.9, 6.5, 28.2, 28.8], [5.8, 6.4, -5.3, -4.7], [-6.9, -6.3, 6, 6.6], [27.8, 31.2, 34.4, 36.2], [26.6, 27.4, 35.3, 35.9], [-37.8, -36.2, 11.7, 12.3], ...[[-26.5, 26], [-20, 37], [18, 37.4], [37, 37], [58, 37.2], [-38, 37.2], [-54, 37]].map(([x, z]) => [x - 0.3, x + 0.3, z - 0.3, z + 0.3]));
export const START = { x: 0.6, z: -5.5, yaw: 0.06, pitch: 0.08 };
export const SKY = { tex: A.sky, top: A.SKY.top, below: '#88b4d3', clue: { id: 'domes', az: [-12, 11], el: [1.5, 12] } };
