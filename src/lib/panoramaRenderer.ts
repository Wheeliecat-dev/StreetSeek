import type { Panorama } from '../providers/imagery';

const RAD = Math.PI / 180;
export const MIN_FOV = 25;
export const MAX_FOV = 95;
const DEFAULT_FOV = 72;
const FADE_MS = 380;
const TILE_WORKERS = 4;
const TILE_TRIES = 4;

const VERTEX = `#version 300 es
in vec2 p; out vec2 ndc;
void main() { ndc = p; gl_Position = vec4(p, 0., 1.); }`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 ndc; out vec4 color;
uniform sampler2D current, previous;
uniform float azimuth, previousAzimuth, fade, yaw, pitch;
uniform vec2 extent;
const float PI = 3.141592653589793;
vec3 look(sampler2D image, float centre, float bearing, float lat) {
  return texture(image, vec2(0.5 + (bearing - centre) / (2. * PI), 0.5 - lat / PI)).rgb;
}
void main() {
  vec2 v = ndc * extent;
  float y = v.y * cos(pitch) + sin(pitch), z = cos(pitch) - v.y * sin(pitch);
  float bearing = yaw + atan(v.x, z), lat = atan(y, length(vec2(v.x, z)));
  vec3 c = look(current, azimuth, bearing, lat);
  if (fade < 1.) c = mix(look(previous, previousAzimuth, bearing, lat), c, fade);
  color = vec4(c, 1.);
}`;

interface Layer {
  texture: WebGLTexture;
  azimuth: number;
}

export interface View {
  /** Degrees clockwise from north. */
  yaw: number;
  pitch: number;
  /** Vertical field of view in degrees. */
  fov: number;
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function loadBitmap(url: string, signal: AbortSignal, size?: { w: number; h: number }) {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Panorama image answered HTTP ${res.status}`);
  const bitmap = await createImageBitmap(
    await res.blob(),
    size && { resizeWidth: size.w, resizeHeight: size.h, resizeQuality: 'medium' },
  );
  signal.throwIfAborted();
  return bitmap;
}

/** Draws an equirectangular panorama with WebGL2 and refines it with tiles in view. */
export class PanoramaRenderer {
  readonly canvas = document.createElement('canvas');
  view: View = { yaw: 0, pitch: 0, fov: DEFAULT_FOV };
  onFrame: (() => void) | null = null;

  private gl: WebGL2RenderingContext;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  private current: Layer | null = null;
  private previous: Layer | null = null;
  private fadeStart = 0;
  private frame = 0;
  private loading: AbortController | null = null;
  private wakeTiles: (() => void) | null = null;
  private observer: ResizeObserver;

