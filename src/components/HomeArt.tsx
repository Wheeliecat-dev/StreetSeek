import { useMemo } from 'react';
import { outerRings, simplify } from '../lib/globe';
import type { Country } from '../types/game';

const span = (ring: GeoJSON.Position[]) => {
  const xs = ring.map((p) => p[0]);
  const ys = ring.map((p) => p[1]);
  return { left: Math.min(...xs), right: Math.max(...xs), bottom: Math.min(...ys), top: Math.max(...ys) };
};

/** The outline of one or more countries, without their far-away islands. */
export function LandShape({ countries, within, detail = 90 }: {
  countries: Country[];
  within?: ReturnType<typeof span>;
  /** How many steps fit in the longest side. More is finer. */
  detail?: number;
}) {
  const { path, box } = useMemo(() => {
    const rings = countries.flatMap(outerRings).map((ring) => ({ ring, ...span(ring) }));
    const area = (r: ReturnType<typeof span>) => (r.right - r.left) * (r.top - r.bottom);
    const main = rings.reduce((a, b) => (area(b) > area(a) ? b : a));
    const margin = 0.35 * Math.max(main.right - main.left, main.top - main.bottom);
    const frame = within ?? {
      left: main.left - margin, right: main.right + margin, bottom: main.bottom - margin, top: main.top + margin,
    };
    const kept = rings.filter((r) =>
      r.left >= frame.left && r.right <= frame.right && r.bottom >= frame.bottom && r.top <= frame.top && area(r) > area(main) * 0.002);
    const squeeze = Math.cos((((main.top + main.bottom) / 2) * Math.PI) / 180);
    const grid = Math.max(main.right - main.left, main.top - main.bottom) / detail;
    const at = ([lng, lat]: GeoJSON.Position) => `${(lng * squeeze).toFixed(2)} ${(-lat).toFixed(2)}`;
    const left = Math.min(...kept.map((r) => r.left)) * squeeze;
    const right = Math.max(...kept.map((r) => r.right)) * squeeze;
    const top = Math.max(...kept.map((r) => r.top));
    const bottom = Math.min(...kept.map((r) => r.bottom));
    return {
      path: kept.map((r) => `M${simplify(r.ring, grid).map(at).join('L')}Z`).join(''),
      box: `${left} ${-top} ${right - left} ${top - bottom}`,
    };
  }, [countries, within, detail]);
  return (
    <svg className="land-shape" viewBox={box} aria-hidden="true">
      <path d={path} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function GlobeIcon() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <circle cx="40" cy="40" r="34" fill="#6a4bd0" />
      <clipPath id="globe-icon"><circle cx="40" cy="40" r="34" /></clipPath>
      <g clipPath="url(#globe-icon)">
        <g className="globe-land" fill="#5cb5a5">
          {[0, 90].map((x) => (
            <path key={x} transform={`translate(${x} 0)`} d="M8 20q10-12 22-8l4 10-10 6-4 12-12-6ZM22 44q12-2 14 8l-8 18-8-12ZM48 14q18-8 32 4l-4 16-14 2-6-8-8 2ZM52 38q12-4 16 6l-6 18-8-4Z" />
          ))}
        </g>
        <circle cx="54" cy="52" r="42" fill="none" stroke="#180b34" strokeOpacity=".28" strokeWidth="22" />
      </g>
      <path d="M18 24a28 28 0 0 1 14-10" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

/** Two houses under a sun, on a grid of ten by ten. */
export function PixelIcon() {
  return (
    <svg viewBox="0 0 10 10" shapeRendering="crispEdges" aria-hidden="true">
      <path d="M7 0h2v1h1v2h-1v1h-2v-1h-1v-2h1Z" fill="#ffc145" />
      <path d="M1 3h1v-1h2v1h1v6h-4Z" fill="#ff8a3d" />
      <path d="M5 5h4v4h-4Z" fill="#5cb5a5" />
      <path d="M0 9h10v1h-10Z" fill="#6a4bd0" />
      <path d="M2 4h1v1h-1ZM2 6h1v1h-1ZM4 4h.5v1h-.5ZM6 6h1v1h-1Z" fill="#f5f1ff" />
      <path d="M3 7h1v2h-1ZM8 7h1v2h-1Z" fill="#180b34" />
    </svg>
  );
}

export function SatelliteIcon() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <path d="M22 70a34 34 0 0 1 48-48" fill="none" stroke="#5cb5a5" strokeWidth="6" strokeLinecap="round" strokeDasharray="1 12" />
      <g transform="rotate(-45 40 40)">
        <rect x="2" y="29" width="24" height="22" rx="4" fill="#5cb5a5" />
        <rect x="54" y="29" width="24" height="22" rx="4" fill="#5cb5a5" />
        <path d="M14 29v22M66 29v22M2 40h24M54 40h24" stroke="#180b34" strokeOpacity=".35" strokeWidth="3" />
        <rect x="28" y="24" width="24" height="32" rx="7" fill="#6a4bd0" />
        <circle cx="40" cy="40" r="7" fill="#ffc145" />
      </g>
    </svg>
  );
}

export function FlagIcon() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <path d="M18 10v64" stroke="#f5f1ff" strokeWidth="7" strokeLinecap="round" />
      <path d="M21 14q14-8 27 0t26 0v14q-13 8-26 0t-27 0Z" fill="#5cb5a5" />
      <path d="M21 28q14-8 27 0t26 0v14q-13 8-26 0t-27 0Z" fill="#ffc145" />
      <path d="M21 42q14-8 27 0t26 0v10q-13 8-26 0t-27 0Z" fill="#6a4bd0" />
    </svg>
  );
}

