/** Shows one landmark as a wireframe on a canvas, in WebGL and without a library. Drag to turn, wheel or pinch to zoom. */
const FOV = 28 * Math.PI / 180;
const GROW_MS = 5000;

const COMMON = `#version 300 es
precision highp float;
uniform mat4 view; uniform vec2 screen; uniform vec4 box; // box: lowest, highest, distance, radius
uniform float dpr;
`;
const GROW = `
uniform float grow; in float height; in float depth;
float edge() { float top = mix(box.x, box.y, grow * 1.02); if (height > top) discard; return grow < 1. ? smoothstep((box.y - box.x) * .05, 0., top - height) : 0.; }
float near() { return clamp(.5 - (depth - box.z) / (2. * box.w), 0., 1.); }
`;
const SHADERS = {
  face: [`${COMMON} in vec3 p; in vec3 n; in float tone; out float height; out float depth; out vec3 normal; out vec3 at; out float shade;
    uniform vec3 eye;
    void main() { gl_Position = view * vec4(p, 1.); height = p.y; depth = gl_Position.w; at = eye - p; normal = n; shade = tone; }`,
  `${COMMON}${GROW} in vec3 normal; in vec3 at; in float shade; uniform vec3 light; out vec4 color;
    void main() {
      float e = edge();
      vec3 n = normalize(normal); if (dot(n, at) < 0.) n = -n;
      float lit = max(0., dot(n, light));
      vec3 body = mix(vec3(.105, .05, .22), vec3(.19, .11, .37), lit) * mix(.75, 1., shade);
      color = vec4(body + e * vec3(.5, .35, .1), 1.);
    }`],
  line: [`${COMMON} in vec2 corner; in vec3 a; in vec3 b; in float weight; out float height; out float depth;
    void main() {
      vec4 p = view * vec4(a, 1.), q = view * vec4(b, 1.);
      vec2 way = (q.xy / q.w - p.xy / p.w) * screen; float len = length(way);
      way = len > 1e-4 ? way / len : vec2(1., 0.);
      vec4 here = corner.x < .5 ? p : q;
      float wide = weight * 1.25 * dpr;
      here.xy += (vec2(-way.y, way.x) * corner.y + way * (corner.x - .5) * .6) * wide / screen * here.w;
      here.z -= .0007 * here.w;
      gl_Position = here; height = mix(a.y, b.y, corner.x); depth = here.w;
    }`,
  `${COMMON}${GROW} uniform float alpha; out vec4 color;
    void main() {
      float e = edge(), k = near();
      vec3 wire = mix(vec3(.55, .42, .95), vec3(1., .97, 1.), k);
      vec3 c = mix(wire, vec3(1., .76, .27), e);
      float o = max(e, mix(.3, 1., k)) * alpha;
      color = vec4(c * o, o);
    }`],
};

function program(gl, [vertex, fragment], attributes) {
  const p = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  attributes.forEach((name, i) => gl.bindAttribLocation(p, i, name));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const cache = {};
  return { p, u: (name) => (cache[name] ??= gl.getUniformLocation(p, name)) };
}

