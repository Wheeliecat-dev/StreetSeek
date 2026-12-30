/**
 * Draws the logo of public/favicon.svg as PNG files: for the installed site in
 * public/icons, and for the Android app in android/app/src/main/res.
 *
 *   node scripts/build-icons.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { crc32, deflateSync } from 'node:zlib';

const NIGHT = [0x18, 0x0b, 0x34];
const WHITE = [0xff, 0xff, 0xff];
const GOLD = [0xff, 0xc1, 0x45];

function png(size, pixels) {
  const rows = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) pixels.copy(rows, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  const chunk = (type, body) => {
    const data = Buffer.concat([Buffer.from(type), body]);
    const out = Buffer.alloc(data.length + 8);
    out.writeUInt32BE(body.length);
    data.copy(out, 4);
    out.writeUInt32BE(crc32(data), data.length + 4);
    return out;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size);
  header.writeUInt32BE(size, 4);
  header.set([8, 6], 8);
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

/** How much of a pixel lies inside an edge, from the distance to that edge in pixels. */
const cover = (distance) => Math.min(1, Math.max(0, 0.5 - distance));

/**
 * The logo is 64 units wide. `zoom` draws it smaller, for icons of which a phone cuts off the edges.
 * `corner` is the radius of the background in units, or null for no background.
 */
function draw(file, size, { zoom = 1, corner = null } = {}) {
  const unit = size / 64;
  const pixels = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [px, py] = [(x + 0.5) / unit - 32, (y + 0.5) / unit - 32];
      const [lx, ly] = [px / zoom, py / zoom];
      let color = [0, 0, 0];
      let alpha = 0;
      const paint = (top, amount) => {
        const total = amount + alpha * (1 - amount);
        if (total) color = color.map((c, i) => (top[i] * amount + c * alpha * (1 - amount)) / total);
        alpha = total;
      };
      if (corner !== null) {
        const [qx, qy] = [Math.abs(px) - 32 + corner, Math.abs(py) - 32 + corner];
        const edge = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - corner;
        paint(NIGHT, corner ? cover(edge * unit) : 1);
      }
      paint(WHITE, cover((Math.abs(Math.hypot(lx, ly) - 18) - 3.5) * unit * zoom));
      paint(GOLD, cover((Math.hypot(lx - 5, ly - 3.5) - 5.5) * unit * zoom));
      pixels.set([...color.map(Math.round), Math.round(alpha * 255)], (y * size + x) * 4);
    }
  }
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, png(size, pixels));
}

draw('public/icons/icon-192.png', 192, { corner: 15 });
draw('public/icons/icon-512.png', 512, { corner: 15 });
// A phone cuts these into its own shape. Everything that matters stays in the middle 80%.
draw('public/icons/maskable-512.png', 512, { corner: 0 });
draw('public/icons/apple-180.png', 180, { corner: 0 });

const DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
for (const [name, scale] of Object.entries(DENSITIES)) {
  const res = `android/app/src/main/res`;
  draw(`${res}/mipmap-${name}/ic_launcher.png`, 48 * scale, { corner: 15 });
  // Android shows the middle 66 of 108 units of this layer. The background colour is its own layer.
  draw(`${res}/mipmap-${name}/ic_launcher_foreground.png`, 108 * scale, { zoom: 0.66 });
  draw(`${res}/drawable-${name}/splash.png`, 160 * scale, { zoom: 1 });
}
