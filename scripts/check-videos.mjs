// Lists videos in public/data/videos.json that were removed or may no longer be embedded.
import { readFile } from 'node:fs/promises';

const videos = JSON.parse(await readFile('public/data/videos.json', 'utf8'));
const queue = [...videos];
let gone = 0;
await Promise.all(Array.from({ length: 5 }, async () => {
  for (let v = queue.pop(); v; v = queue.pop()) {
    const page = encodeURIComponent(`https://www.youtube.com/watch?v=${v.id}`);
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${page}`);
    if (res.ok) continue;
    gone += 1;
    console.log(`${v.id}  ${v.place}, ${v.country}  HTTP ${res.status}`);
  }
}));
console.log(`${videos.length - gone} of ${videos.length} videos work`);
process.exitCode = gone ? 1 : 0;
