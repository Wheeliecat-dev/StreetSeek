/**
 * Builds public/data/locations.json and public/data/countries.json.
 *
 *   npm install --no-save @duckdb/node-api sharp
 *   node scripts/build-locations.mjs
 *   (add --borders-only to rebuild just countries.json)
 *
 * Source: the weekly Panoramax GeoParquet dump, queried remotely. Panoramax asks
 * that bulk selection uses this dump instead of crawling its search API.
 * Country borders and place names: Natural Earth (public domain).
 */
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { DuckDBInstance } from '@duckdb/node-api';
import sharp from 'sharp';

const DUMP = 'https://api.panoramax.xyz/data/geoparquet/panoramax.parquet';
const NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson';
const PER_COUNTRY = 50;
const CANDIDATES_PER_COUNTRY = 90;
const CONCURRENCY = 3;

// France and its neighbours hold most of the dump. Reading all of it is wasteful,
// so this rectangle is skipped except for the sample boxes below ([west, south]).
const DENSE = { w: -6, s: 41, e: 10, n: 51.5 };
const BOX = 0.35;
const SAMPLE_BOXES = [
  [2.2, 48.7], [4.7, 45.6], [5.2, 43.2], [-4.6, 48.2], [1.3, 43.5], [7.6, 48.4], [1.2, 45.7],
  [2.9, 50.5], [-0.7, 44.7], [-1.7, 47.1], [6.0, 44.4], [3.0, 45.7], [4.2, 50.7], [3.6, 51.0],
  [5.5, 50.5], [6.0, 49.5], [8.4, 47.2], [7.3, 46.8], [6.1, 46.1], [8.8, 45.9], [7.5, 45.0],
  [9.1, 45.3], [2.0, 41.3], [-3.8, 43.2], [-1.8, 42.7], [6.8, 50.8], [8.5, 50.0], [9.0, 48.6],
  [-4.3, 50.3], [-1.6, 50.7], [1.4, 42.4],
];

