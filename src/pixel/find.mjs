// Which city of the map lies at a place. It needs no browser, because the seed of the database asks it too.
export const GRID = 32768; // squares around the world for the ground of a city

/** Place on the world square, both ways from 0 to 1. */
export const project = (lng, lat) => { const s = Math.sin((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180); return [lng / 360 + 0.5, 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)]; };

/** Works out the size and the middle of a city of cities.json, which the functions below need. */
export function measure(c) { c.w = 0; for (let i = 0; i < c.r.length; i += 3) c.w = Math.max(c.w, c.r[i + 1] + c.r[i + 2]); c.h = c.r.at(-3) + 1; c.spot = project(c.at[1], c.at[0]); return c; }

/** Is this place of the world square on the ground of the city? */
export function inside(c, px, py) { const x = Math.floor(px * GRID) - c.o[0], y = Math.floor(py * GRID) - c.o[1]; if (x < 0 || y < 0 || x >= c.w || y >= c.h) return false; for (let i = 0; i < c.r.length; i += 3) if (c.r[i] === y && x >= c.r[i + 1] && x < c.r[i + 1] + c.r[i + 2]) return true; return false; }

/** The city that a street belongs to. */
export function cityOf(world, { lat, lng }) { const [x, y] = project(lng, lat), far = (c) => Math.hypot(c.spot[0] - x, c.spot[1] - y); return world.cities.find((c) => inside(c, x, y)) ?? world.cities.reduce((a, b) => (far(a) <= far(b) ? a : b)); }
