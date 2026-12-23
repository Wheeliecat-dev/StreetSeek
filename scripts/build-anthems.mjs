/**
 * Writes public/anthems and public/data/anthems.json: the first half minute of each
 * recording in data/anthems.json. Names that start with "archive:" are files of the United
 * States Navy Band at the Internet Archive, the others are on Wikimedia Commons.
 * Recordings that are already there are kept. Delete one to make it again.
 *
 *   npm install --no-save ffmpeg-static
 *   node scripts/build-anthems.mjs
 */
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import ffmpeg from 'ffmpeg-static';

const run = promisify(execFile);
const SECONDS = 30;
/** Licences that allow copying and cutting, also on a site that asks for donations. */
const FREE = /^(Public domain|CC0|CC BY(-SA)? [\d.]+( \w+)?)$/;
const headers = { 'User-Agent': 'geography-quiz-build/1.0' };
/** Wikimedia blocks faster downloads for ten minutes. */
const PAUSE_MS = 5000;
const ARCHIVE = 'us-navy-band-national-anthems-public-domain';
const WORKERS = 4;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function get(url, options = {}) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { headers, ...options });
    if (res.ok) return res;
    if (attempt === 5) throw new Error(`${url}: HTTP ${res.status}`);
    await sleep(1000 * Number(res.headers.get('retry-after') ?? 15 * attempt));
  }
}

const plain = (html = '') => html.replace(/<[^>]+>/g, ' ').replaceAll('&amp;', '&').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ').trim();

/** Who to name. Commons repeats itself, or says a lot, when the maker is not known. */
function maker(file, artist) {
  if (/navy band/i.test(`${file} ${artist}`)) return /australian/i.test(file) ? 'Royal Australian Navy Band' : 'United States Navy Band';
  return !artist || artist.length > 90 || /unknown author|machine-readable|https?:/i.test(artist) ? 'Wikimedia Commons' : artist;
}

const chosen = JSON.parse(readFileSync('data/anthems.json', 'utf8'));
const names = [...new Set(Object.values(chosen).filter((n) => !n.startsWith('archive:')))];
const found = new Map();
for (let i = 0; i < names.length; i += 40) {
  const { query } = await (await get('https://commons.wikimedia.org/w/api.php', {
    method: 'POST',
    body: new URLSearchParams({
      action: 'query', format: 'json', formatversion: 2, prop: 'imageinfo', iiprop: 'url|extmetadata',
      titles: names.slice(i, i + 40).map((n) => `File:${n}`).join('|'),
    }),
  })).json();
  const asked = new Map((query.normalized ?? []).map((n) => [n.to, n.from]));
  for (const page of query.pages) found.set((asked.get(page.title) ?? page.title).slice(5), page.imageinfo?.[0]);
  await sleep(2000);
}

mkdirSync('public/anthems', { recursive: true });
const folder = mkdtempSync(join(tmpdir(), 'anthems-'));
const credits = {};
// Saved every time, so that a run that stops halfway is still of use.
function credit(code, recording) {
  credits[code] = recording;
  writeFileSync('public/data/anthems.json', JSON.stringify(credits, Object.keys(chosen).concat('by', 'license', 'url')));
}
const output = (code) => `public/anthems/${code}.mp3`;
async function cut(code, url) {
  const source = join(folder, code);
  writeFileSync(source, Buffer.from(await (await get(url)).arrayBuffer()));
  await run(ffmpeg, [
    '-y', '-loglevel', 'error', '-i', source, '-vn', '-map_metadata', '-1',
    // Starts at the first note, and makes old and new recordings equally loud.
    '-af', `silenceremove=start_periods=1:start_threshold=-45dB,atrim=end=${SECONDS},loudnorm=I=-16:TP=-1.5,afade=t=out:st=${SECONDS - 2}:d=2`,
    '-ac', '1', '-ar', '32000', '-b:a', '48k', output(code),
  ]);
}

const queue = Object.entries(chosen).filter(([, file]) => file.startsWith('archive:'));
await Promise.all(Array.from({ length: WORKERS }, async () => {
  for (let next = queue.shift(); next; next = queue.shift()) {
    const [code, file] = next;
    const path = file.slice('archive:'.length).split('/').map(encodeURIComponent).join('/');
    if (!existsSync(output(code))) await cut(code, `https://archive.org/download/${ARCHIVE}/${path}`);
    credit(code, { by: 'United States Navy Band', license: 'Public domain', url: `https://archive.org/details/${ARCHIVE}` });
  }
}));

// What is already here goes first, so that it does not wait for a blocked download.
const others = Object.entries(chosen).filter(([, name]) => !name.startsWith('archive:'))
  .sort(([a], [b]) => existsSync(output(b)) - existsSync(output(a)));
for (const [code, file] of others) {
  const info = found.get(file);
  const license = info?.extmetadata.LicenseShortName?.value ?? 'none';
  if (!FREE.test(license)) {
    console.log(`${code}: skipped, ${info ? `licence is ${license}` : 'file not found'}`);
    continue;
  }
  if (!existsSync(output(code))) {
    await cut(code, info.url);
    await sleep(PAUSE_MS);
  }
  credit(code, { by: maker(file, plain(info.extmetadata.Artist?.value)), license, url: info.descriptionurl });
}
rmSync(folder, { recursive: true });
console.log(`${Object.keys(credits).length} anthems`);
