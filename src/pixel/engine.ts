import type { Clue, Point, Quad, Sprite, Texture, World } from './cities';
import { pigeon, pigeonDown, pigeonFly } from './common.mjs';
import { rgb } from './gfx.mjs';
import { t } from '../lib/language';

/** Draws one city with WebGL, and lets you walk, look around and tap clues. */
export interface Street {
  zoomBy: (factor: number) => void;
  returnToStart: () => void;
  /** Stops walking and drawing, for example behind the results. */
  pause: (on: boolean) => void;
  destroy: () => void;
}

export interface StreetEvents {
  /** The player tapped a clue for the first time. The point is on the screen. */
  onFound: (clue: Clue, x: number, y: number) => void;
  /** Something to tell the player, such as that a clue is too far away. */
  onNotice: (title: string, text: string, ms?: number) => void;
  /** The player left the start, or is back there. */
  onAway: (away: boolean) => void;
  /** The browser took the graphics away. */
  onLost: () => void;
}

interface StreetOptions {
  scenery?: boolean;
  /** The ids of clues that are in the notebook from the start. */
  known?: string[];
}

const EYES = 1.65;
const WALK_SPEED = 3.2;
const TURN_SPEED = 1.7;
const MAX_ZOOM = 3;
const MAX_PITCH = 1.1;
const WALK: Record<string, [right: number, ahead: number]> = {
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], KeyD: [1, 0],
};
/** place, picture position, light and sway */
const FLOATS = 7;

const vertexShader = `#version 300 es
  layout(location=0) in vec3 at; layout(location=1) in vec2 uv; layout(location=2) in vec2 extra; // light, sway
  uniform vec3 eye; uniform vec4 turn, place; uniform vec2 spin; uniform vec2 focus; uniform float time;
  out vec2 vUv; out float light, far;
  void main() {
    vec3 p = vec3(at.x * spin.y + at.z * spin.x, at.y, at.z * spin.y - at.x * spin.x) + place.xyz; p.z += sin(time * 1.7 + at.x * .9) * extra.y; p.y += sin(time * 2.1 + at.x * 1.3) * extra.y * .3;
    vec3 d = p - eye;
    float x = d.x * turn.y - d.z * turn.x, z = d.x * turn.x + d.z * turn.y, y = d.y * turn.w - z * turn.z;
    z = d.y * turn.z + z * turn.w;
    gl_Position = vec4(x * focus.x, y * focus.y, z * 1.0002 - .1, z);
    vUv = uv; light = extra.x; far = length(d);
  }`;
const fragmentShader = (soft: boolean) => `#version 300 es
  precision highp float; uniform sampler2D tex; uniform float haze; uniform vec3 fog; in vec2 vUv; in float light, far; out vec4 c;
  void main() {
    // Close by, the pixels of a picture stay square, with an edge of one screen pixel that is soft. Far away they blend.
    vec2 size = vec2(textureSize(tex, 0)), at = vUv * size, wide = clamp(fwidth(at), 1e-4, 1.), seam = floor(at + .5);
    c = textureGrad(tex, (seam + clamp((at - seam) / wide, -.5, .5)) / size, dFdx(vUv) * .85, dFdy(vUv) * .85);
    if (c.a < ${soft ? '.1' : '.5'}) discard; float cover = c.a; c.rgb /= c.a;
    c.rgb *= light * (light < .895 ? vec3(.95, .97, 1.1) : vec3(1));
    c.rgb = mix(c.rgb, fog, haze * min(.42, max(0., far - 13.) * .01)); c.a = cover;
  }`;

/** Corners of one piece as two triangles. */
function corners({ p, uv = [1, 1], light = 1, sway = 0 }: Pick<Quad, 'p' | 'uv' | 'light' | 'sway'>): number[] {
  const c = [[0, 0], [uv[0], 0], [uv[0], uv[1]], [0, uv[1]]];
  return [0, 1, 2, 0, 2, 3].flatMap((i) => [...p[i], ...c[i], light, sway]);
}

const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Point, b: Point): Point => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));

interface Hit { far: number; clue?: string; flat?: number | boolean; x: number; z: number }

const NOBODY: StreetEvents = { onFound: () => {}, onNotice: () => {}, onAway: () => {}, onLost: () => {} };
/** A street to look at: it turns slowly from side to side, and nobody can walk in it. */
export const openScenery = (container: HTMLElement, world: World): Street => openStreet(container, world, NOBODY, { scenery: true });

