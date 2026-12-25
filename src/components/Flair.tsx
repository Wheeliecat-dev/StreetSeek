import { LANGUAGE } from '../lib/language';
import { useEffect, useState } from 'react';
import '../flair.css';

/** A number that runs up from zero when it appears. */
export function CountUp({ to, ms = 700 }: { to: number; ms?: number }) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setValue(to);
      return;
    }
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const t = Math.min(1, Math.max(0, now - start) / ms);
      setValue(Math.round(to * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [to, ms]);
  return <>{value.toLocaleString(LANGUAGE)}</>;
}

const COLOURS = ['var(--lamp)', 'var(--mint)', 'var(--orchid)', '#ff9ec4', 'var(--mist)'];
const PIECES = Array.from({ length: 44 }, (_, i) => {
  // Spread evenly but not in a visible pattern.
  const share = (i * 0.618) % 1;
  return {
    left: `${share * 100}%`,
    background: COLOURS[i % COLOURS.length],
    borderRadius: i % 3 ? '2px' : '50%',
    animationDelay: `${((i * 0.37) % 1) * 0.7}s`,
    animationDuration: `${2 + ((i * 0.73) % 1) * 1.4}s`,
    '--drift': `${((i * 0.29) % 1) * 160 - 80}px`,
  } as React.CSSProperties;
});

/** One shower of confetti over the screen, for a good result. */
export function Confetti() {
  return <div className="confetti" aria-hidden="true">{PIECES.map((style, i) => <i key={i} style={style} />)}</div>;
}

/** The tram from the home screen, riding along the bottom of its container. */
export function TramRide() {
  return (
    <div className="tram-ride" aria-hidden="true">
      <svg viewBox="-70 -78 140 84"><Tram /></svg>
    </div>
  );
}

/** The tram itself, standing on 0,0. */
export function Tram() {
  const dark = '#180b34';
  return (
    <>
      <path d="M-6-60 8-68-4-76" fill="none" stroke={dark} strokeWidth="3" />
      <rect x="-66" y="-56" width="132" height="48" rx="10" fill="#ffc145" />
      <path d="M-66-44v-6a10 10 0 0 1 10-10H56a10 10 0 0 1 10 10v6Z" fill="#f5f1ff" />
      {[-57, -31, -5, 21].map((x) => <rect key={x} x={x} y="-40" width="21" height="17" rx="3" fill="#241149" />)}
      <path d="M47-40h12a5 5 0 0 1 5 5v12H47Z" fill="#b8f0e2" />
      {[-47, -21, 31].map((x) => <circle key={x} cx={x} cy="-28" r="5" fill="#cbb9f5" />)}
      <path d="M-66-16H66" stroke="#e0567a" strokeWidth="4" />
      <circle cx="63" cy="-13" r="4" fill="#fff" />
      {[-40, 40].map((x) => (
        <g key={x} transform={`translate(${x} -4)`}>
          <g className="wheel"><circle r="9" fill={dark} /><path d="M-6 0H6M0-6V6" stroke="#a48ce0" strokeWidth="2.5" /></g>
        </g>
      ))}
    </>
  );
}
