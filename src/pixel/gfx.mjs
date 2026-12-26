// Pixel drawing on a small RGBA buffer. No anti-aliasing: every edge lands on the pixel grid.
const cache = new Map();
export const rgb = (c) => {
  if (Array.isArray(c)) return c;
  let v = cache.get(c);
  if (!v) cache.set(c, (v = [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]));
  return v;
};
export const mix = (a, b, t) => { a = rgb(a); b = rgb(b); return [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)); };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
/** 0 to 1 while t runs from a to b. */
export const run = (t, a, b) => clamp((t - a) / (b - a));
export const smooth = (x) => x * x * (3 - 2 * x);
export const easeIn = (x) => x * x * x;
export const easeOut = (x) => 1 - (1 - x) ** 3;
export const back = (x) => { const c = 1.9; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
/** A fixed pseudo-random number for an index, so that every frame can be drawn on its own. */
export const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];

const F = {
  A: '0E11111F111111', B: '1E11111E11111E', C: '0E11101010110E', D: '1E11111111111E', E: '1F10101E10101F', F: '1F10101E101010', G: '0E11101711110F',
  H: '1111111F111111', I: '0E04040404040E', J: '0702020202120C', K: '11121418141211', L: '1010101010101F', M: '111B1515111111', N: '11111915131111',
  O: '0E11111111110E', P: '1E11111E101010', Q: '0E11111115120D', R: '1E11111E141211', S: '0F10100E01011E', T: '1F040404040404', U: '1111111111110E',
  V: '11111111110A04', W: '1111111515150A', X: '11110A040A1111', Y: '11110A04040404', Z: '1F01020408101F',
  0: '0E11131519110E', 1: '040C040404040E', 2: '0E11010204081F', 3: '1F02040201110E', 4: '02060A121F0202', 5: '1F101E0101110E', 6: '0608101E11110E',
  7: '1F010204080808', 8: '0E11110E11110E', 9: '0E11110F01020C',
  '.': '0000000000000C', ',': '00000000000408', '!': '04040404040004', '?': '0E110102040004', ':': '000C0C000C0C00', '/': '01010204081010', '+': '0004041F040400',
  '-': '0000001F000000', ' ': '00000000000000', 'Ã': '0D160E11111F11', 'É': '02041F101E101F', '€': '06091C081C0906', "'": '04040800000000',
  Б: '1F10101E11111E', Г: '1F101010101010', Д: '0E0A0A0A0A1F11', Ж: '1515150E151515', З: '0E11010601110E', И: '11111315191111', Й: '0A041113151911',
  Л: '0F090909091111', П: '1F111111111111', Ц: '12121212121F01', Ч: '1111110F010101', Ш: '1515151515151F', Ь: '1010101E11111E', Є: '0E11101C10110E',
  Ю: '1215151D151512', Я: '0F11110F050911', Ї: '0A000E0404040E', У: '1111110F01110E', '₴': '0E111F041F110E',
  Ł: '08080A0C18080F', Ó: '02040E1111110E', Ż: '04001F0204081F', Ę: '1F101E101F0203', Ą: '0E111F11110203',
  Ћ: '1E08080E090909', Ђ: '1E08080E090902', Ј: '0702020202120C', Љ: '0C14141E151516', Њ: '1414141E151516', Џ: '11111111111F04', $: '040F140E051E04', '&': '0C12140815120D', Щ: '15151515151F01', Ґ: '011F1010101010',
  Ы: '11111119151519', Э: '0E11010F01110E', Ф: '040E1515150E04', '₽': '0E09090E081C08', '£': '0609081C08081F',
  Ä: '0A000E111F1111', Ö: '0A000E1111110E', Ü: '0A00111111110E', È: '08041F101E101F', Ì: '08041F0404041F',
  Ø: '0D121515150916', Æ: '0F14141F141417',
};
export const THIN = { w: 5, h: 7, step: 6, g: {} };
/** The same letters with double strokes, ten rows high. */
export const BOLD = { w: 6, h: 10, step: 7, g: {} };
const WIDE = {
  M: ['1100011', '1110111', '1111111', '1111111', '1101011', '1101011', '1100011', '1100011', '1100011', '1100011'],
  W: ['1100011', '1100011', '1100011', '1100011', '1101011', '1101011', '1111111', '1111111', '1110111', '1100011'],
  N: ['110011', '111011', '111011', '111111', '111111', '110111', '110111', '110011', '110011', '110011'],
  K: ['110011', '110011', '110110', '111100', '111000', '111000', '111100', '110110', '110011', '110011'],
  V: ['110011', '110011', '110011', '110011', '110011', '110011', '110011', '011110', '011110', '001100'],
  X: ['110011', '110011', '011110', '011110', '001100', '001100', '011110', '011110', '110011', '110011'],
  Y: ['110011', '110011', '110011', '011110', '011110', '001100', '001100', '001100', '001100', '001100'],
  0: ['011110', '111111', '110011', '110011', '110011', '110011', '110011', '110011', '111111', '011110'],
  O: ['011110', '111111', '110011', '110011', '110011', '110011', '110011', '110011', '111111', '011110'],
  '.': ['000000', '000000', '000000', '000000', '000000', '000000', '000000', '000000', '011000', '011000'],
  ',': ['000000', '000000', '000000', '000000', '000000', '000000', '000000', '011000', '011000', '110000'],
  '!': ['011000', '011000', '011000', '011000', '011000', '011000', '011000', '000000', '011000', '011000'],
  1: ['001100', '011100', '111100', '001100', '001100', '001100', '001100', '001100', '111111', '111111'],
  4: ['000110', '001110', '011110', '110110', '110110', '111111', '111111', '000110', '000110', '000110'],
  É: ['000110', '001100', '111111', '110000', '110000', '111100', '110000', '110000', '110000', '111111'],
  È: ['011000', '001100', '111111', '110000', '110000', '111100', '110000', '110000', '110000', '111111'],
  I: ['111111', '111111', '001100', '001100', '001100', '001100', '001100', '001100', '111111', '111111'],
  '+': ['000000', '000000', '001100', '001100', '111111', '111111', '001100', '001100', '000000', '000000'],
};
Object.assign(WIDE, {
  '₴': ['011110', '110011', '000011', '111111', '000110', '011000', '111111', '110000', '110011', '011110'],
  И: ['110011', '110011', '110111', '110111', '111111', '111111', '111011', '111011', '110011', '110011'],
  Й: ['110011', '001100', '110011', '110111', '110111', '111111', '111011', '111011', '110011', '110011'],
  Ї: ['110011', '000000', '111111', '111111', '001100', '001100', '001100', '001100', '111111', '111111'],
  Ы: ['11000011', '11000011', '11000011', '11000011', '11110011', '11111011', '11011011', '11011011', '11111011', '11110011'],
  Л: ['001111', '011111', '011011', '110011', '110011', '110011', '110011', '110011', '110011', '110011'],
  Д: ['0011110', '0111110', '0110110', '0110110', '0110110', '0110110', '0110110', '1111111', '1111111', '1100011'],
  Ж: ['1101011', '1101011', '1101011', '0111110', '0011100', '0011100', '0111110', '1101011', '1101011', '1101011'],
  Ш: ['1101011', '1101011', '1101011', '1101011', '1101011', '1101011', '1101011', '1101011', '1111111', '1111111'],
  Ю: ['1100110', '1101111', '1101011', '1101011', '1111011', '1111011', '1101011', '1101011', '1101111', '1100110'],
});
// More letters: Greek, more Cyrillic, Georgian, and Latin letters with a mark, which are made from the plain letter.
Object.assign(F, {
  Γ: F.Г, Δ: '04040A0A11111F', Θ: '0E11111F11110E', Λ: '04040A0A111111', '₺': '080E180E19090E', '₾': '0A0E151510081F', Ξ: '1F00000E00001F', Π: F.П, Σ: '1F10080408101F', Φ: F.Ф, Ψ: '1515150E040404', Ω: '0E1111110A0A1B',
  Ђ: F.Ђ, Ъ: '180808 0E09090E'.replace(' ', ''), Ў: '110A0411110F0E', Ѓ: '02041F10101010', Ќ: '02041214181412', Ѕ: '0F10100E01011E', Ё: '0A001F101E101F', Đ: '0E09091D09090E', Ð: '0E09091D09090E', Қ: '12141814121301', ẞ: '0E11121611111 6'.replace(' ', ''),
  '%': '19190204081313', '(': '02040808080402', ')': '08040202020408',
  პ: '0E0808 0E01110E'.replace(' ', ''), უ: '000E110101110E', რ: '0E151515010204', ი: '000E1111111111', ხ: '10101E11111 10E'.replace(' ', ''), ნ: '0204080E01110E', კ: '110909070111 0E'.replace(' ', ''), ა: '0E010101010 10E'.replace(' ', ''), ლ: '000A1515151511',
  თ: '000E1515150D01', ბ: '0204 0E11111 10E'.replaceAll(' ', ''), ს: '1010101E11110E', ფ: '04040E15150E04', ქ: '0E11010F11150E', ო: '000A1515151111', ტ: '0E15150E01110E', ე: '0E1101 0701110E'.replace(' ', ''), ზ: '0E11010611110E', ჩ: '0818080E11110E', ღ: '0A151515110A04', ვ: '0E110107 01110E'.replace(' ', ''), გ: '0E11010F01010E', მ: '10 101E11110106'.replace(' ', ''), ჭ: '1C04040E11110E', ყ: '1111110F01110E', დ: '0E11110E15110E',
});
{
  const TOP = { "'": '0204', '`': '0804', '^': '040A', v: '0A04', ':': '0A00', '.': '0400', o: '0604', '-': '0E00', u: '110E', '=': '0912', '~': '0D16' }, SHORT = { I: '0E0404040E', '': '' };
  const make = (ch, base, mark) => { const r = F[base].match(/../g); F[ch] = mark === ',' ? [...r.slice(0, 3), ...r.slice(4), '04'].join('').replace(/(..)(..)$/, '$1$2') : TOP[mark] + (SHORT[base] ?? [0, 1, 3, 5, 6].map((i) => r[i]).join('')); };
  for (const [marks, mark] of [['ŚS ŹZ ĆC ÁA ÍI ÝY ÚU ŃN ΆΑ ΈΕ ΉΗ ΊΙ ΌΟ ΎΥ ΏΩ', "'"], ['ČC ŘR ŠS ŽZ ĚE ĎD ŤT ŇN', 'v'], ['ÂA ÎI ÔO ÊE', '^'], ['ËE ЀЕ', ':'], ['İI ĖE', '.'], ['ŮU ÅA', 'o'], ['ĀA ĒE ĪI ŪU', '-'], ['ĂA ĞG', 'u'], ['ŐO ŰU', '='], ['ÕO ÑN', '~'], ['ÙU ÒO ÀA', '`'], ['ÇC ŞS ȘS ȚT ĢG ĶK ĻL ŅN ĮI ŲU', ',']]) for (const [ch, base] of marks.split(' ')) if (F[base] ?? F[{ Α: 'A', Ε: 'E', Η: 'H', Ι: 'I', Ο: 'O', Υ: 'Y' }[base]]) make(ch, F[base] ? base : { Α: 'A', Ε: 'E', Η: 'H', Ι: 'I', Ο: 'O', Υ: 'Y' }[base], mark);
}
// The same shapes in Greek and Cyrillic as in Latin.
for (const [a, b] of ['ΑA', 'ΒB', 'ΕE', 'ΖZ', 'ΗH', 'ΙI', 'ΚK', 'ΜM', 'ΝN', 'ΟO', 'ΡP', 'ΤT', 'ΥY', 'ΧX', 'ЅS']) { F[a] = F[b]; if (WIDE[b]) WIDE[a] = WIDE[b]; }
WIDE.Π = WIDE.П; WIDE.Γ = WIDE.Г;
// Letters that look the same in both alphabets.
for (const [a, b] of ['АA', 'ВB', 'ЕE', 'ІI', 'КK', 'МM', 'НH', 'ОO', 'РP', 'СC', 'ТT', 'ХX']) { F[a] = F[b]; if (WIDE[b]) WIDE[a] = WIDE[b]; }
for (const [ch, code] of Object.entries(F)) {
  const rows = code.match(/../g).map((h) => parseInt(h, 16));
  THIN.g[ch] = rows.map((r) => r.toString(2).padStart(5, '0'));
  BOLD.g[ch] = WIDE[ch] ?? [0, 0, 1, 2, 3, 3, 4, 5, 6, 6].map((i) => ((rows[i] << 1) | rows[i]).toString(2).padStart(6, '0'));
}
const advance = (font, ch) => (font === BOLD && ch === 'Ы' ? 9 : font === BOLD && 'MWМΜДЖШЮ'.includes(ch) ? 8 : font === BOLD && (ch === '.' || ch === ',' || ch === '!') ? 5 : ch === ' ' ? font.step - 1 : font.step);
export const textWidth = (font, str, k = 1) => ([...str].reduce((n, ch) => n + advance(font, ch), 0) - 1) * k;

