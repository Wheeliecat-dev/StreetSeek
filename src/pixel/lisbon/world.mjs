// The Lisbon street as flat pieces in space. x is right, y is up, z runs down the street to the river. Metres.
import * as A from './art.mjs';
import { LIGHT, face, kit, plain, plant } from '../common.mjs';
export { ANSWER, CLUES } from './clues.mjs';

const { quads, sprites, solid, quad, put, box, floor, dark, sprite, flock } = kit();
export { quads, sprites, solid };
const stone = plain('#e9dcc6');

function house(side, at, a, b, o) {
  const P = face[side](at, a, b), w = b - a, h = A.heightOf(o), light = o.light ?? LIGHT[side], y0 = o.y0 ?? 0;
  put(P, A.facade(w, o), 0, y0, w, h, 0, { light, clue: o.clue });
  // Roof with an edge over the street, and side walls for where the next house is lower.
  const top = h + y0, plain = A.wallTexture(o.wall, o.low ?? o.wall), deep = o.deep ?? 8, half = deep / 2;
  quad(A.roof, [P(0, top + half * 0.6, -half), P(w, top + half * 0.6, -half), P(w, top - 0.1, 0.4), P(0, top - 0.1, 0.4)], { light: Math.min(1, light + 0.1), uv: [w / 2.4, half / 2] });
  // Side walls stand just inside the corners. In the same plane as a street front or a neighbour they would flicker.
  for (const u of [0.05, w - 0.05]) {
    quad(plain, [P(u, top, 0), P(u, top, -deep), P(u, y0, -deep), P(u, y0, 0)], { light: 0.84, uv: [deep / 4, h / 4] });
    quad(plain, [P(u, top + half * 0.6, -half), P(u, top + half * 0.6, -half), P(u, top, -deep), P(u, top, 0)], { light: 0.84 });
  }
  if (o.balcony !== undefined) for (const c of A.windowsOf(w, o)) {
    const y = y0 + A.sill(o.balcony) - 0.2; box(P, stone, c - 0.9, y, 1.8, 0.16, 0, 0.65, light);
    put(P, A.railing, c - 0.9, y + 0.16, 1.8, 0.95, 0.62, { light }); for (const u of [c - 0.9, c + 0.9]) quad(A.railing, [P(u, y + 1.11, 0), P(u, y + 1.11, 0.62), P(u, y + 0.16, 0.62), P(u, y + 0.16, 0)], { light, uv: [0.35, 1] });
  }
  return { P, light };
}

const cream = { wall: '#fbf1df', low: '#e9dcc4' }, yellow = { wall: '#ffd983', low: '#f0c163' }, pink = { wall: '#f4a7a0', low: '#e58d88' }, salmon = { wall: '#f49a86', low: '#e27f6e' }, ochre = { wall: '#f2b36b', low: '#de9a52' };
const green = ['#3b8a78', '#2a6a5e'], white = ['#fff4e0', '#d9c9b0'], blue = ['#4f8df0', '#3a6cc0'], brick = ['#b5574a', '#8f4038'];

