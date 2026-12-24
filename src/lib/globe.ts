import type { Country, GameData, LatLng } from '../types/game';

/**
 * The turning globe on the home screen: land drawn on a canvas in orthographic
 * projection, under a sky of stars.
 */

const RAD = Math.PI / 180;
/** Rings with fewer points than this are islands too small to see. */
const MIN_POINTS = 8;
const MAX_LIGHTS = 260;
const SPIN = 5;
const LINGER_MS = 5000;

interface Ring {
  /** x, y, z per point, on a sphere of radius 1. */
  points: Float32Array;
  code: string;
}

export interface GlobeFocus {
  target: LatLng;
  /** Countries to light up. */
  codes: Set<string>;
  /** Show a pin on the target. */
  pin: boolean;
}

/** A character: an element of the page that rides along on the globe. */
export interface GlobeResident {
  at: LatLng;
  country: string;
  element: HTMLElement;
  /** Pixels beside and above the spot, so that neighbours do not hide each other. */
  shift: { x: number; y: number };
}

interface Star { x: number; y: number; depth: number; size: number; phase: number }

export interface GlobeFrame { width: number; height: number; x: number; y: number; radius: number; targetY: number }

const onSphere = (lat: number, lng: number): [number, number, number] => [
  Math.cos(lat * RAD) * Math.sin(lng * RAD),
  Math.sin(lat * RAD),
  Math.cos(lat * RAD) * Math.cos(lng * RAD),
];

export const outerRings = ({ geometry }: Country): GeoJSON.Position[][] =>
  geometry.type === 'Polygon' ? [geometry.coordinates[0]] : geometry.coordinates.map((p) => p[0]);

/**
 * Drops detail finer than `grid` degrees. Neighbours share the points of their
 * border, and those land on the same spot, so no gaps open between countries.
 */
export function simplify(ring: GeoJSON.Position[], grid: number): GeoJSON.Position[] {
  const snapped = ring.map(([lng, lat]) => [Math.round(lng / grid) * grid, Math.round(lat / grid) * grid]);
  return snapped.filter(([lng, lat], i) => !i || lng !== snapped[i - 1][0] || lat !== snapped[i - 1][1]);
}

/** Shortest way round from one longitude to another. */
const turn = (from: number, to: number) => ((((to - from) % 360) + 540) % 360) - 180;

export class Globe {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly rings: Ring[];
  private readonly lights: { at: [number, number, number]; phase: number }[];
  private readonly stars: Star[];
  private frame: GlobeFrame = { width: 0, height: 0, x: 0, y: 0, radius: 1, targetY: 0 };
  private focus: GlobeFocus | null = null;
  private focusedAt = 0;
  private home: LatLng | null = null;
  private residents: GlobeResident[] = [];
  private draggedAt = -Infinity;
  private lng = -30;
  private lat = 0;
  private push = 0;
  private pointer = { x: 0, y: 0 };
  private drift = { x: 0, y: 0 };
  private request = 0;
  private last = 0;
  private readonly canvas: HTMLCanvasElement;
  private readonly still: boolean;

  constructor(canvas: HTMLCanvasElement, data: GameData, still: boolean) {
    this.canvas = canvas;
    this.still = still;
    this.ctx = canvas.getContext('2d')!;
    this.rings = [...data.countries.values()].flatMap((country) =>
      outerRings(country).map((r) => simplify(r, 0.5)).filter((r) => r.length >= MIN_POINTS).map((ring) => {
        const points = new Float32Array(ring.length * 3);
        ring.forEach(([lng, lat], i) => points.set(onSphere(lat, lng), i * 3));
        return { points, code: country.code };
      }),
    );
    const every = Math.max(1, Math.floor(data.locations.length / MAX_LIGHTS));
    this.lights = data.locations
      .filter((_, i) => i % every === 0)
      .map((l, i) => ({ at: onSphere(l.latitude, l.longitude), phase: i * 2.4 }));
    this.stars = Array.from({ length: 170 }, (_, i) => ({
      x: Math.random(), y: Math.random(), depth: 0.2 + Math.random() * 0.8, size: 0.5 + Math.random() ** 3 * 1.7, phase: i,
    }));
    if (!still) this.request = requestAnimationFrame(this.tick);
  }

  destroy() {
    cancelAnimationFrame(this.request);
  }

  layout(frame: GlobeFrame) {
    const ratio = Math.min(2, devicePixelRatio || 1);
    this.canvas.width = Math.round(frame.width * ratio);
    this.canvas.height = Math.round(frame.height * ratio);
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.frame = frame;
    if (this.still) this.settle();
    else this.draw(this.last);
  }

  setFocus(focus: GlobeFocus | null) {
    this.focus = focus;
    this.focusedAt = performance.now();
    if (this.still) this.settle();
  }

  /** With a home, the globe rests there instead of turning round and round. */
  setHome(home: LatLng | null) {
    this.home = home;
    if (this.still) this.settle();
  }

