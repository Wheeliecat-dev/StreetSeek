// Kastanienallee in Prenzlauer Berg, a tram street in Berlin. x is right, z runs south to the centre. Metres.
import * as L0 from '../landmarks.mjs';
import * as A from './art.mjs';
import { face, kit } from '../common.mjs';
export { ANSWER, CLUES } from './clues.mjs';

const K = kit(), { quads, sprites, solid, quad, put, box, floor, dark, sprite, flock, stroll } = K, car = A.parking(K);
export { quads, sprites, solid };
export const { tick } = K;
const ROAD = 5, X = 9.5, FROM = -164, TO = 188, H = A.WALL, houses = { clue: 'houses' };
const fronts = [A.front(3, '#e8dcc0', '#d5c7a6', '#f7f0e0'), A.front(8, '#c3cbb8', '#adb7a2', '#eeeee2'), A.front(14, '#d9b8a8', '#c5a292', '#f3e6dc'), A.front(21, '#c6c2bd', '#b1ada9', '#e8e5df')];

function house(P, i, light, near) {
  const u = i * A.WIDE, w = A.WIDE; put(P, fronts[i % 4], u, 0, w, H, 0, { ...houses, light });
  quad(A.roof, [P(u, H + 3, -5), P(u + w, H + 3, -5), P(u + w, H, 0.3), P(u, H, 0.3)], { ...houses, uv: [4, 1.5], light }); box(P, A.trim, u, H - 0.3, w, 0.28, 0.02, 0.4, light, houses);
  if (near && i % 2) for (const f of [0, 1, 2]) box(P, A.balcony, u + 5.75, A.GROUND + f * A.FLOOR + 0.05, 4.1, 1, 0.02, 1.05, light, { ...houses, side: A.trim, top: A.trim });
}
const R = face.R(X, FROM, TO), L = face.L(-X, FROM);
for (let i = 0; i < (TO - FROM) / A.WIDE; i++) { const zr = TO - i * A.WIDE, zl = FROM + i * A.WIDE; house(R, i, 1, zr > -30 && zr < 80); house(L, i, 0.86, zl > -45 && zl < 65); }

// Shops: snack bar left, late shop right
const shop = (P, u, w, tex, sign, clue, light = 1) => { put(P, tex, u, 0.12, w, 2.9, 0.07, { clue, light }); box(P, sign, u, 3.08, w, 0.75, 0.02, 0.24, light, { clue, side: A.white, top: A.white }); };
const r = (z) => TO - z, l = (z) => z - FROM;
shop(R, r(5), 6.4, A.late, A.lateBoard, 'late'); shop(L, l(5), 6, A.imbiss, A.imbissBoard, 'imbiss', 0.92);
sprite(A.bench, 8.35, 0.12, -0.3, 2, 0.9, { clue: 'late' }); sprite(A.crates, 8.8, 0.12, 2.6, 1, 1.1, { clue: 'late' }); solid.push([7.6, 9.5, -0.7, 3]);
box(face.S(4.4, -8.6, -7.25), A.menu, 0, 0.12, 1.35, 1.75, -0.06, 0, 0.98, { clue: 'menu', side: A.iron, top: A.iron }); solid.push([-8.6, -7.25, 4.3, 4.5]);

// Street sign on its pole
{ const z = 9, x0 = 5.95, x1 = 8.75; for (const d of [-0.04, 0.04]) { const a = d < 0 ? x0 : x1, b = d < 0 ? x1 : x0; quad(A.streetSign, [[a, 3.5, z + d], [b, 3.5, z + d], [b, 2.7, z + d], [a, 2.7, z + d]], { clue: 'sign' }); }
  box(face.S(z, x0 - 0.12, x0), A.post, 0, 0.12, 0.1, 3.5, -0.05, 0.05, 0.95); solid.push([x0 - 0.2, x0 + 0.1, z - 0.1, z + 0.1]); }

// The tram and its wires
{ const x0 = -2.7, x1 = -0.3, z0 = 24, z1 = z0 + A.TRAM, h = 3.4, c = { clue: 'tram' }; dark(x0 - 0.2, x1 + 0.3, z0 - 0.3, z1 + 0.3, 0.03);
  quad(A.tramFront, [[x0, h, z0], [x1, h, z0], [x1, 0.1, z0], [x0, 0.1, z0]], { ...c, light: 0.97 }); quad(A.tramRear, [[x1, h, z1], [x0, h, z1], [x0, 0.1, z1], [x1, 0.1, z1]], { ...c, light: 0.9 });
  quad(A.tramSide, [[x1, h, z0], [x1, h, z1], [x1, 0.1, z1], [x1, 0.1, z0]], { ...c, light: 0.88 }); quad(A.tramSide, [[x0, h, z1], [x0, h, z0], [x0, 0.1, z0], [x0, 0.1, z1]], c);
  quad(A.tramTop, [[x0, h - 0.28, z1], [x1, h - 0.28, z1], [x1, h - 0.28, z0], [x0, h - 0.28, z0]], c); sprite(A.pantograph, -1.5, h - 0.28, 31, 1.8, 2.5, c); solid.push([x0, x1, z0, z1]);
  for (const x of [-1.5, 1.5]) quad(A.wire, [[x - 0.03, 5.62, TO], [x + 0.03, 5.62, TO], [x + 0.03, 5.62, FROM], [x - 0.03, 5.62, FROM]]); for (let z = -20; z < 120; z += 28) quad(A.wire, [[-X, 5.78, z], [X, 5.78, z], [X, 5.74, z], [-X, 5.74, z]]); }

