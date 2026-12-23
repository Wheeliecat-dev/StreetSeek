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