export function createViewer(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true });
  if (!gl) throw new Error('This browser has no WebGL 2.');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const programs = { face: program(gl, SHADERS.face, ['p', 'n', 'tone']), line: program(gl, SHADERS.line, ['corner', 'a', 'b', 'weight']) };
  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -0.5, 1, -0.5, 0, 0.5, 1, 0.5]), gl.STATIC_DRAW);

  let shape = null;
  let [yaw, pitch, zoom, born, spin, frame, last] = [0, 0.16, 1, 0, true, 0, 0];

  const buffer = (data, layout, instanced = false) => {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const stride = layout.reduce((s, [, n]) => s + n, 0) * 4;
    let offset = 0;
    for (const [index, n] of layout) {
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index, n, gl.FLOAT, false, stride, offset);
      gl.vertexAttribDivisor(index, instanced ? 1 : 0);
      offset += n * 4;
    }
    return b;
  };
  const drop = () => {
    if (!shape) return;
    for (const { vao, b } of [shape.faces, shape.edges]) { gl.deleteVertexArray(vao); gl.deleteBuffer(b); }
    shape = null;
  };

  function show(model, start) {
    drop();
    const make = (fill) => { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const made = fill(); gl.bindVertexArray(null); return { vao, ...made }; };
    const faces = make(() => {
      const data = new Float32Array(model.tris.flatMap(({ p: [a, b, c], tone }) => {
        const [u, v] = [b.map((x, i) => x - a[i]), c.map((x, i) => x - a[i])];
        const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const l = Math.hypot(...n) || 1;
        return [a, b, c].flatMap((p) => [...p, n[0] / l, n[1] / l, n[2] / l, tone]);
      }));
      return { b: buffer(data, [[0, 3], [1, 3], [2, 1]]), count: model.tris.length * 3 };
    });
    const edges = make(() => {
      gl.bindBuffer(gl.ARRAY_BUFFER, corners);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const data = new Float32Array(model.lines.flatMap(({ a, b, weight }) => [...a, ...b, weight]));
      return { b: buffer(data, [[1, 3], [2, 3], [3, 1]], true), count: model.lines.length };
    });
    let [low, high, radius] = [Infinity, -Infinity, 0];
    for (const p of [...model.tris.flatMap((t) => t.p), ...model.lines.flatMap((l) => [l.a, l.b])]) {
      low = Math.min(low, p[1]);
      high = Math.max(high, p[1]);
      radius = Math.max(radius, Math.hypot(p[0], p[2]));
    }
    shape = { faces, edges, low, high, radius };
    [yaw, pitch, zoom, spin] = [start * Math.PI / 180, 0.16, 1, true];
    born = performance.now();
    wake();
  }
  function wake() { frame ||= requestAnimationFrame(draw); }

  function draw(now) {
    frame = 0;
    if (!shape) return;
    const grow = calm ? 1 : Math.min(1, (now - born) / GROW_MS);
    if (spin && !calm) yaw += Math.min(50, now - last) * 0.00022;
    last = now;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const [w, h] = [Math.max(1, Math.round(canvas.clientWidth * dpr)), Math.max(1, Math.round(canvas.clientHeight * dpr))];
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const { low, high, radius } = shape;
    const f = 1 / Math.tan(FOV / 2);
    const middle = (low + high) / 2;
    const tall = (high - low) / 2 + radius * Math.sin(Math.abs(pitch)) * 0.6;
    const distance = (Math.max(tall * f * 1.16, radius * f / (w / h) * 0.98) + radius * 0.35) / zoom;
    const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
    const right = [cy, 0, -sy];
    const back = [sy * cp, sp, cy * cp];
    const up = [-sy * sp, cp, -cy * sp];
    const eye = [back[0] * distance, middle + back[1] * distance, back[2] * distance];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const [near, far] = [Math.max(distance * 0.02, distance - radius * 2 - (high - low)), distance + radius * 2 + (high - low)];
    const [sx, za, zb] = [f / (w / h), (far + near) / (near - far), 2 * far * near / (near - far)];
    const [tx, ty, tz] = [-dot(right, eye), -dot(up, eye), -dot(back, eye)];
    const view = new Float32Array([0, 1, 2].flatMap((i) => [right[i] * sx, up[i] * f, back[i] * za, -back[i]]).concat([tx * sx, ty * f, tz * za + zb, -tz]));
    const light = [0, 1, 2].map((i) => right[i] * -0.45 + up[i] * 0.55 + back[i] * 0.7);
    const use = ({ p, u }) => {
      gl.useProgram(p);
      gl.uniformMatrix4fv(u('view'), false, view);
      gl.uniform2f(u('screen'), w / 2, h / 2);
      gl.uniform4f(u('box'), low, high, distance, radius);
      gl.uniform1f(u('dpr'), dpr);
      gl.uniform1f(u('grow'), grow);
      gl.uniform3fv(u('light'), light);
      gl.uniform3fv(u('eye'), eye);
      return u;
    };
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.BLEND);
    use(programs.face);
    gl.bindVertexArray(shape.faces.vao);
    gl.drawArrays(gl.TRIANGLES, 0, shape.faces.count);
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    const u = use(programs.line);
    gl.bindVertexArray(shape.edges.vao);
    // The far side shines through a little.
    for (const [test, alpha] of [[gl.GREATER, 0.1], [gl.LEQUAL, 1]]) {
      gl.depthFunc(test);
      gl.uniform1f(u('alpha'), alpha);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, shape.edges.count);
    }
    gl.bindVertexArray(null);
    if (grow < 1 || (spin && !calm)) wake();
  }

  const stop = new AbortController();
  const on = (name, act) => canvas.addEventListener(name, act, { signal: stop.signal, passive: false });
  const fingers = new Map();
  const zoomBy = (k) => { zoom = Math.max(0.7, Math.min(3.5, zoom * k)); wake(); };
  const turnBy = (dx, dy) => { spin = false; yaw -= dx; pitch = Math.max(-0.1, Math.min(1.35, pitch + dy)); wake(); };
  const spacing = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  on('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); });
  on('pointermove', (e) => {
    const was = fingers.get(e.pointerId);
    if (!was) return;
    const before = fingers.size === 2 ? spacing() : 0;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (before) zoomBy(spacing() / before);
    else if (fingers.size === 1) turnBy((e.clientX - was.x) * 0.008, (e.clientY - was.y) * 0.006);
  });
  for (const name of ['pointerup', 'pointercancel']) on(name, (e) => fingers.delete(e.pointerId));
  on('wheel', (e) => { e.preventDefault(); zoomBy(Math.exp(-e.deltaY * 0.0012)); });
  on('keydown', (e) => {
    const act = { ArrowLeft: () => turnBy(-0.12, 0), ArrowRight: () => turnBy(0.12, 0), ArrowUp: () => turnBy(0, 0.08), ArrowDown: () => turnBy(0, -0.08), '+': () => zoomBy(1.15), '=': () => zoomBy(1.15), '-': () => zoomBy(1 / 1.15) }[e.key];
    if (act) { e.preventDefault(); act(); }
  });
  const observer = new ResizeObserver(wake);
  observer.observe(canvas);

  return {
    show,
    destroy() {
      cancelAnimationFrame(frame);
      stop.abort();
      observer.disconnect();
      drop();
      gl.deleteBuffer(corners);
      for (const { p } of Object.values(programs)) gl.deleteProgram(p);
    },
  };
}