  setResidents(residents: GlobeResident[]) {
    this.residents = residents;
    if (this.still) this.settle();
  }

  /** Pointer position from -1 to 1, for the depth in the sky. */
  look(x: number, y: number) {
    this.pointer = { x, y };
  }

  /** Lets the player spin the globe by dragging it. */
  drag(pixels: number) {
    const degrees = (-pixels / this.frame.radius) * 60;
    this.lng += degrees;
    if (this.still) {
      this.draw(0);
      return;
    }
    this.push = degrees * 30;
    this.draggedAt = performance.now();
  }

  /** The latitude in the middle of the disc that puts `lat` at the visible spot. */
  private tilt(lat: number) {
    const { y, targetY, radius } = this.frame;
    return lat - Math.asin(Math.max(-0.9, Math.min(0.9, (y - targetY) / radius))) / RAD;
  }

  private settle() {
    const target = this.focus?.target ?? this.home;
    this.lng = target?.lng ?? 10;
    this.lat = this.tilt(target?.lat ?? 25);
    this.draw(0);
  }

  private tick = (now: number) => {
    this.request = requestAnimationFrame(this.tick);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const ease = 1 - Math.exp(-dt * 3.2);
    // Somebody looking around for friends gets a moment before the globe turns back.
    const held = !this.focus && this.residents.length > 1 && now - this.draggedAt < LINGER_MS;
    this.push *= Math.exp(-dt * 2.2);
    this.lng += this.push * dt;
    const target = this.focus?.target ?? this.home;
    if (target) {
      const sway = this.focus ? Math.sin((now - this.focusedAt) / 2600) * 5 : Math.sin(now / 5200) * 14;
      if (!held && Math.abs(this.push) < 8) this.lng += turn(this.lng, target.lng + sway) * ease;
    } else this.lng += SPIN * dt;
    this.lat += (this.tilt(target?.lat ?? 25) - this.lat) * ease;
    this.drift.x += (this.pointer.x - this.drift.x) * ease;
    this.drift.y += (this.pointer.y - this.drift.y) * ease;
    this.draw(now);
  };