// The pink pipe: along the kerb, down into the ground at the near end
{ const x0 = -5.95, x1 = -5.55, z0 = 17, z1 = 74, c = { clue: 'pipe' }, a = 3.7, b = 4.1, side = (x, l) => quad(A.pink, [[x, b, z0], [x, b, z1], [x, a, z1], [x, a, z0]], { ...c, light: l });
  side(x0, 1); side(x1, 0.9); quad(A.pink, [[x0, b, z1], [x1, b, z1], [x1, b, z0], [x0, b, z0]], c); quad(A.pinkLow, [[x0, a, z1], [x1, a, z1], [x1, a, z0 + 0.4], [x0, a, z0 + 0.4]], c); quad(A.pink, [[x0, b, z0], [x1, b, z0], [x1, a, z0], [x0, a, z0]], { ...c, light: 0.95 }); box(face.S(z0, x0, x1), A.pink, 0, 0.1, 0.4, 3.6, -0.4, -0.01, 0.95, c); solid.push([x0, x1, z0, z0 + 0.4]);
  for (const z of [16.96, 17.44]) box(face.S(z, x0 - 0.05, x1 + 0.05), A.pinkLow, 0, 3.55, 0.5, 0.1, -0.06, 0.02, 0.9, c); for (let z = 27; z < z1; z += 10) { box(face.S(z, x0 + 0.13, x0 + 0.27), A.iron, 0, 0.12, 0.14, 3.56, -0.14, 0, 0.9); solid.push([x0, x1, z, z + 0.14]); } }

// Ground
floor(A.road, -ROAD, ROAD, FROM, TO, 0, 10, 6); floor(A.crossing, -ROAD, ROAD, 5.4, 8.6, 0.02, 10, 3.2);
for (const s of [-1, 1]) { floor(A.walk, s > 0 ? ROAD : -X, s > 0 ? X : -ROAD, FROM, TO, 0.12, 4.5, 2.4, { light: s > 0 ? 1 : 0.92 }); quad(A.kerb, [[s * ROAD, 0.12, FROM], [s * ROAD, 0.12, TO], [s * ROAD, 0, TO], [s * ROAD, 0, FROM]], { light: 0.85, flat: 1 }); }
floor(A.beyond, -70, 70, TO, TO + 130, -0.1, 50, 50); floor(A.stones, 7.6, 8.5, -5.2, -4.9, 0.14, 0.9, 0.3, { clue: 'stones' });
export const groundAt = (x) => (Math.abs(x) > ROAD ? 0.12 : 0.02);

const post = (tex, x, z, w, h, clue, q = 0.2) => { sprite(tex, x, 0.12, z, w, h, { clue }); solid.push([x - q, x + q, z - q, z + q]); };
post(A.light, -5.3, 8.8, 0.6, 3, 'light'); post(A.light, 5.35, 8.7, 0.6, 3, 'light'); post(A.column, 6.3, 14.6, 1.5, 3.7, 'column', 0.7); post(A.bin, 5.6, -2.4, 0.62, 1.3, 'bin'); post(A.bin, -5.5, 14, 0.62, 1.3, 'bin');
for (const [x, z] of [[5.7, 24], [-5.7, 1], [5.7, 52]]) post(A.lamp, x, z, 1.6, 7);
for (const [x, z] of [[6, 32], [6, 44], [-6.6, 48], [6, 62], [-6, -12], [6, -14]]) { sprite(A.lime, x, 0.1, z, 4.8, 6.8); solid.push([x - 0.2, x + 0.2, z - 0.2, z + 0.2]); }
for (const [x, z] of [[-8.57, 13.5], [8.55, 19], [8.55, 20.6]]) { sprite(A.bike, x, 0.12, z, 1.8, 1.1); solid.push([x - 0.5, x + 0.5, z - 0.3, z + 0.3]); }
sprite(A.guests[0], 8.4, 0.14, -0.4, 0.7, 1.3, { clue: 'late' }); sprite(A.guests[1], 9, 0.14, -0.4, 0.7, 1.3, { clue: 'late' }); stroll(A.people[0], 7, -14, 12, 0.12, { from: 3, dir: -1 }); stroll(A.people[1], -7, 6, 50, 0.12, { from: 20, dir: -1, light: 0.94 }); stroll(A.people[2], 7.6, 17, 60, 0.12, { from: 24 }); stroll(A.cyclist, 2.5, -40, 90, 0.02, { from: 40, dir: -1, speed: 4 });
car(A.silverCar, 3.1, -1.6, 1, 0.02, A.plate); car(A.redCar, 3.1, 12, 1, 0.02, A.plate2); car(A.blackCar, 3.1, 17.5, 1, 0.02, A.plate3); car(A.blueCar, 3.1, 34, 1, 0.02); car(A.blackCar, -4.8, 11.5, -1, 0.02); car(A.silverCar, -4.8, 46, -1, 0.02);

export const pigeons = flock([[0.6, 4, 0.02], [1.2, 4.7, 0.02], [-0.3, 5, 0.02], [7, 1.4, 0.12], [-7, 7, 0.12]]);
L0.stand(K, L0.belfry('#d6b27c', '#b48f5d', '#76868f', '#5e6c75'), 20, 230, 'church', { k: 1.4 });
export const areas = [[-9.1, 9.1, -13, 38]];
export const START = { x: 1.2, z: -9, yaw: 0.02, pitch: 0.09 };
export const SKY = { tex: A.sky, top: A.SKY.top, below: '#a8a5b0', clue: { id: 'tower', az: [-1.1, 1.1], el: [0.3, 7.6] } };
