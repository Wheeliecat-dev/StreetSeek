# Pixel Cities, live version

Shows at `/pixel-cities`. No page, sitemap or search engine leads there yet (`unlisted` in `src/lib/landing.ts`).

New cities are made in `video.local/pixel`. To put a finished one live:

1. Copy its folder to `src/pixel`, and `gfx.mjs`, `common.mjs`, `parts.mjs` and other shared modules it needs if they changed.
2. For a new map, copy `map.mjs`, `score.mjs` and their three JSON files. Then change `/src/lib/` in the imports to `../lib/`.
3. Add a line for the city to `cities.ts`, with the compass bearing of its z direction.
4. Open the city with the debug menu on the dev server and run in the console: `await (await import('/src/pixel/test.js')).run()`. Nothing may be missing.

The debug menu (`DebugMenu` in `src/components/PixelCitiesPage.tsx`) is for testing and goes when the game is ready.
