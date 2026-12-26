// The bank of a canal in the old centre of St Petersburg, on a June night. x is right, z runs along the canal. Metres.
import * as A from './art.mjs';
import { LIGHT, face, kit, texture } from '../common.mjs';
import * as L0 from '../landmarks.mjs';
import { flat } from '../street.mjs';
export { ANSWER, CLUES } from './clues.mjs';

const K = kit(), { quads, sprites, solid, quad, put, box, floor, dark, sprite, flock } = K, car = A.parking(K);
export { quads, sprites, solid };

// Two closed rows of houses. Each is 18 metres wide; further on the same ones come back in another order.
const R = 10, L = -23.5, FROM = -158, TO = 184, WIDE = 18;
const looks = [{ wall: '#f0c766', low: '#dcae4c', floors: 4 }, { wall: '#e9ab9b', low: '#d3917f', floors: 5 }, { wall: '#a8ccb4', low: '#8fb59c', floors: 4 }, { wall: '#b3c9dc', low: '#98b1c7', floors: 5 }, { wall: '#e3b27c', low: '#cb9860', floors: 4 }, { wall: '#d8cdc6', low: '#beb1ab', floors: 5 }];
const plainFront = looks.map((o, i) => A.front(WIDE, { ...o, seed: i * 7 + 2 }));
const GATE = [7.5, 3, 3.9]; // counted from z = 22 back: 11.5 to 14.5
const special = { '10:-14': [0, A.front(WIDE, { ...looks[0], seed: 2, skip: [[1, 10.6]] })], '10:4': [1, A.front(WIDE, { ...looks[1], seed: 9, skip: [[0, 17.9]], hole: GATE })], '10:22': [2], '-23.5:4': [3], '-23.5:22': [4, A.front(WIDE, { ...looks[4], seed: 30, skip: [[8, 15.4]] })], '-23.5:-14': [5] };
for (const x of [R, L]) {
  const row = []; for (let z = FROM, i = x > 0 ? 0 : 3; z < TO; z += WIDE, i++) { const [k, t] = special[`${x}:${z}`] ?? [(i * 5 + Math.floor(i / 6)) % 6]; row.push({ z, h: A.heightOf(looks[k].floors), t: t ?? plainFront[k] }); }
  row.forEach(({ z, h, t }, i) => {
    if (x < 0 && z > 57 && z < 93) return; // Kazan Cathedral stands here
    put(x > 0 ? face.R(x, z, z + WIDE) : face.L(x, z, z + WIDE), t, 0, 0, WIDE, h, 0, { light: x > 0 ? LIGHT.R : 0.86 });
    for (const [n, at] of [[row[i - 1], z + 0.03], [row[i + 1], z + WIDE - 0.03]]) if (n && n.h < h) quad(A.bare, [[x, h, at], [x + Math.sign(x) * 12, h, at], [x + Math.sign(x) * 12, n.h, at], [x, n.h, at]], { light: 0.88, uv: [1, 0.5] });
  });
  for (const z of [-14, 4, 22, 40]) for (const d of [-0.5, 0.34]) { const P = x > 0 ? face.R(x, z + d, z + d + 0.16) : face.L(x, z + d, z + d + 0.16); if (d < 0 || z === 4) { box(P, A.pipe, 0, 0.5, 0.16, 14.6, 0.03, 0.2, 0.92); box(P, A.pipe, -0.02, 0.32, 0.2, 0.22, 0.03, 0.5, 0.92); } }
}

// The old centre: Kazan Cathedral on the left, the glass globe on a corner to the right, and the church where the canal ends
{ const [a, b] = [58, 94], c = { clue: 'columns' }; for (const [z, F] of [[a, face.N], [b, face.S]]) put(F(z, L - 12, L), A.bare, 0, 0, 12, A.heightOf(5), 0.02, { light: 0.86 });
  put(face.L(L - 3, a), texture(36, 13.6, 20, (s) => s.at(18, 13.6, 1, () => L0.kazanFront(s))), 0, 0, 36, 13.6, 0, { ...c, light: 0.95 }); quad(flat('#8d9a94'), [[L - 12, 14.5, a], [L - 12, 14.5, b], [L - 3, 13.6, b], [L - 3, 13.6, a]], c); L0.stand(K, L0.kazanDome, L - 9, 76, 'columns', { y: 13.4, k: 1.25 }); floor(A.slabs, L - 3, L, a, b, 0.13, 3, 3); }
