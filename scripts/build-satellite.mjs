/**
 * Makes one satellite picture for every place in public/data/locations.json.
 *
 *   npm install --no-save sharp geotiff proj4
 *   node scripts/build-satellite.mjs [how many]
 *
 * Source: the open Sentinel-2 archive on AWS, 10 metres per pixel. Pictures land in
 * supabase/files/satellite and are skipped when they exist, so it can be stopped and
 * started again. README.md tells how to upload them.
 */
import { existsSync, mkdirSync, readFileSync, renameSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { fromUrl } from 'geotiff';
import proj4 from 'proj4';
import sharp from 'sharp';

const OUT = 'supabase/files/satellite';
const SEARCH = 'https://earth-search.aws.element84.com/v1/search';
const SIZE = 1024; // pixels of 10 m, so about 10 km
const WORKERS = 20;
const SCENES = 8;
/** Share of the picture that may be cloud, shadow, snow or missing before another day is tried. */
const CLEAR = 0.005;
const ACCEPTABLE = 0.05;
/** Classes of the scene classification: no data, defective, shadow, cloud (3), cirrus, snow. */
const BAD = new Set([0, 1, 3, 8, 9, 10, 11]);

mkdirSync(OUT, { recursive: true });
const all = JSON.parse(readFileSync('public/data/locations.json', 'utf8')).locations;
const limit = Number(process.argv[2]) || all.length;
const step = Math.max(1, Math.floor(all.length / limit));
const todo = all.filter((_, i) => i % step === 0).slice(0, limit).filter((l) => !existsSync(`${OUT}/${l.id}.webp`));

async function retry(run, tries = 4) {
  for (let i = 1; ; i++) {
    try {
      return await run();
    } catch (error) {
      if (i === tries) throw error;
      await new Promise((resolve) => setTimeout(resolve, 2000 * i));
    }
  }
}

const scenesAt = ({ longitude, latitude }) => retry(async () => {
  const res = await fetch(SEARCH, {
    method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(30_000),
    body: JSON.stringify({
      collections: ['sentinel-2-l2a'], intersects: { type: 'Point', coordinates: [longitude, latitude] },
      datetime: '2022-01-01T00:00:00Z/..', query: { 'eo:cloud_cover': { lt: 40 } },
      sortby: [{ field: 'properties.eo:cloud_cover', direction: 'asc' }], limit: 40,
    }),
  });
  if (!res.ok) throw new Error(`Search answered HTTP ${res.status}`);
  return (await res.json()).features;
});

/** The square around a place in one scene, as pixel bounds at a resolution. Null when it leaves the scene. */
function windowIn(scene, place, metres) {
  const code = scene.properties['proj:epsg'] ?? Number(scene.properties['proj:code']?.split(':')[1]);
  const [, , left, , , top] = scene.assets.visual['proj:transform'];
  const utm = `+proj=utm +zone=${code % 100} ${code >= 32700 ? '+south ' : ''}+datum=WGS84 +units=m`;
  const [x, y] = proj4(utm, [place.longitude, place.latitude]);
  const size = (SIZE * 10) / metres;
  const x0 = Math.round((x - left) / metres - size / 2);
  const y0 = Math.round((top - y) / metres - size / 2);
  const edge = 109_800 / metres;
  return x0 < 0 || y0 < 0 || x0 + size > edge || y0 + size > edge ? null : [x0, y0, x0 + size, y0 + size];
}

async function picture(place) {
  let best = null;
  const usable = (await scenesAt(place)).filter((s) => s.assets.visual && s.assets.scl && windowIn(s, place, 10));
  for (const scene of usable.slice(0, SCENES)) {
    const share = await retry(async () => {
      const [classes] = await (await fromUrl(scene.assets.scl.href)).readRasters({ window: windowIn(scene, place, 20) });
      return classes.reduce((n, c) => n + BAD.has(c), 0) / classes.length;
    }).catch(() => 1);
    if (!best || share < best.share) best = { scene, share };
    if (share < CLEAR) break;
  }
  if (!best || best.share > ACCEPTABLE) return false;
  const pixels = await retry(async () =>
    (await fromUrl(best.scene.assets.visual.href)).readRasters({ window: windowIn(best.scene, place, 10), interleave: true }));
  const file = `${OUT}/${place.id}.webp`;
  await writeFile(`${file}.part`, await sharp(Buffer.from(pixels), { raw: { width: SIZE, height: SIZE, channels: 3 } })
    .linear(1.25, 8).modulate({ saturation: 1.1 }).webp({ quality: 58, effort: 5 }).toBuffer());
  renameSync(`${file}.part`, file);
  return true;
}

let next = 0;
const missing = [];
await Promise.all(Array.from({ length: WORKERS }, async () => {
  while (next < todo.length) {
    const place = todo[next++];
    if (next % 50 === 0) console.log(`${next} of ${todo.length}, ${missing.length} without a clear picture`);
    try {
      if (!(await picture(place))) missing.push(place.id);
    } catch (error) {
      missing.push(place.id);
      console.log(`${place.id}: ${error.message}`);
    }
  }
}));
console.log(`Done. ${missing.length} without a picture.`, missing.join(' '));