// Left side of the street, in the shade
house('L', -6, -8, 1, { ...yellow, shutters: green, windows: 4, pots: 1 });
const shop = house('L', -6, 1, 10, { wall: '#dfeaf6', tiles: ['#eef4ff', '#4f86cf'], windows: 4, balcony: 0, pots: 1, shop: 1, clue: 'tiles' });
house('L', -6, 10, 18, { ...pink, shutters: white, balcony: 1, floors: 3, door: 0.3 });
house('L', -6, 18, 26, { ...cream, shutters: blue, pots: 1, doors: ['#4f6fd0', '#3a52a5'] });
house('L', -6, 26, 35, { ...ochre, balcony: 1, floors: 3 });
house('L', -6, 35, 46, { wall: '#fff8ea', tiles: ['#fff8ea', '#5aa88f'], windows: 4 });
// Right side, in the sun, with the alley between 12 and 15
house('R', 6, -8, 3, { ...cream, windows: 4, floors: 3, shutters: brick, balcony: 1 });
const signHouse = house('R', 6, 3, 12, { ...salmon, shutters: white, windows: 4, pots: 1, balcony: 1, door: 0.8, doors: ['#3f7fc4', '#2c5f99'], keep: [3.1, 5.6] });
house('R', 6, 15, 23, { ...yellow, shutters: green, floors: 3, balcony: 0 });
house('R', 6, 23, 31, { wall: '#dfeaf6', tiles: ['#fff4e0', '#e0a03c'], pots: 1, doors: ['#b23646', '#8a2836'] });
house('R', 6, 31, 39, { ...cream, floors: 3, shutters: brick });
house('R', 6, 39, 46, { wall: '#f6b8c0', low: '#e59da8', balcony: 0 });
// The square behind you
house('S', -8, -18, -6, { ...pink, windows: 5, shutters: white, pots: 1, light: 0.9 });
house('S', -8, 6, 18, { ...ochre, windows: 5, balcony: 0, light: 0.9 });
house('L', -18, -22, -8, { ...yellow, windows: 5, floors: 2, arch: 1, light: 0.95 });
house('R', 18, -22, -8, { ...salmon, windows: 5, shutters: green, light: 1 });
house('N', -22, 7, 18, { ...cream, windows: 4, shutters: blue });
house('N', -22, -18, -7, { ...cream, windows: 4, shutters: brick, floors: 3 });
const ch = face.N(-22, -7, 7);
box(ch, stone, 0, 0, 14, 0.5, 0, 0.5, 0.92); put(ch, A.church(14, 17), 0, 0.5, 14, 17, 0.5, { light: 0.97 }); for (const [i, d] of [0.6, 1.1, 1.6].entries()) box(ch, stone, 3 - i * 0.5, 0, 8 + i, 0.48 - i * 0.17, 0, d + 0.5, 0.95);
// The alley: walls, steps and a small café at the top
house('N', 12.04, 6.04, 17, { ...salmon, floors: 1, windows: 3, light: 0.8, door: 0.75, keep: [0, 7.6], doors: ['#2f7d5b', '#23624a'], deep: 1 });
house('S', 14.96, 6.04, 17, { ...yellow, floors: 1, windows: 3, light: 0.86, door: 0.2, keep: [3.6, 11], pots: 1, deep: 1 });
const cafe = house('R', 17, 12, 15, { ...cream, floors: 2, windows: 1, light: 0.94, y0: 1.48, pots: 1, balcony: 0 });
put(cafe.P, A.cafeBoard, 0.6, 4.45, 1.8, 0.7, 0.05, { light: 1 });

// Shop front
put(shop.P, A.board, 1.4, 3.3, 6.2, 0.75, 0.2, { light: 0.95, clue: 'bakery' }); box(shop.P, plain('#173c2b'), 1.4, 3.3, 6.2, 0.75, 0, 0.18, 0.8);
quad(A.awning, [shop.P(0.5, 3.2, 0.05), shop.P(5.9, 3.2, 0.05), shop.P(5.9, 2.7, 1.2), shop.P(0.5, 2.7, 1.2)], { light: 0.95 }); put(shop.P, A.valance, 0.5, 2.37, 5.4, 0.33, 1.2, { light: 0.95 });
put(signHouse.P, A.streetSign, 3.35, 2.4, 2.05, 1.05, 0.05, { clue: 'sign' }); put(signHouse.P, A.arms, 1.9, 2.4, 0.95, 1.2, 0.05, { clue: 'arms' });