L0.stand(K, L0.globe, R + 3.4, 60, 'globe', { y: A.heightOf(5) - 0.4, k: 0.95 });
L0.stand(K, L0.savior, -8.2, TO + 12, 'church', { k: 1.25 });

// Doughnut café, near the start
{ const P = face.R(R, -14, 4); put(P, A.cafeFront, 1.6, 0.12, 6.4, 2.95, 0.07, { clue: 'cafe' }); box(P, A.cafeBoard, 1.8, 3.1, 6, 0.9, 0.02, 0.28, 1, { clue: 'cafe', side: A.white, top: A.white }); box(P, A.menu, 8.6, 1.05, 1.6, 1.5, 0.02, 0.1, 1, { clue: 'menu', side: A.dark, top: A.dark }); }
// Shop, gate, street sign and pharmacy
{ const P = face.R(R, 4, 22); put(P, A.shopFront, 0.4, 0.12, 6.6, 2.9, 0.07, {}); box(P, A.shopBoard, 0.8, 3.1, 5.8, 0.9, 0.02, 0.28, 1, { clue: 'shop', side: A.white, top: A.white });
  box(P, A.streetSign, 11.05, 2.85, 3.1, 0.9, 0.02, 0.1, 1, { clue: 'sign', side: A.white, top: A.white }); put(P, A.pharmacy, 14.35, 0.12, 3, 2.9, 0.07, {});
  const S = face.S(6.2, 8.2, 9.8); box(S, A.clock, 0, 3.25, 1.6, 1.7, -0.3, 0, 1, { clue: 'clock', side: A.dark, top: A.dark }); quad(A.clock, [[9.8, 4.95, 6.52], [8.2, 4.95, 6.52], [8.2, 3.25, 6.52], [9.8, 3.25, 6.52]], { clue: 'clock', light: 0.86 }); box(S, A.iron, 1.6, 4.5, 0.2, 0.1, -0.2, -0.1, 0.9); }
// Snack bar over the canal
{ const P = face.L(L, 22, 40); put(P, A.wrapFront, 8.5, 0.12, 6.4, 2.95, 0.07, { clue: 'wrap', light: 0.92 }); box(P, A.wrapBoard, 8.9, 3.1, 5.6, 0.9, 0.02, 0.28, 0.95, { clue: 'wrap', side: A.dark, top: A.dark }); }

// Through the gate into a yard like a well
{ const [z0, z1] = [11.5, 14.5], o = { light: 0.7 }, X0 = 20, X1 = 32, Z0 = 6, Z1 = 21, h = 17.5, c = { clue: 'yard' };
  put(face.S(z1, R, X0), A.arch, 0, 0, 10, 3.95, 0, o); put(face.N(z0, R, X0), A.arch, 0, 0, 10, 3.95, 0, { light: 0.62 }); quad(A.arch, [[R, 3.93, z0], [X0, 3.93, z0], [X0, 3.93, z1], [R, 3.93, z1]], { light: 0.5 });
  put(face.L(X0, Z0, Z1), A.yardWall(Z1 - Z0, h, { seed: 3, hole: [z0 - Z0, 3, 3.9], skip: [[z0 - Z0 - 0.2, z1 - Z0 + 0.2]] }), 0, 0, Z1 - Z0, h, 0, { ...c, light: 0.78 });
  const E = face.R(X1, Z0, Z1); put(E, A.yardWall(Z1 - Z0, h, { seed: 5, skip: [[6.6, 9.6]] }), 0, 0, Z1 - Z0, h, 0, { ...c, light: 0.93 });
  put(face.S(Z1, X0, X1), A.yardWall(12, h, { seed: 8 }), 0, 0, 12, h, 0, { ...c, light: 0.86 }); put(face.N(Z0, X0, X1), A.yardWall(12, h, { seed: 12 }), 0, 0, 12, h, 0, { ...c, light: 0.82 });
  put(E, A.door, 7, 0.03, 2.2, 2.9, 0.06, { light: 0.93 }); box(E, A.doorSign, 7.05, 3.05, 2.1, 0.7, 0.02, 0.1, 0.96, { clue: 'entrance', side: A.white, top: A.white });
  floor(A.yard, R, X1, Z0, Z1, 0.03, 6, 6); box(face.N(Z0, X0, X1), A.pipe, 2, 0.4, 0.16, 16.8, 0.03, 0.2, 0.8);
  sprite(A.bike, 30.9, 0.03, 9, 1.7, 1.1); sprite(A.cat, 29.6, 0.03, 15.4, 0.7, 0.6); solid.push([30.2, 31.6, 8.7, 9.3]); car(A.cherryCar, 21.4, 16, 1, 0.05, A.plate3); }

