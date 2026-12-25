// Grochowska, a tram street on the east side of Warsaw, in May. x is right, z runs west to the centre. Metres.
import * as L0 from '../landmarks.mjs';
import * as A from './art.mjs';
import { LIGHT, face, kit, plant } from '../common.mjs';
export { ANSWER, CLUES } from './clues.mjs';

const K = kit(), { quads, sprites, solid, quad, put, box, floor, dark, sprite, flock } = K, car = A.parking(K);
export { quads, sprites, solid };

/** A block of flats, with all four sides. R looks at the street from the right, L from the left. */
function block(x0, x1, z0, z1, { floors, wall, band, low, seed, sides = {} }) {
  const h = A.heightOf(floors), walls = { R: face.R(x0, z0, z1), L: face.L(x1, z0, z1), S: face.S(z0, x0, x1), N: face.N(z1, x0, x1) }, t = A.balcony(band, low);
  for (const [k, P] of Object.entries(walls)) {
    const w = 'RL'.includes(k) ? z1 - z0 : x1 - x0, o = sides[k] ?? { blind: true }, light = LIGHT[k], b = w / Math.max(1, Math.round(w / A.BAY));
    if (o === 'mural') { put(P, A.mural(w, h), 0, 0, w, h, 0, { light: 1, clue: 'mural' }); continue; }
    put(P, A.flats(w, { floors, wall, band, low, seed: seed + k.charCodeAt(0), ...o }), 0, 0, w, h, 0, { light, clue: 'flats' });
    for (const i of o.balconies ?? []) for (let f = 1; f < floors; f++) box(P, t, i * b + 0.2, A.BASE + f * A.FLOOR + 0.02, 2.6, 1.15, 0, 1.1, light, { clue: 'flats', top: A.dark });
  }
  quad(A.roofTop, [[x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0]]);
}
const peach = { wall: '#f6ead6', band: '#f0b98a', low: '#e3cfae' }, mint = { wall: '#f1f0e2', band: '#a5cfb0', low: '#d5d6bf' }, sun = { wall: '#faf0d2', band: '#f1cf6f', low: '#e5d5a4' }, sky = { wall: '#edf0f0', band: '#9fc3dc', low: '#cdd6da' };

// Left, in the shade: low flats, a green corner, and tall flats with a painted end wall
block(-24.5, -12.5, -8, 5, { ...peach, floors: 5, seed: 3, sides: { L: { balconies: [1, 3] }, N: {} } });
block(-24.5, -12.5, 20, 41, { ...mint, floors: 10, seed: 8, sides: { L: { balconies: [1, 3, 5] }, S: 'mural' } });
// Right, in the sun: an old house, a way into the yard, tall flats
{ const [x0, x1, z0, z1] = [11.5, 21.5, -8, 13], R = face.R(x0, z0, z1), L = face.L(x1, z0, z1), h = A.HOUSE;
  put(R, A.house(21, { front: true, seed: 2 }), 0, 0, 21, h, 0, {}); put(L, A.house(21, { seed: 6 }), 0, 0, 21, h, 0, { light: LIGHT.L });
  put(face.S(z0, x0, x1), A.house(10, { blind: true, seed: 4 }), 0, 0, 10, h, 0, { light: 0.9 }); put(face.N(z1, x0, x1), A.house(10, { blind: true, seed: 9 }), 0, 0, 10, h, 0, { light: 0.86 });
  quad(A.roofRed, [[x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0]]); box(R, A.stone, -0.1, h - 0.45, 21.2, 0.3, 0.02, 0.35, 1);
  box(R, A.stone, 2.6, 0.02, 7.6, 0.14, 0.02, 0.5, 0.95); put(R, A.barFront, 2.6, 0.16, 7.6, 2.95, 0.08, { clue: 'bar' }); box(R, A.barBoard, 3, 3.15, 6.8, 0.95, 0.02, 0.3, 1, { clue: 'bar', side: A.white, top: A.white });
  box(R, A.menu, 10.6, 1.05, 1.75, 1.5, 0.02, 0.1, 1, { clue: 'menu', side: A.dark, top: A.dark }); put(R, A.gate, 13.4, 0.12, 2.8, 3.2, 0.06, {}); box(R, A.streetSign, 10.3, 2.85, 2.9, 0.85, 0.02, 0.1, 1, { clue: 'sign', side: A.white, top: A.white });
  for (const [u, f] of [[3.05, 1], [15.55, 1], [15.55, 0], [3.05, 2]]) { const y = 3.8 + f * 3.4 + 0.45; box(R, A.stone, u, y - 0.15, 2.4, 0.15, 0.02, 0.9, 0.95); put(R, A.rail, u, y, 2.4, 1, 0.88, {}); for (const e of [u, u + 2.4]) quad(A.rail, [R(e, y + 1, 0.02), R(e, y + 1, 0.88), R(e, y, 0.88), R(e, y, 0.02)], { light: 0.85, uv: [0.35, 1] }); }
  put(L, A.gate, 7.7, 0.03, 2.8, 3.2, 0.06, { light: 0.82 }); }
