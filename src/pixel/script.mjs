// Text in scripts that the pixel letters do not have: Japanese, Chinese, Korean, Thai, Khmer, Hindi, Bengali, Arabic, Urdu, Vietnamese.
// Every phrase is a small ready-made picture in letters.mjs of its city, made by make-letters.mjs. Also a few missing Latin letters.
import { BOLD, THIN, textWidth } from './gfx.mjs';

{ const F = { Ñ: '0D160011191513', Ø: '0F13131519191E', Æ: '0F14141E141417', À: '08040E111F1111', Ò: '08040E1111110E', Ï: '0A000E0404040E', '·': '00000004000000', '#': '0A0A1F0A1F0A0A', '"': '0A0A0000000000', '₱': '1E1F111F1E1010', '₹': '1F021F021C0804' };
  for (const [ch, code] of Object.entries(F)) if (!THIN.g[ch]) { const rows = code.match(/../g).map((h) => parseInt(h, 16)); THIN.g[ch] = rows.map((r) => r.toString(2).padStart(5, '0')); BOLD.g[ch] = [0, 0, 1, 2, 3, 3, 4, 5, 6, 6].map((i) => ((rows[i] << 1) | rows[i]).toString(2).padStart(6, '0')); } }

export const isPlain = (t) => [...t].every((ch) => BOLD.g[ch]);
const ONE = '■';
/** Gives text(s, str, x, y, colour, k, align, size) and measure(str, size) for a city. G holds its phrases. */
export function script(G = {}, lang = 'ja') {
  const fonts = new Map();
  const font = (t, size) => { const key = `${size}|${t}`; if (!fonts.has(key)) { const g = G[key]; if (!g) (globalThis.missingLetters ??= new Map()).set(`${lang}|${key}`, { lang, key, t, size });
    const [w, h, data] = g ?? [size * t.length, size, '']; const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0)), rows = Array.from({ length: h }, (_, y) => { let r = ''; for (let x = 0; x < w; x++) { const i = y * w + x; r += (bytes[i >> 3] >> (7 - (i & 7))) & 1 ? '1' : '0'; } return r; }); fonts.set(key, { w, h, step: w + 1, g: { [ONE]: rows } }); } return fonts.get(key); };
  /** [font, string, times bigger] for a line of a wanted height. */
  const pick = (t, size) => { if (!isPlain(t)) return [font(t, size), ONE, 1]; return size >= 30 ? [BOLD, t, 3] : size >= 19 ? [BOLD, t, 2] : size >= 12 ? [BOLD, t, 1] : [THIN, t, 1]; };
  const measure = (t, size) => { const [f, str, k] = pick(t, size); return { w: textWidth(f, str, k), h: f.h * k }; };
  const text = (s, t, x, y, c, u, align, size) => { const [f, str, k] = pick(t, size); s.text(f, str, x, y, c, u * k, align); };
  return { measure, text, lang };
}
