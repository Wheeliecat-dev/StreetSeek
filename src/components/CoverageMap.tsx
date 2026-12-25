import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { LANGUAGE, t } from '../lib/language';
import type { AreaStats } from '../lib/statistics';
import type { Country } from '../types/game';

export type Shade = 'average' | 'accuracy' | 'rounds';

/** One hue, brighter for more. Countries without data keep the land colour. */
export const RAMP = ['#6a5418', '#8f6f1d', '#b58a24', '#dba72f', '#ffc145'];
const LAND = '#4a3590';

export function step(area: AreaStats, shade: Shade): number | null {
  if (shade === 'rounds') return [2, 5, 10, 25].filter((n) => area.rounds >= n).length;
  if (shade === 'accuracy') return Math.min(4, Math.floor(area.accuracy * 5));
  return area.average === null ? null : Math.min(4, Math.floor(area.average / 1000));
}

export const LEGEND: Record<Shade, string[]> = {
  average: [t('Under {n}', { n: 1000 }), ...[1000, 2000, 3000].map((n) => n.toLocaleString(LANGUAGE)), t('{n} and up', { n: 4000 })],
  accuracy: [t('Under {n}', { n: '20%' }), '20%', '40%', '60%', t('{n} and up', { n: '80%' })],
  rounds: ['1', '2', '5', '10', t('{n} and up', { n: 25 })],
};

interface Props {
  areas: AreaStats[];
  shade: Shade;
  countries: Map<string, Country>;
  describe: (area: AreaStats) => string;
}

export function CoverageMap({ areas, shade, countries, describe }: Props) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const map = L.map(container.current!, {
      zoomSnap: 0.25, minZoom: 0.5, maxZoom: 6, attributionControl: false, scrollWheelZoom: false,
    });
    map.fitBounds([[-52, -165], [74, 178]]);
    const byCode = new Map(areas.map((a) => [a.key, a]));
    for (const { code, name, geometry } of countries.values()) {
      if (code === 'AQ') continue;
      const area = byCode.get(code);
      const level = area ? step(area, shade) : null;
      const layer = L.geoJSON(geometry, {
        style: { color: '#2b1853', weight: 1, fillColor: level === null ? LAND : RAMP[level], fillOpacity: 1 },
      }).addTo(map);
      const text = document.createElement('span');
      text.textContent = area ? `${name}: ${describe(area)}` : t('{name}: not played', { name });
      layer.bindTooltip(text, { sticky: true });
    }
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(container.current!);
    return () => {
      observer.disconnect();
      map.remove();
    };
  }, [areas, shade, countries, describe]);

  return <div ref={container} className="map coverage-map" />;
}