const db = await (await DuckDBInstance.create()).connect();
const rows = async (sql) => (await db.runAndReadAll(sql)).getRowObjectsJson();
const step = (msg) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${msg}`);

const tmp = mkdtempSync(join(tmpdir(), 'streetseek-'));
async function download(name) {
  const res = await fetch(`${NE}/${name}`);
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
  const file = join(tmp, name).replaceAll('\\', '/');
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  return file;
}

await db.run('INSTALL httpfs; LOAD httpfs; INSTALL spatial; LOAD spatial;');
await db.run('SET preserve_insertion_order=false; SELECT setseed(0.42);');

step('Loading borders and places');
await db.run(`CREATE TABLE country AS
  SELECT ISO_A2_EH AS cc, replace(NAME_LONG, 'Russian Federation', 'Russia') AS name, SUBREGION AS region,
    CASE WHEN CONTINENT LIKE 'Seven seas%' THEN REGION_UN ELSE CONTINENT END AS continent, geom
  FROM ST_Read('${await download('ne_50m_admin_0_countries.geojson')}')
  WHERE ISO_A2_EH <> '-99'`);
await db.run(`CREATE TABLE place AS
  SELECT name, pop_max AS pop, longitude AS lng, latitude AS lat
  FROM ST_Read('${await download('ne_10m_populated_places_simple.geojson')}')`);

step('Writing borders');
// Simplifying wipes out the tiniest countries, so those keep their full outline.
const shapes = await rows(`SELECT cc, any_value(name) AS name, any_value(continent) AS continent, any_value(region) AS region,
  ST_AsGeoJSON(CASE WHEN ST_IsEmpty(any_value(small)) THEN any_value(geom) ELSE any_value(small) END) AS geometry
  FROM (SELECT cc, -- Territories can share a code, so the largest one names it.
          arg_max(name, ST_Area(geom)) AS name, arg_max(continent, ST_Area(geom)) AS continent,
          arg_max(region, ST_Area(geom)) AS region, ST_Union_Agg(geom) AS geom,
          ST_ReducePrecision(ST_SimplifyPreserveTopology(ST_Union_Agg(geom), 0.04), 0.01) AS small
        FROM country GROUP BY cc)
  GROUP BY cc ORDER BY name`);
writeFileSync('public/data/countries.json', JSON.stringify({
  type: 'FeatureCollection',
  features: shapes.map((s) => ({
    type: 'Feature',
    properties: { code: s.cc, name: s.name, continent: s.continent, region: s.region },
    geometry: typeof s.geometry === 'string' ? JSON.parse(s.geometry) : s.geometry,
  })),
}));
if (process.argv.includes('--borders-only')) process.exit(0);

step('Sampling the Panoramax dump');
const cols = `id, collection, bbox.xmin AS lng, bbox.ymin AS lat, "view:azimuth" AS azimuth`;
const quality = `"pers:interior_orientation".field_of_view = 360 AND "panoramax:horizontal_pixel_density" >= 11`;
const areas = [
  `bbox.xmin < ${DENSE.w}`,
  `bbox.xmin > ${DENSE.e}`,
  `bbox.ymin > ${DENSE.n} AND bbox.xmin BETWEEN ${DENSE.w} AND ${DENSE.e}`,
  `bbox.ymin < ${DENSE.s} AND bbox.xmin BETWEEN ${DENSE.w} AND ${DENSE.e}`,
  ...SAMPLE_BOXES.map(([w, s]) =>
    `bbox.xmin BETWEEN ${w} AND ${w + BOX} AND bbox.ymin BETWEEN ${s} AND ${s + BOX}`),
];
await db.run('CREATE TABLE pic (id VARCHAR, collection VARCHAR, lng DOUBLE, lat DOUBLE, azimuth INTEGER)');
for (const [i, area] of areas.entries()) {
  await db.run(`INSERT INTO pic SELECT ${cols} FROM '${DUMP}' WHERE ${area} AND ${quality}`);
  if (i < 4) step(`  area ${i + 1} read`);
}
step(`  ${(await rows('SELECT count(*) AS n FROM pic'))[0].n} panoramas`);

// Long, street-like sequences only: this drops most indoor captures and one-off
// photos, and guarantees that there is somewhere to move to.
await db.run(`CREATE TABLE seq AS
  SELECT collection FROM pic GROUP BY 1
  HAVING count(*) >= 6 AND greatest(max(lng) - min(lng), max(lat) - min(lat)) > 0.001`);

// One picture per ~200 m cell. Candidates are then taken evenly from ~2 km blocks,
// so one contributor cannot dominate and thinly covered countries still get enough.
await db.run(`CREATE TABLE cell AS
  SELECT any_value(id ORDER BY hash(id)) AS id, any_value(lng ORDER BY hash(id)) AS lng,
         any_value(lat ORDER BY hash(id)) AS lat, any_value(azimuth ORDER BY hash(id)) AS azimuth
  FROM pic SEMI JOIN seq USING (collection)
  GROUP BY floor(lng / 0.002), floor(lat / 0.002)`);

// Keep points with exactly one country within ~3 km, so border cases never
// produce a wrong answer.
step('Assigning countries');
await db.run(`CREATE TABLE candidate AS
  WITH hit AS (
    SELECT cell.id, min(cc) AS cc FROM cell JOIN country
      ON ST_Intersects(country.geom, ST_MakeEnvelope(lng - 0.03, lat - 0.03, lng + 0.03, lat + 0.03))
    GROUP BY cell.id HAVING count(DISTINCT cc) = 1),
  ranked AS (
    SELECT cell.*, hit.cc, row_number() OVER (
      PARTITION BY hit.cc, floor(lng / 0.02), floor(lat / 0.02) ORDER BY hash(id)) AS block_rank
    FROM cell JOIN hit USING (id))
  SELECT * FROM ranked
  QUALIFY row_number() OVER (PARTITION BY cc ORDER BY block_rank, hash(id)) <= ${CANDIDATES_PER_COUNTRY}`);
const candidates = await rows(`
  SELECT c.*, p.name AS place, p.pop, p.km FROM candidate c, LATERAL (
    SELECT name, pop, 111.2 * sqrt(pow(lat - c.lat, 2) + pow((lng - c.lng) * cos(radians(c.lat)), 2)) AS km
    FROM place ORDER BY km LIMIT 1) p ORDER BY hash(c.id)`);
step(`  ${candidates.length} candidates`);

let pausedUntil = 0;
/** Fetches politely: every worker waits when the server asks any of them to slow down. */
async function politeFetch(url) {
  for (let attempt = 0; attempt < 6; attempt++) {
    while (Date.now() < pausedUntil) await sleep(pausedUntil - Date.now());
    const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (res.status !== 429) return res;
    const seconds = Number(res.headers.get('retry-after')) || 5 * (attempt + 1);
    pausedUntil = Math.max(pausedUntil, Date.now() + seconds * 1000);
  }
  throw new Error('Still rate limited after 6 attempts');
}

/** Rejects missing, night-time, blank and (mostly) indoor or tunnel pictures. */
async function looksPlayable(id) {
  const res = await politeFetch(`https://api.panoramax.xyz/api/pictures/${id}/thumb.jpg`);
  if (!res.ok) return false;
  const { data, info } = await sharp(Buffer.from(await res.arrayBuffer()))
    .greyscale().resize(64, 32, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
  const band = (from, to) => {
    const px = data.subarray(from * info.width, to * info.width);
    const mean = px.reduce((a, b) => a + b, 0) / px.length;
    return { mean, sd: Math.sqrt(px.reduce((a, b) => a + (b - mean) ** 2, 0) / px.length) };
  };
  const sky = band(3, 11);
  const street = band(12, 22);
  return sky.mean > 95 && street.mean > 45 && street.mean < 215 && street.sd > 18;
}

step('Checking images');
const kept = [];
const perCountry = {};
let next = 0;
let failed = 0;
await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
  while (next < candidates.length) {
    if (next % 250 === 0) step(`  ${next} of ${candidates.length}, kept ${kept.length}`);
    const c = candidates[next++];
    if ((perCountry[c.cc] ?? 0) >= PER_COUNTRY) continue;
    const ok = await looksPlayable(c.id).catch(() => { failed++; return false; });
    if (!ok || (perCountry[c.cc] ?? 0) >= PER_COUNTRY) continue;
    perCountry[c.cc] = (perCountry[c.cc] ?? 0) + 1;
    const pop = Number(c.pop);
    const km = Number(c.km);
    const difficulty = pop >= 1e6 && km < 15 ? 'easy' : pop >= 1e5 && km < 30 ? 'medium' : 'hard';
    kept.push({
      id: c.id, latitude: +Number(c.lat).toFixed(6), longitude: +Number(c.lng).toFixed(6),
      country: c.cc, place: km < 60 ? c.place : null, heading: c.azimuth ?? 0, difficulty,
    });
  }
}));
step(`  kept ${kept.length} in ${Object.keys(perCountry).length} countries (${failed} request errors)`);

kept.sort((a, b) => a.country.localeCompare(b.country) || a.id.localeCompare(b.id));
writeFileSync('public/data/locations.json',
  `{"provider":"panoramax","generated":"${new Date().toISOString().slice(0, 10)}","locations":[\n${
    kept.map((l) => JSON.stringify(l)).join(',\n')}\n]}\n`);

step('Done');
