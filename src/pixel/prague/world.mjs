// Seifertova in Žižkov. z runs east-north-east, up the hill.
import { books, S, fruit, metro, mosaic, plaque, things, town } from '../town.mjs';
import * as M from '../sights.mjs';
export { ANSWER, CLUES } from './clues.mjs';
const v = (wall, low, seed, o) => ({ wall, low, trim: '#fbf4e6', seed, ...o }), beer = things((s, x, y) => { s.rect(x - 0.13, y - 0.36, 0.24, 0.36, '#f2b93a'); s.rect(x - 0.15, y - 0.46, 0.28, 0.14, '#ffffff'); s.ring(x + 0.16, y - 0.2, 0.09, 0.04, '#dfe8ee'); });
export const { quads, sprites, solid, tick, pigeons, areas, START, groundAt, SKY } = town({
  base: { w: 11, n: 4, floors: 5, floor: 3.4 }, houses: [v('#efc3b0', '#dfae99', 1), v('#f3e2b3', '#e2cf9b', 2, { w: 12 }), v('#bcd3b4', '#a8c1a0', 3), v('#e9e2d6', '#d6cebf', 4, { w: 12 }), v('#e3b98a', '#d1a475', 5), v('#c3cfdb', '#aebccb', 6)],
  R: [{ name: 'HOSPODA', back: '#2f5d3a', ink: '#ffe9b8', show: beer, clue: 'pub', cafe: ['#7a5a44'] }, { menu: ['PIVO 0,5 L', '58 KČ', 'SVÍČKOVÁ', '189 KČ'], menuBack: '#2f5d3a', name: 'PIZZERIE', back: '#a8303a', ink: '#ffffff', show: S.counter() }, { name: 'VEČERKA', back: '#f0c02e', ink: '#8a1f2a', show: fruit, clue: 'store', awning: '#4c9b57' }, { name: 'LÉKÁRNA', back: '#2f8f5a', ink: '#ffffff', show: S.counter() }, { name: 'KVĚTINY', back: '#d98aa8', ink: '#ffffff' }],
  L: [{ name: 'POTRAVINY', back: '#33506a', ink: '#ffffff', show: fruit }, { name: 'ANTIKVARIÁT', back: '#7a4a34', ink: '#ffe9b8', show: books, w: 6.6 }, { name: 'ZASTAVÁRNA', back: '#ffc52e', ink: '#1d1c26', w: 6.6 }, { name: 'KAVÁRNA', back: '#3a2a26', ink: '#ffffff', show: S.counter(), cafe: ['#ffffff'] }],
  tram: { body: '#efe3c8', low: '#c8202f', band: '#c8202f', head: '9 ŘEPY', num: '9', len: 15, z: 23 }, plate: { land: 'CZ' }, cars: [['estate', 'green', '4AX 2817'], ['hatch', 'silver', '1AF 9032'], ['estate', 'grey', '6AB 5140'], ['city', 'red', '3AK 7718'], ['suv', 'white', '8AE 0246'], ['van', 'white', '5SC 6391'], ['cab', 'yellow', 'EL 402 TX', { sign: 'TAXI' }]],
  walk: mosaic('#e6e2df', '#6f6a74', '#a39fa3'), cobble: ['#8f8a90', '#827d85', '#696571', 0.25, 0.25], tree: 'gold', treesR: [31, 58, 76], treesL: [-9.5, 30, 58], gap: { side: 'R', after: 4, len: 20 }, sights: [[M.procopius, 25, 43, 'church', { k: 0.72 }], [M.zizkov, 33, 118, 'tv', { k: 0.62 }]],
  more(T) { const { K } = T, red = { back: '#b81f2c' }; plaque(T, 'R', 0, 6.95, 3.2, ['SEIFERTOVA', 'ŽIŽKOV, PRAHA 3'], 'sign', red); plaque(T, 'R', 1, 6.95, 3.2, ['SEIFERTOVA', 'ŽIŽKOV, PRAHA 3'], 'sign', red); plaque(T, 'L', 1, 7.4, 3.2, ['SEIFERTOVA', 'ŽIŽKOV, PRAHA 3'], 'sign', red); metro(K, 6.3, 17.4, { back: '#2f9a4e', name: 'JIŘÍHO Z PODĚBRAD', clue: 'metro' });
    for (const q of K.quads) if (q.flat && !q.clue && Math.abs(q.p[0][1] - 0.12) < 0.001) q.clue = 'paving'; },
});