// Ground, canal and railings
const E0 = -1.2, W0 = -15.2, B0 = 20, B1 = 24, WATER = -1.9;
floor(A.slabs, 6.5, R, FROM, TO, 0.12, 3, 3); floor(A.slabs, E0, 0.8, FROM, TO, 0.12, 3, 3); floor(A.asphalt, 0.8, 6.5, FROM, TO, 0, 5.7, 8);
floor(A.slabs, L, -21, FROM, TO, 0.12, 3, 3, { light: 0.9 }); floor(A.slabs, -17, W0, FROM, TO, 0.12, 3, 3); floor(A.asphalt, -21, -17, FROM, TO, 0, 5.7, 8, { light: 0.93 });
for (const x of [0.8, 6.5, -17, -21]) quad(A.granite, [[x, 0.12, FROM], [x, 0.12, TO], [x, 0, TO], [x, 0, FROM]], { light: 0.9, flat: 1, uv: [80, 0.06] });
floor(A.water, W0, E0, FROM, TO, WATER, 14, 14, { flat: undefined });
for (const x of [E0, W0]) { quad(A.granite, [[x, 0.12, FROM], [x, 0.12, TO], [x, WATER, TO], [x, WATER, FROM]], { uv: [85, 1], light: x === W0 ? 0.98 : 0.8 }); for (const [a, b] of [[FROM, B0], [B1, TO]]) quad(A.railing, [[x, 1.17, a], [x, 1.17, b], [x, 0.12, b], [x, 0.12, a]], { uv: [Math.round((b - a) / 3), 1] }); }
floor(A.dark, -60, 60, TO, TO + 120, -0.1, 50, 50, { light: 1 });

// The footbridge
const rise = (x) => 0.12 + 0.9 * Math.max(0, 1 - ((x + 8.2) / 7) ** 2);
for (let i = 0; i < 8; i++) { const a = W0 + i * 1.75, b = a + 1.75, p = rise(a) + 0.01, q = rise(b) + 0.01; quad(A.slabs, [[a, p, B1], [b, q, B1], [b, q, B0], [a, p, B0]], { uv: [0.6, 1.3], flat: 1 }); quad(A.dark, [[a, p - 0.12, B1], [b, q - 0.12, B1], [b, q - 0.12, B0], [a, p - 0.12, B0]]); for (const z of [B0, B1]) quad(A.bridgeRail, [[a, p + 0.95, z], [b, q + 0.95, z], [b, q, z], [a, p, z]], { light: 0.95 }); }
for (const z of [B0 - 0.03, B1 + 0.03]) quad(A.bridgeSide, [[W0, 1.04, z], [E0, 1.04, z], [E0, WATER, z], [W0, WATER, z]], { light: 0.95 });
const griffin = texture(2.4, 3.2, 34, (s) => { const c = '#3f3d4a', d = '#5d5a6a', g = '#f3b53a', h = '#c98a1f'; s.rect(0.3, 2.75, 1.8, 0.45, '#b9a5aa'); s.rect(0.3, 2.75, 1.8, 0.08, '#d3c2c4'); s.poly([[0.5, 2.75], [0.75, 1.9], [1.35, 1.4], [1.85, 1.6], [1.95, 2.75]], c); s.rect(1.6, 1.7, 0.25, 1.05, d); s.rect(0.55, 2.5, 0.6, 0.25, d); s.ell(1.7, 1.25, 0.32, 0.36, c); s.rect(1.85, 1.25, 0.22, 0.2, d); s.ell(1.78, 1.17, 0.05, 0.05, '#ffffff'); s.poly([[1.45, 1.05], [1.55, 0.8], [1.66, 1]], c); s.poly([[1.35, 1.95], [0.15, 1.35], [0.2, 0.55], [0.75, 0.75], [1.5, 1.45]], g); for (const [x, y] of [[0.2, 0.95], [0.42, 0.72], [0.72, 0.85]]) s.line(1.3, 1.75, x, y, 0.05, h); s.rect(1.66, 0.55, 0.06, 0.4, c); s.ell(1.69, 0.36, 0.24, 0.24, '#fff3c0'); });
for (const x of [E0 + 0.1, W0 - 0.1]) for (const z of [B0 - 0.3, B1 + 0.3]) { sprite(griffin, x, 0.12, z, 2.4, 3.2, { clue: 'griffins' }); solid.push([x - 0.2, x + 0.2, z - 0.2, z + 0.2]); }
quads.bridge = [W0 - 0.8, E0 + 0.7, B0 - 0.6, B1 + 0.6];
export const groundAt = (x, z) => (x > W0 && x < E0 && z >= B0 && z <= B1 ? rise(x) : (x > 6.5 && x < R) || (x > E0 - 0.1 && x < 0.8) || (x > -17 && x < W0 + 0.1) || x < -21 ? 0.12 : 0.03);