block(11.5, 21.5, 18, 41, { ...sun, floors: 10, seed: 11, sides: { R: { balconies: [1, 4, 6] }, L: { balconies: [1, 3, 5] }, S: {} } });
// Around the yard
block(42.5, 53, -14, 41, { ...sky, floors: 10, seed: 21, sides: { R: { balconies: [1, 4, 7, 10, 13, 16] } } });
block(21.5, 42.5, -20, -9, { ...peach, floors: 5, seed: 24, sides: { N: { balconies: [1, 3, 5] } } });
// Further on, and behind you
const far = (seed, x, z0, z1, h) => quad(A.farBlock(seed), [[x, h, x > 0 ? z1 : z0], [x, h, x > 0 ? z0 : z1], [x, 0, x > 0 ? z0 : z1], [x, 0, x > 0 ? z1 : z0]], { uv: [Math.round((z1 - z0) / 24), h > 20 ? 1 : 0.7], light: x > 0 ? 0.96 : 0.84 });
const end = (seed, x0, x1, z, h) => quad(A.farBlock(seed), [[x0, h, z], [x1, h, z], [x1, 0, z], [x0, 0, z]], { uv: [Math.max(1, Math.round((x1 - x0) / 24)), h > 20 ? 1 : 0.7], light: 0.92 });
far(1, 12, 41, 65, 18); far(2, 12.4, 65, 113, 24); far(4, 12, 113, 185, 17); far(3, -13, 41, 89, 19); far(6, -13.4, 89, 185, 25);
far(5, 12, -69, -21, 24); far(8, -13, -69, -21, 19); far(7, 12.4, -165, -69, 18); far(10, -13.4, -165, -69, 24); end(5, 12, 60, -21, 24); end(8, -61, -13, -21, 19);
end(9, 21.6, 42.4, 44, 26); far(11, -48, -20, 52, 25); end(12, -48, -24.6, 46, 24);

