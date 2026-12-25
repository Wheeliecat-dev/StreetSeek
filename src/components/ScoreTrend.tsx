import { useId, useState } from 'react';
import { t } from '../lib/language';

export interface TrendPoint {
  label: string;
  value: number;
}

const W = 720;
const H = 220;
const PAD = { left: 84, right: 16, top: 16, bottom: 28 };

/** A single line over time with a readout under the pointer. */
export function ScoreTrend({ points, max, format }: { points: TrendPoint[]; max: number; format: (v: number) => string }) {
  const [active, setActive] = useState<number | null>(null);
  const x = (i: number) => PAD.left + (points.length > 1 ? i / (points.length - 1) : 0.5) * (W - PAD.left - PAD.right);
  const y = (v: number) => H - PAD.bottom - (v / max) * (H - PAD.top - PAD.bottom);
  const fill = useId();
  const line = points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ');
  const best = points.reduce((top, p, i) => (p.value > points[top].value ? i : top), 0);
  const shown = active ?? points.length - 1;
  const point = points[shown];

  const seek = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const share = ((e.clientX - box.left) / box.width * W - PAD.left) / (W - PAD.left - PAD.right);
    setActive(Math.max(0, Math.min(points.length - 1, Math.round(share * (points.length - 1)))));
  };

  return (
    <figure className="trend">
      <figcaption><b>{format(point.value)}</b> <span className="dim">{point.label}</span></figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`} role="img" tabIndex={0}
        aria-label={t('Line chart, {points} points, latest {value}', { points: points.length, value: format(points.at(-1)!.value) })}
        onPointerMove={seek} onPointerLeave={() => setActive(null)} onBlur={() => setActive(null)}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
          e.preventDefault();
          setActive(Math.max(0, Math.min(points.length - 1, shown + (e.key === 'ArrowLeft' ? -1 : 1))));
        }}
      >
        {[0, 0.5, 1].map((share) => (
          <g key={share}>
            <line className="trend-grid" x1={PAD.left} x2={W - PAD.right} y1={y(max * share)} y2={y(max * share)} />
            <text x={PAD.left - 10} y={y(max * share) + 4} textAnchor="end">{format(max * share)}</text>
          </g>
        ))}
        {points.length > 1 && <text x={PAD.left} y={H - 6}>{points[0].label}</text>}
        <text x={W - PAD.right} y={H - 6} textAnchor="end">{points.at(-1)!.label}</text>
        {active !== null && <line className="trend-cursor" x1={x(shown)} x2={x(shown)} y1={PAD.top} y2={H - PAD.bottom} />}
        <linearGradient id={fill} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#ffc145" stopOpacity=".38" /><stop offset="1" stopColor="#ffc145" stopOpacity="0" /></linearGradient>
        {points.length > 1 && <polygon className="trend-area" fill={`url(#${fill})`} points={`${x(0)},${y(0)} ${line} ${x(points.length - 1)},${y(0)}`} />}
        <polyline className="trend-line" pathLength={1} points={line} />
        {/* A flag on the best game. */}
        {points.length > 1 && (
          <g className="trend-flag" transform={`translate(${x(best)} ${y(points[best].value)})`}>
            <path d="M0 0V-24" /><path d={best > points.length / 2 ? 'M0-25-18-19 0-13Z' : 'M0-25 18-19 0-13Z'} />
          </g>
        )}
        <circle className="trend-dot" cx={x(shown)} cy={y(point.value)} r="5" />
      </svg>
    </figure>
  );
}