  constructor(container: HTMLElement) {
    const gl = this.canvas.getContext('webgl2', { antialias: false });
    if (!gl) throw new Error('This browser does not support WebGL 2, which the panorama viewer needs.');
    this.gl = gl;
    container.prepend(this.canvas);

    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) ?? 'Panorama shader failed to link');
    }
    gl.useProgram(program);
    for (const name of ['current', 'previous', 'azimuth', 'previousAzimuth', 'fade', 'yaw', 'pitch', 'extent']) {
      this.uniforms[name] = gl.getUniformLocation(program, name);
    }
    gl.uniform1i(this.uniforms.current, 0);
    gl.uniform1i(this.uniforms.previous, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(container);
  }

  /** Resolves when the panorama is on screen. Sharper imagery follows on its own. */
  async show(panorama: Panorama, view?: Partial<View>): Promise<void> {
    this.loading?.abort();
    const { signal } = (this.loading = new AbortController());
    const size = this.textureSize(panorama);
    const bitmap = await loadBitmap(panorama.previewUrl, signal, size).catch(async () => {
      signal.throwIfAborted();
      await pause(1500);
      return loadBitmap(panorama.previewUrl, signal, size);
    });

    const { gl } = this;
    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, bitmap);
    bitmap.close();

    if (this.previous) gl.deleteTexture(this.previous.texture);
    this.previous = this.current;
    this.current = { texture, azimuth: panorama.azimuth };
    this.fadeStart = this.previous ? performance.now() : -Infinity;
    if (view) this.setView({ fov: DEFAULT_FOV, pitch: 0, ...view });
    this.requestDraw();

    const refine = panorama.tiles
      ? this.refineWithTiles(panorama, texture, size, signal)
      : this.refineWithImage(panorama, texture, size, signal);
    // The preview stays on screen when sharper imagery fails.
    refine.catch(() => {});
  }

  setView(next: Partial<View>): void {
    const view = { ...this.view, ...next };
    this.view = {
      yaw: ((view.yaw % 360) + 360) % 360,
      pitch: Math.max(-85, Math.min(85, view.pitch)),
      fov: Math.max(MIN_FOV, Math.min(MAX_FOV, view.fov)),
    };
    this.wakeTiles?.();
    this.requestDraw();
  }

  /** Screen position in CSS pixels of a world direction, or null when behind the viewer. */
  project(bearing: number, elevation: number): { x: number; y: number } | null {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    const turn = (bearing - this.view.yaw) * RAD;
    const pitch = this.view.pitch * RAD;
    const up = Math.sin(elevation * RAD);
    const ahead = Math.cos(elevation * RAD) * Math.cos(turn);
    const depth = ahead * Math.cos(pitch) + up * Math.sin(pitch);
    if (depth < 0.05) return null;
    const scale = h / 2 / Math.tan((this.view.fov * RAD) / 2);
    return {
      x: w / 2 + (scale * Math.cos(elevation * RAD) * Math.sin(turn)) / depth,
      y: h / 2 - (scale * (up * Math.cos(pitch) - ahead * Math.sin(pitch))) / depth,
    };
  }

  /** World direction at a position in CSS pixels, the reverse of project. */
  directionAt(x: number, y: number): { bearing: number; elevation: number } {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    const scale = Math.tan((this.view.fov * RAD) / 2) / (h / 2);
    const right = (x - w / 2) * scale;
    const above = (h / 2 - y) * scale;
    const pitch = this.view.pitch * RAD;
    const up = above * Math.cos(pitch) + Math.sin(pitch);
    const ahead = Math.cos(pitch) - above * Math.sin(pitch);
    return {
      bearing: (this.view.yaw + Math.atan2(right, ahead) / RAD + 360) % 360,
      elevation: Math.atan2(up, Math.hypot(right, ahead)) / RAD,
    };
  }

  destroy(): void {
    this.loading?.abort();
    this.observer.disconnect();
    cancelAnimationFrame(this.frame);
    this.frame = -1;
    this.canvas.remove();
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  private textureSize({ tiles }: Panorama) {
    const limit = matchMedia('(pointer: coarse)').matches ? 4096 : 8192;
    const cap = Math.min(limit, this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE) as number);
    const w = Math.min(cap, tiles ? tiles.columns * tiles.tileWidth : 4096);
    return { w, h: Math.round(w / 2) };
  }

  private async refineWithImage(p: Panorama, texture: WebGLTexture, size: { w: number; h: number }, signal: AbortSignal) {
    if (!p.fullUrl) return;
    const bitmap = await loadBitmap(p.fullUrl, signal, size);
    this.upload(texture, bitmap, 0, 0);
  }

  private async refineWithTiles(p: Panorama, texture: WebGLTexture, size: { w: number; h: number }, signal: AbortSignal) {
    const { columns, rows, url } = p.tiles!;
    const pending = Array.from({ length: columns * rows }, (_, i) => ({
      c: i % columns, r: Math.floor(i / columns), tries: 0,
    }));

    // Nearest tile to the view centre that is on or just outside the screen.
    const take = () => {
      const { yaw, pitch, fov } = this.view;
      const aspect = this.canvas.clientWidth / Math.max(1, this.canvas.clientHeight);
      const halfHeight = fov / 2;
      const halfWidth = Math.atan(Math.tan(halfHeight * RAD) * aspect) / RAD;
      let best = -1;
      let bestDistance = Infinity;
      pending.forEach(({ c, r }, i) => {
        const bearing = p.azimuth + ((c + 0.5) / columns - 0.5) * 360;
        const dx = Math.abs(((((bearing - yaw + 180) % 360) + 360) % 360) - 180);
        const dy = Math.abs(90 - ((r + 0.5) / rows) * 180 - pitch);
        // Columns converge near the poles, so more of them are visible there.
        const spread = 1 / Math.max(0.3, Math.cos((Math.abs(pitch) + halfHeight / 2) * RAD));
        if (dx > halfWidth * spread + 180 / columns || dy > halfHeight + 90 / rows) return;
        if (dx + dy < bestDistance) {
          bestDistance = dx + dy;
          best = i;
        }
      });
      return best < 0 ? null : pending.splice(best, 1)[0];
    };

    let wake = Promise.withResolvers<void>();
    this.wakeTiles = () => {
      wake.resolve();
      wake = Promise.withResolvers<void>();
    };
    signal.addEventListener('abort', () => wake.resolve(), { once: true });

    const work = async () => {
      while (pending.length && !signal.aborted) {
        const tile = take();
        if (!tile) {
          await wake.promise;
          continue;
        }
        const x = Math.round((tile.c * size.w) / columns);
        const y = Math.round((tile.r * size.h) / rows);
        const w = Math.round(((tile.c + 1) * size.w) / columns) - x;
        const h = Math.round(((tile.r + 1) * size.h) / rows) - y;
        try {
          this.upload(texture, await loadBitmap(url(tile.c, tile.r), signal, { w, h }), x, y);
        } catch {
          // Usually a rate limit. Slow down and try again later; until then,
          // and after the last try, the preview shows through.
          if (++tile.tries < TILE_TRIES) pending.push(tile);
          await pause(1500 * tile.tries);
        }
      }
    };
    await Promise.all(Array.from({ length: TILE_WORKERS }, work));
  }

  private upload(texture: WebGLTexture, bitmap: ImageBitmap, x: number, y: number) {
    const { gl } = this;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGB, gl.UNSIGNED_BYTE, bitmap);
    bitmap.close();
    this.requestDraw();
  }

  private resize() {
    const ratio = Math.min(devicePixelRatio, 2);
    this.canvas.width = Math.round(this.canvas.clientWidth * ratio);
    this.canvas.height = Math.round(this.canvas.clientHeight * ratio);
    this.wakeTiles?.();
    this.draw();
  }

  private requestDraw() {
    if (!this.frame) this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.draw();
    });
  }

  private draw() {
    const { gl, uniforms: u, view, canvas } = this;
    this.onFrame?.();
    if (!this.current || !canvas.height) return;
    const fade = Math.min(1, (performance.now() - this.fadeStart) / FADE_MS);
    const half = Math.tan((view.fov * RAD) / 2);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, (this.previous ?? this.current).texture);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.current.texture);
    gl.uniform1f(u.azimuth, this.current.azimuth * RAD);
    gl.uniform1f(u.previousAzimuth, (this.previous ?? this.current).azimuth * RAD);
    gl.uniform1f(u.fade, fade);
    gl.uniform1f(u.yaw, view.yaw * RAD);
    gl.uniform1f(u.pitch, view.pitch * RAD);
    gl.uniform2f(u.extent, (half * canvas.width) / canvas.height, half);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (fade < 1) this.requestDraw();
  }
}