// Ground
floor(A.grass, -160, 160, -170, 190, -0.03, 6, 6);
floor(A.track, -3, 3, -170, 190, 0, 6, 6);
floor(A.lane, 3, 6.3, -170, 190, 0, 3.3, 8); floor(A.lane, -4.6, -7.9, -170, 190, 0, -3.3, 8, { light: 0.92 });
for (const [a, b] of [[6.3, 100], [-100, -7.9]]) floor(A.yard, a, b, -21, -14, 0, 6, 6);
floor(A.paving, -4.6, -3, -14, 190, 0.12, 2, 2); floor(A.paving, -4.6, -3, -170, -21, 0.12, 2, 2); floor(A.yard, -4.6, -3, -21, -14, 0, 6, 6);
for (const [a, b] of [[6.3, 12.5], [-13.5, -7.9]]) { floor(A.paving, a, b, -14, 190, 0.12, 2, 2, { light: a > 0 ? 1 : 0.86 }); floor(A.paving, a, b, -170, -21, 0.12, 2, 2); }
for (const x of [6.3, -4.6, -3, -7.9]) for (const [a, b] of [[-14, 190], [-170, -21]]) quad(A.white, [[x, 0.12, a], [x, 0.12, b], [x, 0, b], [x, 0, a]], { light: 0.88, flat: 1 });
for (const [a, b] of [[6.3, 12.5], [-13.5, -7.9], [-4.6, -3]]) for (const z of [-14, -21]) quad(A.white, [[a, 0.12, z], [b, 0.12, z], [b, 0, z], [a, 0, z]], { light: 0.85, flat: 1 });
floor(A.yard, 12.5, 26.5, 13, 18, 0.03, 6, 6); floor(A.yard, 21.5, 26.5, -9, 13, 0.03, 6, 6); floor(A.yard, 21.5, 26.5, 18, 41, 0.03, 6, 6); floor(A.paving, 26.5, 32, 14.6, 16.4, 0.03, 2, 2);
floor(A.paving, -24.5, -13.5, 16.6, 20, 0.03, 2, 2, { light: 0.9 });
export const groundAt = (x, z) => (z > -14 && ((x > 6.3 && x < 12.5) || (x > -4.6 && x < -3) || (x > -13.5 && x < -7.9)) ? 0.12 : 0.03);

// The tram, its wires and its stop
{ const x0 = -2.75, x1 = -0.35, z0 = 15, z1 = z0 + A.TRAM, h = 3.4, c = { clue: 'tram' }; dark(x0 - 0.2, x1 + 0.3, z0 - 0.3, z1 + 0.3);
  quad(A.tramFront, [[x0, h, z0], [x1, h, z0], [x1, 0.1, z0], [x0, 0.1, z0]], { ...c, light: 0.97 }); quad(A.tramRear, [[x1, h, z1], [x0, h, z1], [x0, 0.1, z1], [x1, 0.1, z1]], { ...c, light: 0.9 });
  quad(A.tramSide, [[x1, h, z0], [x1, h, z1], [x1, 0.1, z1], [x1, 0.1, z0]], { ...c, light: 0.88 }); quad(A.tramSide, [[x0, h, z1], [x0, h, z0], [x0, 0.1, z0], [x0, 0.1, z1]], c);
  quad(A.tramTop, [[x0, h - 0.28, z1], [x1, h - 0.28, z1], [x1, h - 0.28, z0], [x0, h - 0.28, z0]], c); sprite(A.pantograph, -1.55, h - 0.28, 21, 1.8, 2.5, c); solid.push([x0, x1, z0, z1]);
  for (const x of [-1.55, 1.55]) quad(A.wire, [[x - 0.03, 5.62, 190], [x + 0.03, 5.62, 190], [x + 0.03, 5.62, -170], [x - 0.03, 5.62, -170]]);
  for (const z of [-30, -12, 2, 37, 62, 90]) { sprite(A.mast, 0, 0, z, 5.4, 6.6); solid.push([-0.15, 0.15, z - 0.15, z + 0.15]); }
  put(face.L(-4.45, 22), A.shelter, 0, 0.12, 4, 2.3, 0, { light: 0.95 }); quad(A.dark, [[-4.6, 2.5, 26.2], [-3.1, 2.42, 26.2], [-3.1, 2.42, 21.8], [-4.6, 2.5, 21.8]]); sprite(A.stopSign, -3.9, 0.12, 15.5, 0.8, 2.9); solid.push([-4.6, -4.3, 22, 26], [-4.1, -3.7, 15.3, 15.7]); }

car(A.creamCar, 4.4, 8.5, 1, 0.02, A.plate); car(A.greenCar, 22.3, 20, 1, 0.05, A.plate2); car(A.greenCar, -7.7, 28, -1, 0.02);