  private draw(now: number) {
    const { ctx, frame: { width, height, x, y, radius } } = this;
    if (!width) return;
    ctx.clearRect(0, 0, width, height);
    this.drawSky(now);

    const halo = ctx.createRadialGradient(x, y, radius * 0.96, x, y, radius * 1.22);
    halo.addColorStop(0, 'rgba(185,157,255,.6)');
    halo.addColorStop(0.3, 'rgba(142,108,240,.22)');
    halo.addColorStop(1, 'rgba(142,108,240,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, radius * 1.22, 0, 7);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 7);
    ctx.clip();
    const sea = ctx.createRadialGradient(x - radius * 0.35, y - radius * 0.75, 0, x, y, radius * 1.15);
    sea.addColorStop(0, '#6a4bd0');
    sea.addColorStop(0.55, '#432b92');
    sea.addColorStop(1, '#22114a');
    ctx.fillStyle = sea;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);

    ctx.lineJoin = 'round';
    ctx.fillStyle = '#5cb5a5';
    ctx.strokeStyle = 'rgba(24,60,84,.55)';
    ctx.lineWidth = 1;
    this.trace((code) => !this.focus?.codes.has(code));
    ctx.fill();
    ctx.stroke();
    if (this.focus) {
      const glow = 0.5 + 0.5 * Math.sin(now / 420);
      ctx.fillStyle = '#ffc145';
      ctx.strokeStyle = `rgba(255,241,205,${0.45 + glow * 0.5})`;
      ctx.lineWidth = this.focus.pin ? 2.5 : 1;
      this.trace((code) => this.focus!.codes.has(code));
      ctx.fill();
      ctx.stroke();
    }

    for (const { at, phase } of this.lights) {
      const p = this.place(at);
      if (p.z < 0.1) continue;
      ctx.globalAlpha = p.z * (0.35 + 0.65 * Math.max(0, Math.sin(now / 900 + phase)));
      ctx.fillStyle = '#fff3cf';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.9, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    const shade = ctx.createRadialGradient(x - radius * 0.25, y - radius * 0.45, radius * 0.1, x, y, radius);
    shade.addColorStop(0, 'rgba(255,255,255,.1)');
    shade.addColorStop(0.55, 'rgba(24,11,52,0)');
    shade.addColorStop(1, 'rgba(24,11,52,.62)');
    ctx.fillStyle = shade;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    ctx.restore();

    for (const resident of this.residents) this.placeResident(resident);
    if (this.focus?.pin) this.drawPin(now);
  }

  private placeResident({ at, country, element, shift }: GlobeResident) {
    const p = this.place(onSphere(at.lat, at.lng));
    // It shrinks away towards the edge, and steps aside for the pin in its own country.
    const size = Math.max(0, Math.min(1, (p.z - 0.12) / 0.3));
    const aside = this.focus?.pin && this.focus.codes.has(country) && shift.x <= 0 ? 52 : 0;
    element.style.visibility = size ? 'visible' : 'hidden';
    element.style.transform = `translate(${p.x + shift.x * size - aside}px, ${p.y + shift.y * size}px) scale(${size})`;
  }

  private place([px, py, pz]: [number, number, number]): { x: number; y: number; z: number } {
    const a = this.lng * RAD;
    const b = this.lat * RAD;
    const east = px * Math.cos(a) - pz * Math.sin(a);
    const front = px * Math.sin(a) + pz * Math.cos(a);
    const { x, y, radius } = this.frame;
    return {
      x: x + east * radius,
      y: y - (py * Math.cos(b) - front * Math.sin(b)) * radius,
      z: py * Math.sin(b) + front * Math.cos(b),
    };
  }

  /** Adds the wanted countries to the path. Points behind the globe slide to its edge. */
  private trace(wanted: (code: string) => boolean) {
    const { ctx, frame: { x, y, radius } } = this;
    const [sa, ca] = [Math.sin(this.lng * RAD), Math.cos(this.lng * RAD)];
    const [sb, cb] = [Math.sin(this.lat * RAD), Math.cos(this.lat * RAD)];
    ctx.beginPath();
    for (const { points, code } of this.rings) {
      if (!wanted(code)) continue;
      let visible = false;
      for (let i = 0; i < points.length && !visible; i += 3) {
        visible = points[i + 1] * sb + (points[i] * sa + points[i + 2] * ca) * cb > 0;
      }
      if (!visible) continue;
      for (let i = 0; i < points.length; i += 3) {
        let east = points[i] * ca - points[i + 2] * sa;
        const front = points[i] * sa + points[i + 2] * ca;
        let up = points[i + 1] * cb - front * sb;
        if (points[i + 1] * sb + front * cb < 0) {
          const length = Math.hypot(east, up) || 1;
          east /= length;
          up /= length;
        }
        if (i) ctx.lineTo(x + east * radius, y - up * radius);
        else ctx.moveTo(x + east * radius, y - up * radius);
      }
      ctx.closePath();
    }
  }

  private drawPin(now: number) {
    const { ctx } = this;
    const { target } = this.focus!;
    const p = this.place(onSphere(target.lat, target.lng));
    if (p.z < 0.15) return;
    const age = this.still ? 9 : (now - this.focusedAt) / 1000 - 0.45;
    if (age < 0) return;
    const wave = (age * 0.7) % 1;
    ctx.strokeStyle = `rgba(245,241,255,${this.still ? 0.6 : 1 - wave})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 6 + wave * 34, (6 + wave * 34) * 0.55, 0, 0, 7);
    ctx.stroke();
    // Falls in, then bounces with less and less height.
    const height = this.still ? 0 : age < 0.3 ? 90 * (1 - (age / 0.3) ** 2) : Math.abs(Math.sin((age - 0.3) * 7)) * 22 * Math.exp(-(age - 0.3) * 2.4);
    ctx.save();
    ctx.translate(p.x, p.y - height);
    ctx.fillStyle = '#f5f1ff';
    ctx.strokeStyle = '#180b34';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-5, -14, -17, -20, -17, -34);
    ctx.arc(0, -34, 17, Math.PI, 0);
    ctx.bezierCurveTo(17, -20, 5, -14, 0, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7a4fe0';
    ctx.beginPath();
    ctx.arc(0, -34, 7, 0, 7);
    ctx.fill();
    ctx.restore();
  }

  private drawSky(now: number) {
    const { ctx, stars, frame: { width, height } } = this;
    ctx.fillStyle = '#f5f1ff';
    for (const s of stars) {
      const x = ((s.x * width + (now / 1000) * s.depth * 5 - this.drift.x * s.depth * 26) % width + width) % width;
      const y = ((s.y * height - this.drift.y * s.depth * 18) % height + height) % height;
      ctx.globalAlpha = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(now / (500 + s.depth * 900) + s.phase));
      ctx.beginPath();
      ctx.arc(x, y, s.size, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (this.still) return;
    // One shooting star every seven seconds, each time somewhere else.
    const cycle = Math.floor(now / 7000);
    const t = (now % 7000) / 900;
    if (t > 1) return;
    const from = { x: width * (0.15 + ((cycle * 0.37) % 0.6)), y: height * (0.04 + ((cycle * 0.23) % 0.2)) };
    const head = { x: from.x + t * 330, y: from.y + t * 130 };
    const tail = ctx.createLinearGradient(head.x - 120, head.y - 47, head.x, head.y);
    tail.addColorStop(0, 'rgba(255,255,255,0)');
    tail.addColorStop(1, `rgba(255,243,207,${Math.sin(t * Math.PI)})`);
    ctx.strokeStyle = tail;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(head.x - 120, head.y - 47);
    ctx.lineTo(head.x, head.y);
    ctx.stroke();
  }
}