// The boat
{ const x0 = -9.8, x1 = -6.8, z0 = 3, z1 = 15, y = WATER, t = y + 2.3, d = y + 1, c = { clue: 'boat' };
  quad(A.boatSide, [[x1, t, z0], [x1, t, z1], [x1, y, z1], [x1, y, z0]], c); quad(A.boatSide, [[x0, t, z1], [x0, t, z0], [x0, y, z0], [x0, y, z1]], { ...c, light: 0.88 });
  quad(A.boatEnd, [[x0, t, z0 + 1.6], [x1, t, z0 + 1.6], [x1, d, z0 + 1.6], [x0, d, z0 + 1.6]], c); quad(A.boatEnd, [[x1, t, z1 - 1.6], [x0, t, z1 - 1.6], [x0, d, z1 - 1.6], [x1, d, z1 - 1.6]], { ...c, light: 0.88 });
  quad(A.roof, [[x0, t - 0.05, z1 - 1.6], [x1, t - 0.05, z1 - 1.6], [x1, t - 0.05, z0 + 1.6], [x0, t - 0.05, z0 + 1.6]], c);
  for (const [a, b] of [[z0, z0 + 1.6], [z1 - 1.6, z1]]) quad(A.deck, [[x0, d - 0.05, b], [x1, d - 0.05, b], [x1, d - 0.05, a], [x0, d - 0.05, a]], c);
  const m = (x0 + x1) / 2, n = z0 - 2; quad(A.hull, [[x0, d, z0], [m, d, n], [m, y, n], [x0, y, z0]], { ...c, light: 1 }); quad(A.hull, [[m, d, n], [x1, d, z0], [x1, y, z0], [m, y, n]], { ...c, light: 1.15 }); quad(A.deck, [[x0, d - 0.03, z0], [m, d - 0.03, n], [m, d - 0.03, n], [x1, d - 0.03, z0]], c);
  quad(A.hull, [[x1, d, z1], [x0, d, z1], [x0, y, z1], [x1, y, z1]], { ...c, light: 0.85 }); }

car(A.whiteCar, 4.6, 0.6, 1, 0.02, A.plate); car(A.darkCar, 1, 26, -1, 0.02, A.plate2); car(A.whiteCar, -20.8, 8, -1, 0.02);
for (const [x, z] of [[-16.4, -6], [-16.4, 8], [-16.4, 32]]) { sprite(A.lime, x, 0.1, z, 5.4, 7.6); dark(x - 0.7, x + 0.7, z - 1.2, z + 1.2, 0.135); solid.push([x - 0.25, x + 0.25, z - 0.25, z + 0.25]); }
for (const [x, z] of [[-0.4, -4], [-0.4, 9]]) { sprite(A.lantern, x, 0.12, z, 1.3, 4.4); solid.push([x - 0.2, x + 0.2, z - 0.2, z + 0.2]); }
sprite(A.tourist, -0.3, 0.12, 14.2, 0.9, 1.8); sprite(A.walker, 8.4, 0.12, 17.6, 0.8, 1.8); sprite(A.walker, -22, 0.12, 26, 0.8, 1.8, { light: 0.92 }); solid.push([-0.6, 0, 13.9, 14.5], [8.1, 8.7, 17.3, 17.9], [-22.3, -21.7, 25.7, 26.3]);

export const pigeons = flock([[3, 9, 0], [3.7, 9.7, 0], [2.4, 10.3, 0], [8, 9.6, 0.12], [26, 12.6, 0.03], [26.8, 11.8, 0.03], [-18.6, 22, 0]]);
export const areas = [[-0.95, 9.6, -13, 36], [-16, -0.5, 20.3, 23.7], [-23, -15.45, -13, 36], [9, 21, 11.9, 14.1], [20.4, 31.5, 6.4, 20.6]];
export const START = { x: 2.6, z: -8, yaw: 0.02, pitch: 0.08 };
export const SKY = { tex: A.sky, top: A.SKY.top, below: '#b39aa0', clue: { id: 'dome', az: [-6.9, -0.4], el: [0.3, 9.4] } };
