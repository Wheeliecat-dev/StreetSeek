/**
 * Writes public/flags from the flags of flagcdn.com, which are free to use.
 *
 *   npm install --no-save sharp
 *   node scripts/build-flags.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { STATES } from '../src/lib/quizzes.ts';

const WORKERS = 4;

mkdirSync('public/flags', { recursive: true });
const queue = [...STATES];
await Promise.all(Array.from({ length: WORKERS }, async () => {
  for (let code = queue.shift(); code; code = queue.shift()) {
    const res = await fetch(`https://flagcdn.com/w640/${code.toLowerCase()}.png`);
    if (!res.ok) throw new Error(`${code}: HTTP ${res.status}`);
    const png = Buffer.from(await res.arrayBuffer());
    writeFileSync(`public/flags/${code}.webp`, await sharp(png).webp({ lossless: true, effort: 6 }).toBuffer());
  }
}));
console.log(`${STATES.size} flags`);