// The green corner with the lockers
{ const P = face.S(20, -18.6, -15.2); box(P, A.lockers, 0, 0.03, 3.4, 2.3, 0.06, 0.75, 0.97, { clue: 'lockers', side: A.dark, top: A.dark }); solid.push([-18.6, -15.2, 19, 20]); }
for (const [x, z] of [[-17.5, 8.4], [-22.5, 10.5], [10.4, 21.5], [10.4, 32], [-9.2, -3], [-9.2, 33], [31, 27], [37, 3]]) { sprite(A.lime, x, 0.02, z, 6, 8.4, { light: x < 0 ? 0.94 : 1 }); dark(x - 1.7, x + 1.7, z - 1.3, z + 1.3, 0.135); solid.push([x - 0.25, x + 0.25, z - 0.25, z + 0.25]); }
for (const [x, z] of [[-27, 14], [-31, 8], [38.6, 12], [39, 20], [38.4, 30], [29, 36]]) sprite(A.birch, x, 0, z, 3.6, 9);
sprite(A.bench, -14.6, 0, 12.5, 1.8, 0.95); for (const [x, z] of [[7, 12.2], [7, 27], [-8.6, 11]]) sprite(A.lamp, x, 0.12, z, 1.6, 7);

// The yard: shrine, carpet frame, bins, bench
{ const P = face.R(34, 14.6, 16.4), c = { clue: 'shrine' }; box(P, A.stone, 0, 0, 1.8, 0.95, -1.2, 0.2, 1, c); box(P, A.niche, 0.25, 0.95, 1.3, 1.5, -1, 0, 1, { ...c, side: A.white, top: A.white }); put(P, A.gable, 0.05, 2.45, 1.7, 0.7, 0.12, c);
  for (const u of [0.05, 1.75]) quad(A.roofRed, [P(0.9, 3.15, -1.1), P(0.9, 3.15, 0.12), P(u, 2.45, 0.12), P(u, 2.45, -1.1)], { ...c, light: 0.9 });
  sprite(A.cross, 33.95, 3.1, 15.5, 0.5, 0.8, c); sprite(A.candles, 33.35, 0.03, 15.5, 1.7, 0.5, c); for (const z of [13.9, 17.1]) sprite(plant, 33.6, 0, z, 0.8, 1.3); solid.push([33.1, 35.3, 14.4, 16.6]); }
sprite(A.trzepak, 29, 0, 8.5, 2.8, 2.1, { clue: 'trzepak' }); solid.push([27.7, 30.3, 8.3, 8.7]); dark(27.6, 30.4, 8.1, 8.9);
sprite(A.bins, 24.4, 0.03, -7.2, 4, 1.4); sprite(A.bench, 30.5, 0, 19.6, 1.8, 0.95); sprite(A.cat, 25.4, 0.03, 11.4, 0.7, 0.6); sprite(A.swing, 34, 0, 23, 3, 2.4);
sprite(A.lady, 8.6, 0.12, 10.8, 0.9, 1.75); sprite(A.walker, -10.2, 0.12, 14, 0.8, 1.8, { light: 0.92 }); solid.push([8.4, 8.8, 10.6, 11], [-10.4, -10, 13.8, 14.2], [32.5, 35.5, 22.8, 23.2], [29.6, 31.4, 19.4, 19.8], [-15.4, -13.8, 12.3, 12.7]);

export const pigeons = flock([[8, 1.2, 0.12], [8.8, 1.9, 0.12], [9.4, 0.8, 0.12], [-11, 7.5, 0.12], [-11.8, 8.3, 0.12], [27.5, 16.8, 0.03], [28.3, 17.6, 0.03]]);
L0.stand(K, L0.florian, -15, 200, 'florian', { k: 0.85 });
export const areas = [[-12.2, 11, -13, 36], [-24, -11, 5.6, 19.3], [-24, 21, -20, -12.5], [10, 27, 13.5, 17.5], [22, 40, -8, 36]];
export const START = { x: 2.3, z: -5.5, yaw: 0.02, pitch: 0.09 };
export const SKY = { tex: A.sky, top: A.SKY.top, below: '#a3b39c', clue: { id: 'palace', az: [-1.6, 4], el: [0.3, 10.5] } };