export function AnthemIcon() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <path d="M29 60V20l38-9v40" fill="none" stroke="#6a4bd0" strokeWidth="8" strokeLinejoin="round" />
      <path d="M29 30l38-9" stroke="#6a4bd0" strokeWidth="8" />
      <ellipse cx="20" cy="61" rx="13" ry="10" fill="#ffc145" />
      <ellipse cx="58" cy="52" rx="13" ry="10" fill="#5cb5a5" />
    </svg>
  );
}

export function RouteIcon() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <path d="M18 60C44 62 14 30 40 36S60 34 62 22" fill="none" stroke="#5cb5a5" strokeWidth="8" strokeLinecap="round" strokeDasharray="2 14" />
      <circle cx="18" cy="60" r="13" fill="#6a4bd0" />
      <circle cx="62" cy="20" r="13" fill="#ffc145" />
    </svg>
  );
}

export function ThermometerIcon() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <path d="M29 17a11 11 0 0 1 22 0v28a18 18 0 1 1-22 0Z" fill="#f5f1ff" />
      <path d="M40 28v30" stroke="#ff6a3d" strokeWidth="9" strokeLinecap="round" />
      <circle cx="40" cy="59" r="11" fill="#ff6a3d" />
      <path d="M58 18h10M58 30h10" stroke="#5cb5a5" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

export function WhoIcon() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <circle cx="40" cy="40" r="34" fill="#6a4bd0" />
      <path d="M28 31c0-17 25-16 25-1 0 11-13 10-13 20" fill="none" stroke="#ffc145" strokeWidth="9" strokeLinecap="round" />
      <circle cx="40" cy="62" r="5.500" fill="#ffc145" />
    </svg>
  );
}

export function SameIcon() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <rect x="4" y="18" width="34" height="44" rx="9" fill="#5cb5a5" />
      <rect x="42" y="18" width="34" height="44" rx="9" fill="#6a4bd0" />
      <path d="M12 62l7-24h4l7 24ZM50 62l7-24h4l7 24Z" fill="#180b34" />
      <circle cx="28" cy="28" r="5" fill="#ffc145" />
      <circle cx="66" cy="28" r="5" fill="#ffc145" />
    </svg>
  );
}

export function CapitalIcon() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <path d="M40 76C22 56 13 46 13 32a27 27 0 0 1 54 0c0 14-9 24-27 44Z" fill="#ffc145" />
      <path d="M40 13l5.500 12 13 1.500-9.700 8.800 2.700 12.900L40 41.700l-11.500 6.500 2.700-12.900-9.700-8.800 13-1.500Z" fill="#180b34" />
    </svg>
  );
}

export function LandmarkIcon() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true" fill="none" stroke="#ffc145" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M40 6v10M14 74c13-14 21-34 23-58h6c2 24 10 44 23 58M27 74c2-9 7-14 13-14s11 5 13 14M30 44h20M23 58h34" />
      <path d="M34 30l12 14M46 30 34 44" stroke="#b99dff" strokeWidth="3" />
    </svg>
  );
}

export function NeighboursIcon() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true" strokeLinejoin="round" stroke="#180b34" strokeWidth="3">
      <path d="M6 12l30-6 4 20-12 12L6 34Z" fill="#5cb5a5" />
      <path d="M36 6l36 8-4 26-16 2-12-16Z" fill="#6a4bd0" />
      <path d="M6 34l22 4 6 20-10 16L8 66Z" fill="#6a4bd0" />
      <path d="M68 40l6 24-30 10H24l10-16 18-16Z" fill="#5cb5a5" />
      <path d="M40 26l12 16-18 16-6-20Z" fill="#ffc145" />
    </svg>
  );
}

export function VideoIcon() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <rect x="6" y="16" width="68" height="48" rx="13" fill="#6a4bd0" />
      <path d="M6 51l15-14 13 11 15-17 25 21v-1a13 13 0 0 1-13 13H19A13 13 0 0 1 6 51Z" fill="#5cb5a5" />
      <circle cx="40" cy="40" r="15" fill="#ffc145" />
      <path d="M36 32.5v15L48 40Z" fill="#180b34" stroke="#180b34" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

/** A calendar page with a pin on it. */
export function CalendarIcon() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <rect x="10" y="14" width="60" height="58" rx="13" fill="#f5f1ff" />
      <path d="M10 32v-5a13 13 0 0 1 13-13h34a13 13 0 0 1 13 13v5Z" fill="#5cb5a5" />
      <path d="M26 8v12M54 8v12" stroke="#180b34" strokeWidth="6" strokeLinecap="round" />
      <path d="M40 66c-7-8-11-12-11-18a11 11 0 0 1 22 0c0 6-4 10-11 18Z" fill="#ffc145" stroke="#180b34" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="40" cy="48" r="4" fill="#180b34" />
    </svg>
  );
}

export function Flame() {
  return (
    <svg className="flame" viewBox="0 0 64 80" aria-hidden="true">
      <path className="flame-outer" d="M33 2c4 14 22 22 22 46a23 23 0 0 1-46 0c0-10 5-15 9-22 2 6 4 8 7 9 2-12 0-22 8-33Z" fill="#ff8a3d" />
      <path className="flame-inner" d="M33 32c2 9 11 13 11 24a12 12 0 0 1-24 0c0-6 3-9 5-13 2 3 3 4 5 4 1-6 0-10 3-15Z" fill="#ffd561" />
    </svg>
  );
}
