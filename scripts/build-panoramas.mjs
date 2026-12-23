/**
 * Saves a smaller copy of the Panoramax picture of every place, which the game shows
 * when Panoramax is slow or refuses.
 *
 *   npm install --no-save sharp
 *   node scripts/build-panoramas.mjs [how many]
 *
 * Pictures land in supabase/files/panoramax and are skipped when they exist, so it can be
 * stopped and started again. Their makers and licences go to public/data/panoramas.json.
 * README.md tells how to upload them.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' });
const { roadBearings } = await vite.ssrLoadModule('/src/providers/imagery/links.ts');
await vite.close();

const OUT = 'supabase/files/panoramax';
const LIST = 'public/data/panoramas.json';
const WIDTH = 3072;
/** Keeps all copies together within Supabase's free storage of 1 GB. */
const MAX_BYTES = 330_000;
const WORKERS_PER_HOST = 2;
const PAUSE_MS = 400;

mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const ids = JSON.parse(readFileSync('public/data/locations.json', 'utf8')).locations.map((l) => l.id)
  .slice(0, Number(process.argv[2]) || undefined);

/** Each server is run by volunteers, so all requests to one wait when it asks for that. */
const quietUntil = new Map();
async function politeFetch(url) {
  const { host } = new URL(url);
  for (let attempt = 1; attempt <= 6; attempt++) {
    while (Date.now() < (quietUntil.get(host) ?? 0)) await sleep(quietUntil.get(host) - Date.now());
    const res = await fetch(url, { signal: AbortSignal.timeout(60_000) }).catch(() => null);
    if (res?.ok) return res;
    if (res && res.status !== 429 && res.status < 500) throw new Error(`HTTP ${res.status}`);
    const seconds = Number(res?.headers.get('retry-after')) || 10 * attempt;
    quietUntil.set(host, Date.now() + seconds * 1000);
  }
  throw new Error('No answer after 6 attempts');
}

const items = [];
for (let i = 0; i < ids.length; i += 50) {
  const batch = ids.slice(i, i + 50);
  const res = await politeFetch(`https://api.panoramax.xyz/api/search?limit=50&ids=${batch.join(',')}`);
  items.push(...(await res.json()).features);
  await sleep(PAUSE_MS);
}
console.log(`${items.length} of ${ids.length} pictures still exist`);

const at = ({ coordinates: [lng, lat] }) => ({ lat, lng });
const entries = Object.fromEntries(items.map((item) => {
  const near = item.links.filter((l) => (l.rel === 'prev' || l.rel === 'next') && l.geometry).map((l) => at(l.geometry));
  return [item.id, {
    azimuth: item.properties['view:azimuth'] ?? 0,
    roads: roadBearings(at(item.geometry), near).map((b) => Math.round(b)),
    author: item.properties['geovisio:producer'] ?? 'Panoramax contributor',
    license: item.properties.license?.replace(/^\[|\]$/g, '') ?? 'open license',
  }];
}));

async function save(item) {
  const source = Buffer.from(await (await politeFetch(item.assets.hd.href)).arrayBuffer());
  let picture;
  for (const quality of [52, 42, 32, 24]) {
    picture = await sharp(source).resize(WIDTH, WIDTH / 2, { fit: 'fill' }).webp({ quality, effort: 4 }).toBuffer();
    if (picture.length <= MAX_BYTES) break;
  }
  const file = `${OUT}/${item.id}.webp`;
  await writeFile(`${file}.part`, picture);
  renameSync(`${file}.part`, file);
}

const failed = [];
let done = 0;
const byHost = Map.groupBy(items.filter((i) => !existsSync(`${OUT}/${i.id}.webp`)), (i) => new URL(i.assets.hd.href).host);
console.log([...byHost].map(([host, list]) => `${host}: ${list.length}`).join('\n'));
await Promise.all([...byHost.values()].flatMap((list) => Array.from({ length: WORKERS_PER_HOST }, async () => {
  for (let item = list.pop(); item; item = list.pop()) {
    await save(item).catch((error) => { failed.push(item.id); console.log(`${item.id}: ${error.message}`); });
    if (++done % 100 === 0) console.log(`${done} saved or tried, ${failed.length} failed`);
    await sleep(PAUSE_MS);
  }
})));

const saved = Object.entries(entries).filter(([id]) => existsSync(`${OUT}/${id}.webp`)).sort(([a], [b]) => (a < b ? -1 : 1));
writeFileSync(LIST, `{\n${saved.map(([id, e]) => `${JSON.stringify(id)}:${JSON.stringify(e)}`).join(',\n')}\n}\n`);
console.log(`Done. ${saved.length} pictures, ${failed.length} failed.`);
