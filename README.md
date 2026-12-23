# GeoGuessr Clone

A GeoGuessr-style geography guessing game built with React, Vite, and Leaflet.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Deploy to Vercel

1. Push this repo to GitHub (create a new repo, then):
   ```bash
   git remote add origin https://github.com/<you>/geoguessr-clone.git
   git push -u origin main
   ```
2. In Vercel, import the GitHub repo. Framework preset: Vite. Build command: `npm run build`, output: `dist`.

## Notes

- Map tiles by OpenStreetMap. Satellite clue image via Yandex Static Maps (no key).
- To upgrade to real Street View, add a Google Maps/Mapbox API key and replace the clue image.