export class Surf {
  constructor(w, h) {
    this.w = w; this.h = h; this.d = new Uint8Array(w * h * 4);
    this.ox = 0; this.oy = 0; this.s = 1; this.clip = [0, 0, w, h]; this.mask = null;
  }
  /** Draws with another origin and scale, inside the current ones. */
  at(x, y, s, fn) {
    const { ox, oy, s: old } = this;
    this.ox = ox + x * old; this.oy = oy + y * old; this.s = old * s;
    fn(); this.ox = ox; this.oy = oy; this.s = old;
  }
  /** Limits drawing to a rectangle. */
  inside(x, y, w, h, fn) {
    const old = this.clip;
    const [X0, Y0, X1, Y1] = [this.X(x), this.Y(y), this.X(x + w), this.Y(y + h)];
    this.clip = [Math.max(old[0], X0), Math.max(old[1], Y0), Math.min(old[2], X1), Math.min(old[3], Y1)];
    if (this.clip[2] > this.clip[0] && this.clip[3] > this.clip[1]) fn();
    this.clip = old;
  }
  X(x) { return Math.round(this.ox + x * this.s); }
  Y(y) { return Math.round(this.oy + y * this.s); }
  px(X, Y, c, a = 1) { this.span(Y, X, X + 1, c, a); }
  span(Y, X0, X1, c, a = 1) {
    const [cx0, cy0, cx1, cy1] = this.clip;
    if (Y < cy0 || Y >= cy1) return;
    if (X0 < cx0) X0 = cx0;
    if (X1 > cx1) X1 = cx1;
    c = rgb(c);
    const { d, mask, w } = this;
    let i = (Y * w + X0) * 4;
    for (let X = X0; X < X1; X++, i += 4) {
      if (mask && !mask[i >> 2]) continue;
      if (a >= 1) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; continue; }
      const under = d[i + 3] / 255, out = a + under * (1 - a);
      for (let k = 0; k < 3; k++) d[i + k] = (c[k] * a + d[i + k] * under * (1 - a)) / out;
      d[i + 3] = out * 255;
    }
  }
  fill(c) { const [x0, y0, x1, y1] = this.clip; for (let Y = y0; Y < y1; Y++) this.span(Y, x0, x1, c); }
  rect(x, y, w, h, c, a) {
    const X0 = this.X(x), X1 = Math.max(this.X(x + w), this.s >= 0.6 ? X0 + 1 : X0), Y0 = this.Y(y), Y1 = Math.max(this.Y(y + h), this.s >= 0.6 ? Y0 + 1 : Y0);
    for (let Y = Math.max(Y0, this.clip[1]); Y < Math.min(Y1, this.clip[3]); Y++) this.span(Y, X0, X1, c, a);
  }
  rrect(x, y, w, h, r, c, a) {
    const X0 = this.X(x), X1 = this.X(x + w), Y0 = this.Y(y), Y1 = this.Y(y + h), R = Math.min(r * this.s, (Y1 - Y0) / 2, (X1 - X0) / 2);
    for (let Y = Y0; Y < Y1; Y++) {
      const e = Math.max(0, R - Math.min(Y - Y0 + 0.5, Y1 - Y - 0.5));
      const cut = Math.round(R - Math.sqrt(Math.max(0, R * R - e * e)));
      this.span(Y, X0 + cut, X1 - cut, c, a);
    }
  }
  ell(x, y, rx, ry, c, a) {
    const cx = this.ox + x * this.s, cy = this.oy + y * this.s, Rx = rx * this.s, Ry = ry * this.s;
    for (let Y = Math.max(this.clip[1], Math.floor(cy - Ry)); Y <= Math.min(this.clip[3], cy + Ry); Y++) {
      const dy = (Y + 0.5 - cy) / Ry;
      if (Math.abs(dy) >= 1) continue;
      const half = Rx * Math.sqrt(1 - dy * dy);
      this.span(Y, Math.ceil(cx - half - 0.5), Math.ceil(cx + half - 0.5), c, a);
    }
  }
  ring(x, y, r, th, c, a) {
    const cx = this.ox + x * this.s, cy = this.oy + y * this.s, R = r * this.s, I = Math.max(0, (r - th) * this.s);
    for (let Y = Math.floor(cy - R); Y <= cy + R; Y++) {
      const dy = Y + 0.5 - cy;
      if (Math.abs(dy) >= R) continue;
      const o = Math.sqrt(R * R - dy * dy), n = Math.abs(dy) < I ? Math.sqrt(I * I - dy * dy) : 0;
      const L = Math.ceil(cx - o - 0.5), E = Math.ceil(cx + o - 0.5);
      if (!n) this.span(Y, L, E, c, a);
      else { this.span(Y, L, Math.ceil(cx - n - 0.5), c, a); this.span(Y, Math.ceil(cx + n - 0.5), E, c, a); }
    }
  }
  /** One or more rings of points; overlaps cut holes. */
  poly(rings, c, a) {
    if (typeof rings[0][0] === 'number') rings = [rings];
    const { ox, oy, s } = this;
    let lo = Infinity, hi = -Infinity;
    for (const r of rings) for (const p of r) { const y = oy + p[1] * s; if (y < lo) lo = y; if (y > hi) hi = y; }
    const Y0 = Math.max(this.clip[1], Math.floor(lo)), Y1 = Math.min(this.clip[3] - 1, Math.ceil(hi));
    if (Y1 < Y0) return;
    const rows = Array.from({ length: Y1 - Y0 + 1 }, () => []);
    for (const r of rings) {
      for (let i = 0; i < r.length; i++) {
        const p = r[i], q = r[(i + 1) % r.length];
        let ax = ox + p[0] * s, ay = oy + p[1] * s, bx = ox + q[0] * s, by = oy + q[1] * s;
        if (ay === by) continue;
        if (ay > by) [ax, ay, bx, by] = [bx, by, ax, ay];
        for (let Y = Math.max(Y0, Math.ceil(ay - 0.5)); Y <= Y1 && Y + 0.5 < by; Y++) rows[Y - Y0].push(ax + ((Y + 0.5 - ay) / (by - ay)) * (bx - ax));
      }
    }
    rows.forEach((xs, i) => {
      xs.sort((m, n) => m - n);
      for (let k = 0; k + 1 < xs.length; k += 2) this.span(Y0 + i, Math.ceil(xs[k] - 0.5), Math.ceil(xs[k + 1] - 0.5), c, a);
    });
  }
  /** A smooth closed shape through the points. */
  blob(pts, c, a) { this.poly(curve(pts, true), c, a); }
  line(x0, y0, x1, y1, w, c, a) {
    const s = this.s;
    if (w * s <= 1.5) {
      let X = Math.floor(this.ox + x0 * s), Y = Math.floor(this.oy + y0 * s);
      const X1 = Math.floor(this.ox + x1 * s), Y1 = Math.floor(this.oy + y1 * s);
      const dx = Math.abs(X1 - X), dy = -Math.abs(Y1 - Y), sx = X < X1 ? 1 : -1, sy = Y < Y1 ? 1 : -1;
      let e = dx + dy;
      for (let n = 0; n < 4000; n++) {
        this.px(X, Y, c, a);
        if (X === X1 && Y === Y1) return;
        const e2 = 2 * e;
        if (e2 >= dy) { e += dy; X += sx; }
        if (e2 <= dx) { e += dx; Y += sy; }
      }
      return;
    }
    const len = Math.hypot(x1 - x0, y1 - y0) || 1, nx = (-(y1 - y0) / len) * w / 2, ny = ((x1 - x0) / len) * w / 2;
    this.poly([[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]], c, a);
    this.ell(x0, y0, w / 2, w / 2, c, a); this.ell(x1, y1, w / 2, w / 2, c, a);
  }
  path(pts, w, c, a) { for (let i = 0; i + 1 < pts.length; i++) this.line(...pts[i], ...pts[i + 1], w, c, a); }
  /** An open smooth line through the points. */
  bend(pts, w, c, a) { this.path(curve(pts, false), w, c, a); }
  text(font, str, x, y, c, k = 1, align = 0) {
    x -= textWidth(font, str, k) * align;
    for (const ch of str) {
      const g = font.g[ch];
      if (!g) throw new Error(`No letter for ${ch}`);
      g.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '1') this.rect(x + i * k, y + j * k, k, k, c); });
      x += advance(font, ch) * k;
    }
  }
  /** Bands from the top colour to the bottom one, with a dithered edge between them. */
  vgrad(x, y, w, h, cs) {
    const X0 = Math.max(this.clip[0], this.X(x)), X1 = Math.min(this.clip[2], this.X(x + w)), Y0 = this.Y(y), Y1 = this.Y(y + h);
    for (let Y = Math.max(Y0, this.clip[1]); Y < Math.min(Y1, this.clip[3]); Y++) {
      const f = ((Y - Y0) / (Y1 - Y0)) * (cs.length - 1), i = Math.min(cs.length - 2, Math.floor(f)), p = clamp((f - i - 0.3) / 0.4);
      if (p <= 0 || p >= 1) this.span(Y, X0, X1, cs[p <= 0 ? i : i + 1]);
      else for (let X = X0; X < X1; X++) this.px(X, Y, cs[bayer(X, Y) < p ? i + 1 : i]);
    }
  }
  /** The whole picture from the top colour to the bottom one, in small soft steps. */
  air(cs) { for (let Y = 0; Y < this.h; Y++) { const f = (Y / this.h) * (cs.length - 1.01), k = Math.floor(f), c = mix(cs[k], cs[k + 1], f - k); for (let X = 0; X < this.w; X++) this.px(X, Y, c); } }
  /** Dithered light: dense in the middle, nothing at the edge. */
  glow(x, y, rx, ry, c, strength = 1, a = 1) {
    const cx = this.ox + x * this.s, cy = this.oy + y * this.s, Rx = rx * this.s, Ry = ry * this.s;
    for (let Y = Math.max(this.clip[1], Math.floor(cy - Ry)); Y < Math.min(this.clip[3], cy + Ry); Y++) {
      for (let X = Math.max(this.clip[0], Math.floor(cx - Rx)); X < Math.min(this.clip[2], cx + Rx); X++) {
        const q = 1 - Math.hypot((X - cx) / Rx, (Y - cy) / Ry);
        if (q > 0 && Math.round(q * strength * 5) / 5 > bayer(X, Y)) this.px(X, Y, c, a);
      }
    }
  }
  sub() { const t = new Surf(this.w, this.h); Object.assign(t, { ox: this.ox, oy: this.oy, s: this.s, clip: this.clip }); return t; }
  /** Draws on a sheet of its own first, so that the whole thing can get an outline. */
  layer(fn, outline, a = 1) {
    const t = this.sub();
    fn(t);
    const { d, w } = t, [x0, y0, x1, y1] = this.clip, o = outline && rgb(outline);
    const has = (X, Y) => X >= x0 && X < x1 && Y >= y0 && Y < y1 && d[(Y * w + X) * 4 + 3] > 127;
    for (let Y = y0; Y < y1; Y++) for (let X = x0; X < x1; X++) {
      const i = (Y * w + X) * 4;
      if (d[i + 3]) this.px(X, Y, [d[i], d[i + 1], d[i + 2]], (d[i + 3] / 255) * a);
      else if (o && (has(X - 1, Y) || has(X + 1, Y) || has(X, Y - 1) || has(X, Y + 1))) this.px(X, Y, o, a);
    }
  }
  /** Everything in draw stays inside the shape. */
  within(shape, draw) {
    const t = this.sub(), old = this.mask;
    shape(t);
    const m = new Uint8Array(this.w * this.h);
    for (let i = 0; i < m.length; i++) m[i] = t.d[i * 4 + 3] > 127 && (!old || old[i]) ? 1 : 0;
    this.mask = m; draw(); this.mask = old;
  }
}

export function curve(p, closed, steps = 8) {
  const out = [], n = p.length, get = (i) => (closed ? p[(i + n) % n] : p[clamp(i, 0, n - 1)]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)];
    for (let k = 0; k < steps; k++) {
      const t = k / steps, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
    }
  }
  if (!closed) out.push(p[n - 1]);
  return out;
}

export const INK = '#140a2c';
export const C = {
  night: '#180b34', dusk: '#2b1853', plum: '#40297b', plumUp: '#553a9c', sea: '#6b4bcf', seaDeep: '#5a3cb4', mist: '#f5f1ff', haze: '#cbb9f5', orchid: '#b99dff',
  lamp: '#ffc145', lampLow: '#d9902c', mint: '#8fe3cb', land: '#5fb8a5', landLow: '#3f8f86',
};
