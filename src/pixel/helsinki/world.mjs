// Siltasaarenkatu, from Hakaniemi up to the church of Kallio. z runs north.
import { S, bread, face, flat, metro, stood, texture, things, town, writer } from '../asia.mjs';
import { free } from '../layouts.mjs';
import * as M from '../sights2.mjs';
export { ANSWER, CLUES } from './clues.mjs';
const w = writer({}, 'fi');
const pies = things((s, x, y) => { s.ell(x, y - 0.09, 0.24, 0.1, '#8a5a3a'); s.ell(x, y - 0.11, 0.17, 0.06, '#f7e6b0'); for (let k = -3; k < 4; k++) s.rect(x + k * 0.065 - 0.01, y - 0.18, 0.02, 0.05, '#6d4028'); }, 1.6);
const names = [['SILTASAARENKATU', 14], ['BROHOLMSGATAN', 14]], way = { back: '#23407c', ink: '#ffffff', pad: 4 };
export const { quads, sprites, solid, tick, pigeons, areas, START, groundAt, SKY } = town({
  gap: { side: 'R', after: 1, len: 58 }, gapGround: S.pave('#a9a5a4', '#9b9796', '#7f7b7c', 0.5, 0.5), areas: [[-9.4, 9.4, -13, 38], [9, 34, 0.5, 38]], start: { yaw: 0.25 },
  base: { w: 13, n: 5, floors: 6, floor: 3.3 }, houses: [{ wall: '#d9cbb0', low: '#c5b699', seed: 1 }, { wall: '#c9a98a', low: '#b59677', seed: 2 }, { wall: '#e6dfd0', low: '#d2cabb', seed: 3, modern: true, trim: '#c4bcac' }, { wall: '#b9836a', low: '#a5725a', seed: 4 }, { wall: '#cfd2c4', low: '#bbbeb0', seed: 5 }],
  R: [{ name: 'KARJALANPIIRAKAT', back: '#5b2f22', ink: '#ffe9b8', w: 7.4, show: pies, clue: 'pies', menu: ['KARJALANPIIRAKKA', '3,50 €', 'KORVAPUUSTI', '4,90 €', 'LOHIKEITTO', '14,50 €', 'LONKERO', '8,00 €'] }],
  L: [{ name: 'KAHVILA', back: '#e9e6e0', ink: '#5b2f22', show: bread, cafe: ['#8a5a34'] }, { name: 'APTEEKKI', back: '#2f8f5a', ink: '#ffffff', show: S.counter() }, { name: 'KALLION KIRPPIS', back: '#e3b54a', ink: '#2b2a38', clue: 'kallio' }, { name: 'DIVARI', back: '#3f6fa3', ink: '#ffffff' }],
  tram: { body: '#3f8f5a', low: '#2f7a4a', band: '#f2cf4a', head: '9 ILMALA', num: '9', label: 'HSL', modern: true, z: 26 }, plate: { land: 'FIN' }, cars: [['estate', 'grey', 'ZKB-418'], ['hatch', 'white', 'GNT-672'], ['electric', 'blue', 'XRA-905'], ['crossover', 'black', 'CLO-237']], carsR: [12.2, 43], carsL: [17.2, 58],
  sights: [[M.kallio, 0, 185, 'church', { k: 1, y: 4 }]], tree: 'lime', treesR: [62, 80], treesL: [30, 76, 96], air: 'pale', walk: ['#b3b0b4', '#a6a3a8', '#8a878f', 0.5, 0.5],
  more({ K, walls }) { for (const [a, l] of [[walls.R[0], 1], [walls.L[1], 0.92]]) { const t = w.tag(names, way); K.box(a.P, t.tex, 12.6 - t.w, 3.1, t.w, t.h, 0.02, 0.08, l, { clue: 'sign', side: flat('#ffffff') }); }
    { const t = w.tag([['SAUNA', 20]], { back: '#1d1c26', ink: '#ff5c6c', edge: '#ff5c6c', pad: 8 }), a = walls.L[1]; K.box(a.P, t.tex, 1, 5.4, t.w, t.h, 0.02, 0.14, 1.15, { clue: 'sauna', side: flat('#1d1c26') }); }
    metro(K, 7.1, 7.8, { letter: 'M', back: '#f07a1f', name: 'HAKANIEMI', sub: 'HAGNÄS', clue: 'metro' }); stood(K, -7.8, 24.3, 2.1, w.tag([['HAKANIEMI', 14], ['HAGNÄS  9', 8]], { back: '#2f7a4a' }), 'stop');
    K.sprite(texture(1.3, 1.9, 40, (s) => { s.rect(0.1, 0.5, 1.1, 1.4, '#f2cf4a'); s.rect(0.1, 0.5, 1.1, 0.1, '#2b2a38'); s.rect(0.25, 0.85, 0.8, 0.5, '#ffffff'); w.W.text(s, 'POSTI', 0.65, 0.98, '#e07a1f', 1 / 40, 0.5, 8); s.rect(0.25, 0.7, 0.8, 0.07, '#2b2a38'); }), 7.6, 0.12, 1.6, 0.9, 1.3, { clue: 'post' }); K.solid.push([7.1, 8.1, 1.3, 1.9]);
    // The market hall of red brick, and the tents in front of it
    const hall = { w: 15, n: 5, floors: 2, floor: 4.4, ground: 5, wall: '#a8553f', low: '#94452f', bricks: true, trim: '#e6d8c0', roof: '#4a5a58', win: [1.4, 2.4], gable: 'neck', gh: 4 }, f = S.facade({ ...hall, seed: 3 }), g = S.facade({ ...hall, w: 26, n: 8, gable: false, seed: 4 }); free(K, f, g, 26, 17, { clue: 'hall' }); { const t = w.tag([['KAUPPAHALLI', 20], ['SALUHALL', 14]], { back: '#23407c', ink: '#ffffff', pad: 5 }); K.box(face.S(17, 26), t.tex, (15 - t.w) / 2, 4.2, t.w, t.h, 0.02, 0.1, 1, { clue: 'hall', side: flat('#ffffff') }); }
    const tent = (goods) => texture(3.4, 2.9, 30, (s) => { s.poly([[1.7, 0], [3.4, 0.85], [0, 0.85]], '#f07a1f'); s.poly([[1.7, 0], [3.4, 0.85], [2.2, 0.85]], '#d9661a'); s.rect(0, 0.82, 3.4, 0.3, '#ff9038'); for (const x of [0.12, 3.2]) s.rect(x, 1.1, 0.08, 1.8, '#c9c4cc'); s.ell(1.75, 1.45, 0.17, 0.2, '#f0c7a4'); s.ell(1.75, 1.34, 0.19, 0.11, '#5b3a2c'); s.rrect(1.45, 1.62, 0.6, 0.6, 0.1, '#3f6fa3'); s.rect(0.2, 1.95, 3, 0.95, '#e6d8c0'); s.rect(0.2, 1.95, 3, 0.1, '#b9a07a'); for (let i = 0; i < 26; i++) s.ell(0.35 + (i % 13) * 0.225, 1.9 - Math.floor(i / 13) * 0.12, 0.11, 0.1, goods[i % goods.length]); });
    [['#c8202f', '#23407c'], ['#f2932e', '#4c9b57'], ['#4c9b57', '#e4323c', '#e8d6b4'], ['#f7e6b0', '#8a5a34']].forEach((c, i) => [[14, 5 + i * 8], [20, 8 + i * 7.5]].forEach(([x, z]) => { K.sprite(tent(c), x, 0.12, z, 3.4, 2.9, { clue: 'market' }); K.solid.push([x - 1.5, x + 1.5, z - 0.5, z + 0.5]); })); },
});