/** Fills the container with a canvas. Throws when the browser has no WebGL 2. */
export function openStreet(container: HTMLElement, world: World, events: StreetEvents, { scenery = false, known = [] }: StreetOptions = {}): Street {
  const { CLUES, SKY, START, areas, groundAt, movers = [], pigeons, quads, solid, sprites, tick } = world;
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!context) throw new Error(t('This browser has no WebGL 2'));
  const gl = context;
  container.append(canvas);
  const end = new AbortController();
  const { signal } = end;

  // Drawing
  const soft = gl.getParameter(gl.SAMPLES) > 0;
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const program = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, fragmentShader(soft)]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? t('The shader does not compile'));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const U = { eye: uniform('eye'), turn: uniform('turn'), focus: uniform('focus'), time: uniform('time'), haze: uniform('haze'), fog: uniform('fog'), place: uniform('place'), spin: uniform('spin') };

  const uploaded = new Map<Texture, WebGLTexture>();
  /** round: the picture repeats, across and down. If not, its edges must not mix with the other side. */
  function upload(tex: Texture, round = [false, false]): WebGLTexture {
    const known = uploaded.get(tex);
    if (known) return known;
    const t = gl.createTexture();
    const { w, h, d } = tex.levels[0];
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
    gl.generateMipmap(gl.TEXTURE_2D);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((wrap, i) => gl.texParameteri(gl.TEXTURE_2D, wrap, round[i] ? gl.REPEAT : gl.CLAMP_TO_EDGE));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    uploaded.set(tex, t);
    return t;
  }
  function mesh(data: Float32Array, use: number = gl.STATIC_DRAW) {
    const vao = gl.createVertexArray();
    const buffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, use);
    [[3, 0], [2, 12], [2, 20]].forEach(([size, offset], i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, FLOATS * 4, offset);
    });
    return { vao, buffer, count: data.length / FLOATS };
  }
  const build = (pieces: Quad[]) => [...Map.groupBy(pieces, (q) => q.tex)].map(([tex, list]) => ({
    tex: upload(tex, [0, 1].map((i) => list.some(({ uv = [1, 1] }) => uv[i] > 1.001 || uv[i] < 0))),
    ...mesh(new Float32Array(list.flatMap(corners))),
  }));
  const still = build(quads);
  const driving = movers.map((mover) => ({ mover, parts: build(mover.model) }));
  const moving = mesh(new Float32Array(sprites.length * 6 * FLOATS), gl.DYNAMIC_DRAW);
  [pigeonFly, pigeonDown, ...sprites.map((s) => s.tex)].forEach((t) => upload(t));

  const sky = (() => {
    const AROUND = 48;
    const UP = 10;
    const out: number[] = [];
    const at = (i: number, j: number) => {
      const a = (i / AROUND) * Math.PI * 2 - Math.PI;
      const e = ((j / UP) * SKY.top * Math.PI) / 180;
      return [Math.sin(a) * Math.cos(e) * 100, Math.sin(e) * 100, Math.cos(a) * Math.cos(e) * 100, i / AROUND, 1 - j / UP, 1, 0];
    };
    for (let i = 0; i < AROUND; i++) {
      for (let j = 0; j < UP; j++) {
        for (const [a, b] of [[0, 1], [1, 1], [1, 0], [0, 1], [1, 0], [0, 0]]) out.push(...at(i + a, j + b));
      }
    }
    return { tex: upload(SKY.tex), ...mesh(new Float32Array(out)) };
  })();

  // The player
  const me = {
    x: START.x, z: START.z, yaw: START.yaw, pitch: START.pitch, y: groundAt(START.x, START.z) + EYES,
    zoom: 1, wantZoom: 1, step: 0, to: null as [number, number] | null,
  };
  const keys = new Set<string>();
  const found = new Set<string>(known);
  let playing = true;
  let away = false;
  let turned = 0;
  let wide = 1;
  let high = 1;
  const resize = () => {
    wide = container.clientWidth || 1;
    high = container.clientHeight || 1;
    const k = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(wide * k);
    canvas.height = Math.round(high * k);
    // Changing the size clears the canvas, and a paused street is not drawn again by itself.
    if (!playing) draw(last);
  };
  /** Half the height of the screen is 1. */
  const focus = () => (wide > high ? 1.6 : 1.15) * me.zoom;

  const free = (x: number, z: number) =>
    areas.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d)
    && !solid.some(([a, b, c, d]) => x > a - 0.25 && x < b + 0.25 && z > c - 0.25 && z < d + 0.25);

  function spriteCorners(s: Sprite): Point[] {
    const cx = (Math.cos(me.yaw) * s.w) / 2;
    const cz = (-Math.sin(me.yaw) * s.w) / 2;
    const top = s.y + s.h;
    return [[s.x - cx, top, s.z - cz], [s.x + cx, top, s.z + cz], [s.x + cx, s.y, s.z + cz], [s.x - cx, s.y, s.z - cz]];
  }

  /** The first thing in line with a point of the screen, from -1 to 1. */
  function look(sx: number, sy: number): Hit | null {
    const f = focus();
    const X = (sx * wide) / high / f;
    const Y = sy / f;
    const [sp, cp, s, c] = [Math.sin(me.pitch), Math.cos(me.pitch), Math.sin(me.yaw), Math.cos(me.yaw)];
    const ahead = cp - Y * sp;
    const n = Math.hypot(X, Y, 1);
    const d: Point = [(X * c + ahead * s) / n, (sp + Y * cp) / n, (-X * s + ahead * c) / n];
    const eye: Point = [me.x, me.y, me.z];
    let best: Hit | null = null;
    const driven = movers.flatMap(({ model, x, y, z, sin, cos }) => model.map((q) => ({ ...q, p: q.p.map(([a, b, c]): Point => [a * cos + c * sin + x, b + y, c * cos - a * sin + z]) })));
    const things: Quad[] = [...quads, ...driven, ...sprites.map((t) => ({ tex: t.tex, clue: t.clue, p: spriteCorners(t) }))];
    for (const { p, uv = [1, 1], tex, clue, flat } of things) {
      const at = [[0, 0], [1, 0], [1, 1], [0, 1]];
      for (const [i, j, k] of [[0, 1, 2], [0, 2, 3]]) {
        const e1 = sub(p[j], p[i]);
        const e2 = sub(p[k], p[i]);
        const h = cross(d, e2);
        const a = dot(e1, h);
        if (Math.abs(a) < 1e-9) continue;
        const t = sub(eye, p[i]);
        const u = dot(t, h) / a;
        const w = cross(t, e1);
        const v = dot(d, w) / a;
        const far = dot(e2, w) / a;
        if (u < 0 || v < 0 || u + v > 1 || far < 0.05 || (best && far >= best.far)) continue;
        // You look through the clear parts of a picture.
        const l = tex.levels[0];
        const [px, py] = [0, 1].map((m) => {
          const part = (at[i][m] * (1 - u - v) + at[j][m] * u + at[k][m] * v) * uv[m];
          const size = m ? l.h : l.w;
          return Math.min(size - 1, Math.floor((part - Math.floor(part)) * size));
        });
        if (l.d[(py * l.w + px) * 4 + 3] < 128) continue;
        best = { far, clue, flat, x: me.x + d[0] * far, z: me.z + d[2] * far };
      }
    }
    if (best) return best;
    const az = (Math.atan2(d[0], d[2]) * 180) / Math.PI;
    const el = (Math.asin(d[1]) * 180) / Math.PI;
    const far = SKY.clue;
    return az > far.az[0] && az < far.az[1] && el > far.el[0] && el < far.el[1]
      ? { far: 1000, clue: far.id, x: 0, z: 0 } : null;
  }

  function tap(px: number, py: number): void {
    const at = (dx: number, dy: number) => look(((px + dx) / wide) * 2 - 1, 1 - ((py + dy) / high) * 2);
    const clueOf = (h: Hit | null) => CLUES.find((c) => c.id === h?.clue);
    const hit = at(0, 0);
    // A finger is not exact, so small things nearby count too.
    const around = [hit, ...[[-14, 0], [14, 0], [0, -14], [0, 14]].map(([dx, dy]) => at(dx, dy))];
    const near = around.find((h) => clueOf(h) && !clueOf(h)!.wide) ?? hit;
    const clue = clueOf(near);
    if (near && clue && !found.has(clue.id)) {
      if (near.far / me.zoom <= clue.reach) {
        found.add(clue.id);
        events.onFound(clue, px, py);
        return;
      }
      if (!near.flat) return events.onNotice('', t('Something is there, but it is too far away. Walk closer or zoom in.'));
    }
    if (hit?.flat) me.to = [hit.x, hit.z];
    else if (clue) events.onNotice(clue.name, t('Already in your notebook. {see}', { see: clue.see }));
    else events.onNotice('', t('Nothing special here.'), 1400);
  }

  // Input
  const setZoom = (zoom: number) => { me.wantZoom = clamp(zoom, 1, MAX_ZOOM); };
  const pointers = new Map<number, [number, number]>();
  let dragged = 0;
  let pinch = 0;
  const release = (e: PointerEvent) => {
    if (!pointers.delete(e.pointerId)) return;
    pinch = 0;
    if (e.type === 'pointerup' && !pointers.size && dragged < 6 && playing) {
      const box = canvas.getBoundingClientRect();
      tap(e.clientX - box.left, e.clientY - box.top);
    }
  };
  canvas.addEventListener('pointerdown', (e) => {
    // A menu or map that has the focus would keep the arrow keys.
    (document.activeElement as HTMLElement | null)?.blur?.();
    canvas.setPointerCapture(e.pointerId);
    if (!pointers.size) dragged = 0;
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
  }, { signal });
  canvas.addEventListener('pointermove', (e) => {
    const old = pointers.get(e.pointerId);
    if (!old) return;
    const dx = e.clientX - old[0];
    const dy = e.clientY - old[1];
    dragged += Math.hypot(dx, dy);
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.size > 1) {
      const [a, b] = [...pointers.values()];
      const apart = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) setZoom(me.wantZoom * (apart / pinch));
      pinch = apart;
      dragged = 99;
      return;
    }
    if (dragged < 6) return;
    const k = 2 / high / focus();
    me.yaw -= dx * k;
    me.pitch = clamp(me.pitch + dy * k, -MAX_PITCH, MAX_PITCH);
  }, { signal });
  canvas.addEventListener('pointerup', release, { signal });
  canvas.addEventListener('pointercancel', release, { signal });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    setZoom(me.wantZoom * Math.exp(-e.deltaY * 0.0015));
  }, { passive: false, signal });
  canvas.addEventListener('webglcontextlost', () => { if (!signal.aborted) events.onLost(); }, { signal });
  addEventListener('keydown', (e) => {
    if (scenery || !playing || e.ctrlKey || e.metaKey || e.altKey) return;
    const arrow = e.code.startsWith('Arrow');
    if (!WALK[e.code] && !arrow) return;
    const target = e.target as Element;
    if (target.closest('select, input') || (arrow && target.closest('.leaflet-container'))) return;
    keys.add(e.code);
    me.to = null;
    if (arrow) e.preventDefault();
  }, { signal });
  addEventListener('keyup', (e) => keys.delete(e.code), { signal });
  addEventListener('blur', () => keys.clear(), { signal });

  function move(dt: number, t: number): void {
    if (scenery) me.yaw = START.yaw + Math.sin((turned += dt) * 0.12) * 0.5;
    let right = 0;
    let ahead = 0;
    for (const key of keys) {
      if (WALK[key]) {
        right += WALK[key][0];
        ahead += WALK[key][1];
      } else {
        me.yaw += (key === 'ArrowLeft' ? -1 : 1) * dt * TURN_SPEED;
      }
    }
    let dx = right * Math.cos(me.yaw) + ahead * Math.sin(me.yaw);
    let dz = ahead * Math.cos(me.yaw) - right * Math.sin(me.yaw);
    let far = Math.hypot(dx, dz);
    let go = WALK_SPEED * dt;
    if (!far && me.to) {
      dx = me.to[0] - me.x;
      dz = me.to[1] - me.z;
      far = Math.hypot(dx, dz);
      go = Math.min(go, far);
      if (far < 0.05) {
        me.to = null;
        far = 0;
      }
    }
    if (far) {
      const x = me.x + (dx / far) * go;
      const z = me.z + (dz / far) * go;
      const from = [me.x, me.z];
      // Along a wall you slide on.
      if (free(x, z)) {
        me.x = x;
        me.z = z;
      } else if (free(x, me.z)) me.x = x;
      else if (free(me.x, z)) me.z = z;
      const walked = Math.hypot(me.x - from[0], me.z - from[1]);
      if (walked < go * 0.2) me.to = null;
      me.step += walked;
    }
    const floor = groundAt(me.x, me.z) + EYES + Math.abs(Math.sin(me.step * 2.1)) * 0.05;
    me.y += (floor - me.y) * Math.min(1, dt * 12);
    me.zoom += (me.wantZoom - me.zoom) * Math.min(1, dt * 10);
    const isAway = Math.hypot(me.x - START.x, me.z - START.z) > 1;
    if (isAway !== away) events.onAway(away = isAway);
    tick?.(dt, me);
    for (const p of pigeons) { // they fly off when you come close, and return later
      const near = Math.hypot(me.x - p.home[0], me.z - p.home[1]);
      if (!p.up && near < 1.8) p.up = t;
      const gone = p.up ? t - p.up : 0;
      if (gone > 9 && near > 3) p.up = 0;
      const fly = p.up ? Math.max(0, gone - p.i * 0.06) : 0;
      p.s.x = p.home[0] + fly * 2.2 * (p.i % 2 ? 1 : -1);
      p.s.z = p.home[1] + fly * 2.4;
      p.s.y = p.home[2] + (fly ? fly * 3.2 : Math.max(0, Math.sin(t * 3 + p.i * 2) - 0.8) * 0.25);
      p.s.tex = !fly ? pigeon : Math.floor(t * 9 + p.i) % 2 ? pigeonFly : pigeonDown;
    }
  }

  function draw(t: number): void {
    const f = focus();
    const [r, g, b] = rgb(SKY.below);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(r / 255, g / 255, b / 255, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    if (soft) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    gl.uniform4f(U.turn, Math.sin(me.yaw), Math.cos(me.yaw), Math.sin(me.pitch), Math.cos(me.pitch));
    gl.uniform2f(U.focus, (f * high) / wide, f);
    gl.uniform1f(U.time, t);
    gl.uniform4f(U.place, 0, 0, 0, 0);
    gl.uniform2f(U.spin, 0, 1);
    const show = (m: { tex: WebGLTexture; vao: WebGLVertexArrayObject; count: number }) => {
      gl.bindTexture(gl.TEXTURE_2D, m.tex);
      gl.bindVertexArray(m.vao);
      gl.drawArrays(gl.TRIANGLES, 0, m.count);
    };
    gl.depthMask(false);
    gl.uniform1f(U.haze, 0);
    gl.uniform3f(U.eye, 0, 0, 0);
    show(sky);
    gl.depthMask(true);
    gl.uniform1f(U.haze, 1);
    gl.uniform3f(U.fog, ...(SKY.fog ?? [0.84, 0.9, 0.93] as const));
    gl.uniform3f(U.eye, me.x, me.y, me.z);
    still.forEach(show);
    for (const { mover, parts } of driving) {
      gl.uniform4f(U.place, mover.x, mover.y, mover.z, 0);
      gl.uniform2f(U.spin, mover.sin, mover.cos);
      parts.forEach(show);
    }
    gl.uniform4f(U.place, 0, 0, 0, 0);
    gl.uniform2f(U.spin, 0, 1);
    gl.bindVertexArray(moving.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, moving.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(sprites.flatMap((s) => corners({ p: spriteCorners(s), light: s.light }))));
    sprites.forEach((s, i) => {
      gl.bindTexture(gl.TEXTURE_2D, upload(s.tex));
      gl.drawArrays(gl.TRIANGLES, i * 6, 6);
    });
  }

  let last = performance.now() / 1000;
  let request = requestAnimationFrame(function frame(ms) {
    const t = ms / 1000;
    const dt = clamp(t - last, 0, 0.05);
    last = t;
    if (playing) {
      move(dt, t);
      draw(t);
    }
    request = requestAnimationFrame(frame);
  });
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();
  // For test.js, which taps every clue of a city.
  if (import.meta.env.DEV && !scenery) Object.assign(window, { lab: { me, look, tap, found, free, world } });

  return {
    zoomBy: (factor) => setZoom(me.wantZoom * factor),
    returnToStart: () => Object.assign(me, { ...START, to: null, wantZoom: 1 }),
    pause: (on) => {
      playing = !on;
      if (on) keys.clear();
    },
    destroy: () => {
      end.abort();
      cancelAnimationFrame(request);
      observer.disconnect();
      // Browsers only allow a few of these at once.
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    },
  };
}