// Ground. The far strip on the left lies in the shadow of the houses.
quad(A.road, [[-3.6, 0, 46], [3.6, 0, 46], [3.6, 0, -8], [-3.6, 0, -8]], { uv: [1, 9], flat: 1 });
for (const x of [-6, 3.6]) floor(A.pavement, x, x + 2.4, -8, 46, 0.12, 2.4, 6, { light: x < 0 ? 0.8 : 1, clue: 'pavement' });
for (const [x, l] of [[-3.6, 0.7], [3.6, 1]]) quad(A.kerb, [[x, 0.12, -8], [x, 0.12, 46], [x, 0, 46], [x, 0, -8]], { light: l, flat: 1 });
for (const x of [-6, 3.6]) quad(A.kerb, [[x, 0.12, -8], [x + 2.4, 0.12, -8], [x + 2.4, 0, -8], [x, 0, -8]], { light: 0.85, flat: 1 });
quad(A.square, [[-18, 0, -8], [18, 0, -8], [18, 0, -22], [-18, 0, -22]], { flat: 1 });
floor(A.flatStone, 6, 10, 12, 15, 0.12, 2, 2, { light: 0.86 }); floor(A.flatStone, 13.2, 17, 12, 15, 1.48, 2, 2, { light: 0.9 });
for (let i = 0; i < 8; i++) { const x = 10 + i * 0.4, y = 0.12 + (i + 1) * 0.17; quad(A.flatStone, [[x, y, 15], [x, y, 12], [x, y - 0.17, 12], [x, y - 0.17, 15]], { light: 0.72, uv: [1.5, 0.09] }); floor(A.flatStone, x, x + 0.4, 12, 15, y, 2, 2, { light: 0.94 }); }
quad(A.river, [[-300, -4, 500], [300, -4, 500], [300, -4, 46], [-300, -4, 46]], { uv: [40, 30] });
put(face.S(46, -6), A.parapet, 0, 0, 12, 1, 0, { light: 0.95 });
export const groundAt = (x, z) => (x > 6 ? (x < 10 ? 0.12 : 0.12 + Math.min(8, Math.floor((x - 10) / 0.4) + 1) * 0.17) : z > -8 && Math.abs(x) > 3.6 ? 0.12 : 0);

// Tram 28, waiting at its stop
dark(-3.3, -0.1, 13.6, 23);
for (const z of [14, 22.6]) quad(A.tramFront, z === 14 ? [[-2.9, 4.3, z], [-0.5, 4.3, z], [-0.5, 0, z], [-2.9, 0, z]] : [[-0.5, 4.3, z], [-2.9, 4.3, z], [-2.9, 0, z], [-0.5, 0, z]], { light: 0.96, clue: 'tram' });
quad(A.tramSide, [[-0.5, 3.4, 22.6], [-0.5, 3.4, 14], [-0.5, 0, 14], [-0.5, 0, 22.6]], { clue: 'tram' }); quad(A.tramSide, [[-2.9, 3.4, 14], [-2.9, 3.4, 22.6], [-2.9, 0, 22.6], [-2.9, 0, 14]], { light: 0.78, clue: 'tram' });
quad(plain('#c9b797'), [[-2.8, 3.38, 22.6], [-0.6, 3.38, 22.6], [-0.6, 3.38, 14], [-2.8, 3.38, 14]], { clue: 'tram' });
for (const x of [-1.5, 1.7]) quad(plain('#4a4060'), [[x, 5.64, -8], [x, 5.64, 46], [x, 5.6, 46], [x, 5.6, -8]]);

// The parked car
{ const x0 = 3.75, x1 = 5.35, z = 17, y = 0.1; dark(x0 - 0.25, x1 + 0.25, z - 0.2, z + 3.8, 0.135);
  quad(A.carSide, [[x0, y + 1.5, z], [x0, y + 1.5, z + 3.6], [x0, y, z + 3.6], [x0, y, z]], { light: 0.88 }); quad(A.carSide, [[x1, y + 1.5, z], [x1, y + 1.5, z + 3.6], [x1, y, z + 3.6], [x1, y, z]]);
  quad(A.carRear, [[x0, y + 1.5, z], [x1, y + 1.5, z], [x1, y, z], [x0, y, z]], { light: 0.95 }); quad(A.carFront, [[x1, y + 1.5, z + 3.6], [x0, y + 1.5, z + 3.6], [x0, y, z + 3.6], [x1, y, z + 3.6]], { light: 0.9 });
  const up = (tex, za, ya, zb, yb) => quad(tex, [[x0, y + yb, z + zb], [x1, y + yb, z + zb], [x1, y + ya, z + za], [x0, y + ya, z + za]]); up(A.carTop, 0.12, 1.5, 2.1, 1.5); up(A.carGlass, 2.1, 1.5, 2.6, 0.95); up(A.carTop, 2.6, 0.95, 3.6, 0.9);
  quad(A.plate, [[4.1, 0.72, z - 0.03], [5, 0.72, z - 0.03], [5, 0.53, z - 0.03], [4.1, 0.53, z - 0.03]], { clue: 'plate' });
}
// The post box, eight sides
{ const cx = 5.1, cz = -6.4, r = 0.32, y = 0.12, h = 1.35, turn = Math.PI * 0.75; dark(cx - 0.5, cx + 0.5, cz - 0.5, cz + 0.5, 0.135);
  const at = (i, k = 1) => { const a = turn + Math.PI + (i / 8) * Math.PI * 2; return [cx + Math.sin(a) * r * k, cz + Math.cos(a) * r * k]; };
  for (let i = 0; i < 8; i++) { const [ax, az] = at(8 - i), [bx, bz] = at(7 - i), q = quad(A.postBox, [[ax, y + h, az], [bx, y + h, bz], [bx, y, bz], [ax, y, az]], { light: 0.82 + 0.18 * Math.abs(Math.sin(i * 0.4)), clue: 'post' }); q.part = [i / 8, (i + 1) / 8];
    const [cx1, cz1] = at(i, 1.18), [dx, dz] = at(i + 1, 1.18); quad(A.postTop, [[cx, y + h + 0.24, cz], [cx, y + h + 0.24, cz], [cx1, y + h - 0.02, cz1], [dx, y + h - 0.02, dz]], { light: 0.85 + (i % 2) * 0.1, clue: 'post' }); }
}

for (const [z, s] of [[-3, 1], [10.6, 1], [26, 1], [3.2, -1], [23.5, -1]]) quad(A.lantern, s > 0 ? [[-6 + 0.9, 4.8, z], [-6, 4.8, z], [-6, 3.6, z], [-5.1, 3.6, z]] : [[5.1, 4.8, z], [6, 4.8, z], [6, 3.6, z], [5.1, 3.6, z]]);
for (const [z, y, tex] of [[1.5, 7.2, A.flags(3)], [10.8, 6.5, A.flags(0)], [15.5, 7.4, A.laundry], [23, 6.4, A.flags(2)], [30, 6.6, A.flags(4)]]) quad(tex, [[-6, y + 2.4, z], [6, y + 2.4, z], [6, y, z], [-6, y, z]], { sway: tex === A.laundry ? 0.16 : 0.1 });

// Things that always turn towards you
for (const [x, z] of [[5.5, 11.4], [-5.5, 11.4], [5.5, 2], [-5.4, -7.2], [5.5, 25], [-5.5, 28]]) sprite(plant, x, 0.12, z, 1, 1.7, { light: x < 0 ? 0.85 : 1 });
sprite(plant, 16.4, 1.48, 12.6, 0.9, 1.5); sprite(A.table, 15.7, 1.48, 14.3, 1.1, 0.8); sprite(A.rooster, 15.7, 2.26, 14.3, 0.74, 0.9, { clue: 'rooster' }); sprite(A.menu, 14.1, 1.48, 12.5, 0.8, 1.15, { clue: 'menu' });
export const pigeons = flock([[1, 4.4], [1.7, 5.1], [0.6, 5.6], [2.3, 4.3], [-1, 6.2], [-3, -12], [-2.2, -12.6]]);

// Where you can stand, and what is in the way: [x0, x1, z0, z1]
export const areas = [[-5.6, 5.6, -8.4, 24], [-12, 12, -15.5, -8.4], [5, 16.3, 12.4, 14.6]];
solid.push([-3.3, -0.1, 13.6, 23], [3.5, 5.6, 16.7, 20.9], [4.7, 5.5, -6.8, -6], [15.2, 16.4, 13.9, 14.7]);
for (const [x, z] of [[5.5, 11.4], [-5.5, 11.4], [5.5, 2], [-5.4, -7.2]]) solid.push([x - 0.3, x + 0.3, z - 0.3, z + 0.3]);

export const START = { x: 0.3, z: -1, yaw: 0, pitch: 0.03 };
/** The picture all around, and the part of it that is a clue: from the left, from the bottom, in degrees. */
export const SKY = { tex: A.sky, top: A.SKY.top, below: '#93bdda', clue: { id: 'bridge', az: [-15, 15], el: [-0.5, 8.5] } };
