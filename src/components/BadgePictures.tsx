/**
 * One small picture per badge, drawn around 0,0 inside a circle with radius 21.
 * The first colour is the sky behind it.
 */
const INK = '#180b34';
const WHITE = '#f5f1ff';
const GOLD = '#ffc145';
const RED = '#ff6f6f';
const PINK = '#ff9ec4';
const GREEN = '#5cb5a5';
const DEEP = '#2f8075';
const BLUE = '#4f8df0';
const LILAC = '#cbb9f5';

const spread = (n: number) => Array.from({ length: n }, (_, i) => (i * 360) / n);
const stroke = (colour: string, width: number) => ({
  fill: 'none', stroke: colour, strokeWidth: width, strokeLinecap: 'round', strokeLinejoin: 'round',
}) as const;
const star = (r: number) => spread(10)
  .map((a, i) => `${((i % 2 ? r * 0.45 : r) * Math.sin(a * Math.PI / 180)).toFixed(2)} ${(-(i % 2 ? r * 0.45 : r) * Math.cos(a * Math.PI / 180)).toFixed(2)}`)
  .join('L');
const Star = ({ x = 0, y = 0, r, fill = GOLD }: { x?: number; y?: number; r: number; fill?: string }) => (
  <path d={`M${star(r)}Z`} transform={`translate(${x} ${y})`} fill={fill} />
);
const Ground = ({ fill, y = 9 }: { fill: string; y?: number }) => <path d={`M-24 ${y}Q0 ${y - 5} 24 ${y}V24H-24Z`} fill={fill} />;
const Pin = ({ x = 0, y = 0, size = 1, fill = GOLD }: { x?: number; y?: number; size?: number; fill?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M0 0C-3-6-9-9-9-16a9 9 0 0 1 18 0C9-9 3-6 0 0Z" fill={fill} /><circle cy="-16" r="3.6" fill={INK} />
  </g>
);
const Target = ({ x = 0, y = 0 }: { x?: number; y?: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r="14" fill={WHITE} /><circle r="10.5" fill={RED} /><circle r="7" fill={WHITE} /><circle r="3.5" fill={RED} />
  </g>
);
/** Its point is on 0,0. */
const Dart = ({ x = 0, y = 0 }: { x?: number; y?: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0 0 13-13" {...stroke(INK, 2.4)} /><path d="M10-10 11-17 17-20 16-16 20-17 17-11Z" fill={GOLD} />
  </g>
);

export const PICTURES: Record<string, [sky: string, picture: React.ReactNode]> = {
  'first-steps': ['#7cc7e8', <>
    <Ground fill={GREEN} y={10} />
    <path d="M-15-8h10q3 7 11 9 9 1 9 7v2h-30Z" fill={RED} /><path d="M-15 8h30v2q0 3-3 3h-24q-3 0-3-3Z" fill={WHITE} />
    <path d="M-2-3 1-6M2 0l3-3" {...stroke(WHITE, 2)} /><path d="M-15-8h10l1 3h-11Z" fill="#d94c5c" />
  </>],
  'world-traveller': ['#f2a65a', <>
    <path d="M-5-9v-4q0-2 2-2h6q2 0 2 2v4" {...stroke(INK, 2.6)} />
    <rect x="-15" y="-9" width="30" height="22" rx="4" fill="#8b62e8" /><path d="M-9-9v22M9-9v22" stroke="#5a3bb0" strokeWidth="2.6" />
    <circle cx="-1" cy="-1" r="4.5" fill={GOLD} /><rect x="1" y="4" width="7" height="5" rx="1" fill={RED} transform="rotate(-10 4 6)" /><path d="m-13 5 3.5 5h-7Z" fill={GREEN} />
  </>],
  'around-the-world': ['#33206b', <>
    <circle r="12.5" fill={BLUE} />
    <path d="M-10-7Q-6-13 0-12L2-7-4-3-5 2-9 1ZM3-1 9-4 12 1 9 8 5 6ZM-5 6 1 7-1 12-6 10Z" fill={GREEN} />
    <g className="badge-orbit"><ellipse rx="19" ry="6.5" transform="rotate(-24)" {...stroke(WHITE, 1.4)} strokeDasharray="2 3" />
      <path d="M12-13 20-10 18-7 14-8 13-4 10-5 11-9 8-11Z" fill={GOLD} /></g>
  </>],
  'european-explorer': ['#2f5fd0', <>
    {spread(12).map((a) => <g key={a} transform={`rotate(${a}) translate(0 -15.5) rotate(${-a})`}><Star r={3} /></g>)}
    <path d="M-7 9V-3l2-4 2 4v3h6v-3l2-4 2 4V9Z" fill={WHITE} /><path d="M-2 9V5a2 2 0 0 1 4 0v4Z" fill={INK} />
  </>],
  'hidden-gem': ['#4b318c', <>
    <path d="M-10-6-5-12H7l5 6L1 9Z" fill="#8fe3cb" /><path d="M-10-6h22L1 9Z" fill={GREEN} /><path d="M-3-6 1 9 5-6 1-12Z" fill="#c9f5ea" />
    <path d="M-24 8Q-10-3 1 5T24 5V24H-24Z" fill="#a0673a" /><path d="M-24 14Q-6 5 8 12T24 12V24H-24Z" fill="#7a4c2c" />
    <Star x={14} y={-13} r={3} fill={WHITE} />
  </>],
  'close-enough': ['#8fd3a8', <>
    <path d="M-24 4 24-10M-6 24 4-24" stroke={WHITE} strokeWidth="4.5" />
    <circle cx="8" cy="7" r="4" fill={RED} stroke={WHITE} strokeWidth="2" /><path d="M-5 8h7" {...stroke(INK, 2)} strokeDasharray="1 3.5" />
    <Pin x={-7} y={8} size={0.95} fill="#8b62e8" />
  </>],
  bullseye: ['#7cc7e8', <><Target x={-2} y={2} /><Dart x={-2} y={2} /></>],
  'dead-on': ['#3b1a5e', <>
    <circle r="13" {...stroke(GOLD, 2.6)} /><path d="M0-19v9M0 19v-9M-19 0h9M19 0h-9" {...stroke(GOLD, 2.6)} />
    <circle className="badge-blink" r="5" fill={RED} /><circle r="1.8" fill={WHITE} />
  </>],
  'perfect-round': ['#e0567a', <>
    <circle r="15" fill="#d9962a" /><circle r="12.5" fill={GOLD} /><circle r="10" {...stroke('#d9962a', 1.3)} />
    <path d="m-6 0 4.5 4.500L6.5-4.5" {...stroke(INK, 4)} />
  </>],
  'high-roller': ['#2f8075', <>
    <g transform="rotate(-14 -6 2)"><rect x="-15" y="-6" width="17" height="17" rx="4" fill={WHITE} />{[[-11, -2], [-2, -2], [-6.5, 2.5], [-11, 7], [-2, 7]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.7" fill={INK} />)}</g>
    <g transform="rotate(16 8 -4)"><rect x="1" y="-12" width="15" height="15" rx="4" fill={RED} />{[[4.5, -8.5], [8.5, -4.5], [12.5, -0.5]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.7" fill={WHITE} />)}</g>
  </>],
  perfectionist: ['#6b3fc4', <>
    <path d="M-16 9-18-8-8-1 0-13 8-1 18-8 16 9Z" fill={GOLD} /><rect x="-16" y="8" width="32" height="5" rx="2" fill="#d9962a" />
    {[[-18, -8], [0, -13], [18, -8]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.6" fill={PINK} />)}
    <circle cx="-8" cy="4" r="2" fill={RED} /><circle cx="8" cy="4" r="2" fill={RED} /><path d="M0 0 3 4 0 8-3 4Z" fill={BLUE} />
  </>],
  consistent: ['#f2a65a', <>
    <path d="M-6-14H6L12 13H-12Z" fill="#8a5230" /><path d="M-3.5-10h7L7 5H-7Z" fill="#ffe3b0" />
    <g className="badge-tick"><path d="M0 5 6-14" {...stroke(INK, 2)} /><circle cx="3.8" cy="-7" r="2.8" fill={RED} /></g><path d="M-13 13h26" {...stroke(INK, 3)} />
  </>],
  'ice-cold': ['#7cc7e8', <>
    <Ground fill={WHITE} y={12} /><circle cy="7" r="8.5" fill={WHITE} /><circle cy="-6" r="6.5" fill={WHITE} />
    <path d="M-7-11H7M-4-11v-6h8v6Z" stroke={INK} strokeWidth="2.5" fill={INK} strokeLinejoin="round" />
    <circle cx="-2.3" cy="-7" r="1" fill={INK} /><circle cx="2.3" cy="-7" r="1" fill={INK} /><path d="M0-5 6-3.5 0-3Z" fill="#f08a3c" />
    <path d="M-6 0Q0 3 6 0M4 1l2 6" {...stroke(RED, 2.8)} />
    {[[-15, -8], [14, -10], [16, 2], [-14, 4]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.4" fill={WHITE} />)}
  </>],
  'fast-guess': [GREEN, <>
    <path d="M0-13v-5M-3-18h6M10-9l3-3" {...stroke(INK, 3)} /><circle cy="2" r="14" fill={INK} /><circle cy="2" r="11" fill={WHITE} />
    <path d="M0 2V-9A11 11 0 0 1 11 2Z" fill={GOLD} /><path className="badge-hand" d="M0 2V-5" {...stroke(RED, 2.6)} /><circle cy="2" r="2" fill={INK} />
  </>],
  'quick-draw': ['#f08a3c', <>
    <circle cy="-3" r="14" fill={GOLD} /><path d="M-9 4C-11-8-6-14-2-10Q0-8 2-10C6-14 11-8 9 4Z" fill="#8a5230" />
    <path d="M-20 2Q-15 9 0 8T20 2Q19 14 0 14T-20 2Z" fill="#6b3f2a" /><path d="M-9.5 2Q0 7 9.5 2v3Q0 10-9.5 5Z" fill={INK} /><Star y={0} r={4} />
  </>],
  lightning: ['#33206b', <>
    <path d="M4-3-6 9h6l-4 11L9 5H3l4-8Z" fill={GOLD} /><path d="M-10 0a6 6 0 0 1-1-12 8 8 0 0 1 14-3 7.5 7.5 0 0 1 9 15Z" fill={LILAC} /><path d="M-10 0a6 6 0 0 1-5-4Q0 0 17-6A7.5 7.5 0 0 1 12 0Z" fill="#a48ce0" />
  </>],
  instinct: ['#8b62e8', <>
    {[-50, -25, 0, 25, 50].map((a) => <path key={a} d="M0-13v-5" transform={`rotate(${a})`} {...stroke(GOLD, 2.6)} />)}
    <path d="M-17 2Q0-15 17 2 0 19-17 2Z" fill={WHITE} /><circle cy="2" r="7" fill={DEEP} /><circle cy="2" r="3.6" fill={INK} /><circle cx="2" cy="0" r="1.5" fill={WHITE} />
  </>],
  'speed-demon': [GOLD, <>
    <path d="M-21-3h7M-22 3h6M-20 9h6" {...stroke(WHITE, 2.4)} />
    <path d="M-7-7Q-12-11-9-17-7-11 0-11ZM11-7Q16-11 13-17 11-11 4-11Z" fill={INK} /><circle cx="2" cy="1" r="12" fill="#e5484d" />
    <path d="M-6-4 0-1M10-4 4-1" {...stroke(INK, 2.2)} /><circle cx="-2.5" cy="1.5" r="1.9" fill={WHITE} /><circle cx="6.5" cy="1.5" r="1.9" fill={WHITE} /><path d="M-4 6q6 5 12 0-1 5-6 5t-6-5Z" fill={WHITE} />
  </>],
  'on-fire': ['#4b1f5e', <>
    <g className="badge-burn"><path d="M1-18C3-10 14-6 14 4a14 13.5 0 0 1-28 0C-14-3-10-5-9-11-5-9-4-7-4-4 0-7 2-12 1-18Z" fill="#f0643c" />
      <path d="M1-6C2-1 9 1 9 7a9 8.5 0 0 1-18 0C-9 3-6 1-5-2-3-1-2 0-2 2 0 0 1-3 1-6Z" fill={GOLD} /></g>
    <circle cx="-3.3" cy="7" r="1.5" fill={INK} /><circle cx="3.3" cy="7" r="1.5" fill={INK} /><path d="M-2.5 11q2.5 2 5 0" {...stroke(INK, 1.6)} />
  </>],
  'continental-drift': [BLUE, <>
    <path d="M-18-6-8-13-2-10-5-3-1 3-6 11-15 8Z" fill={GREEN} /><path d="M6-12 15-9 19 1 12 11 4 8 8 2 3-3Z" fill={GOLD} />
    <path d="M-10-1h-6m3-3-3 3 3 3M10-1h6m-3-3 3 3-3 3" {...stroke(INK, 2)} /><path d="M-5 16q2.5-2 5 0t5 0M-3-17q2.5-2 5 0t5 0" {...stroke(WHITE, 1.8)} />
  </>],
  'inner-circle': [DEEP, <>
    <circle r="17" fill={GREEN} /><circle r="12" fill="#8fe3cb" /><circle r="16.5" {...stroke(WHITE, 1.6)} strokeDasharray="3 4" />
    <Pin x={-6} y={0} size={0.6} fill={RED} /><Pin x={6} y={2} size={0.6} fill="#8b62e8" /><Pin x={0} y={11} size={0.7} />
  </>],
  'locked-in': ['#e0567a', <>
    <path d="M-7-1v-6a7 7 0 0 1 14 0v6" {...stroke(LILAC, 4)} /><rect x="-12" y="-2" width="24" height="18" rx="5" fill={GOLD} /><path d="M-12 9h24v2q0 5-5 5H-7q-5 0-5-5Z" fill="#d9962a" />
    <circle cy="5" r="3" fill={INK} /><path d="M0 6v5" {...stroke(INK, 2.8)} />
  </>],
  'daily-dedication': ['#7cc7e8', <>
    <rect x="-14" y="-12" width="28" height="26" rx="4" fill={WHITE} /><path d="M-14-4v-4q0-4 4-4h20q4 0 4 4v4Z" fill="#e0567a" /><path d="M-7-15v6M7-15v6" {...stroke(INK, 2.8)} />
    {[-9, -3, 3, 9].map((x) => <circle key={x} cx={x} cy="0" r="1.8" fill={LILAC} />)}<path d="m-6 7 4 4 8-8" {...stroke(DEEP, 3.6)} />
  </>],
  'europe-specialist': ['#f7b7a3', <>
    <circle cx="11" cy="-9" r="5" fill={WHITE} /><Ground fill={GREEN} y={14} />
    <path d="M-1.5-18h3L4-3 11 15H6Q0 4-6 15h-5L-4-3Z" fill="#6b3f8f" /><path d="M-6-3H6M-8.5 6h17" {...stroke('#4b2468', 2.6)} />
  </>],
  'asia-expert': ['#ff9ec4', <>
    <circle cy="-2" r="13" fill={WHITE} opacity=".55" /><Ground fill="#c9608e" y={14} />
    <path d="M-9 15V-6M9 15V-6" stroke="#d9363e" strokeWidth="4" /><path d="M-11 1h22" stroke="#d9363e" strokeWidth="3" /><path d="M-17-14Q0-9 17-14L15-7Q0-4-15-7Z" fill="#a8232c" /><path d="M-1.5-6h3v7h-3Z" fill={GOLD} />
  </>],
  'american-expert': ['#f7a660', <>
    <path d="M-24 8V-3h9l2-5h9l2 9 4 3v5Z" fill="#c4553f" /><circle cx="13" cy="-11" r="4.5" fill="#ffe3b0" /><Ground fill="#e08a45" y={11} />
    <path d="M5 16V-9M5 6h-6q-2 0-2-2V-1M5 3h5q2 0 2-2V-5" {...stroke(DEEP, 5)} />
  </>],
  'africa-specialist': ['#f0643c', <>
    <circle cx="-3" cy="3" r="12" fill={GOLD} /><Ground fill="#5b2c1a" y={11} />
    <path d="M6 12Q7 2 4-5M6 3 12-5M5 0-2-6" {...stroke(INK, 2.4)} /><path d="M-9-5Q-8-12 2-11 8-16 14-11 21-10 19-4 12-7 5-5T-9-5Z" fill={DEEP} />
  </>],
  'oceania-expert': ['#7cc7e8', <>
    <circle cx="-12" cy="-11" r="4.5" fill={GOLD} />
    <path d="M-16 7Q-14-5-6-8-2-2-4 7ZM-7 7Q-4-11 6-15 11-5 6 7ZM4 7Q8-3 16-6 18 1 15 7Z" fill={WHITE} /><path d="M-4 7Q-2-2-6-8-5 0-7 7ZM6 7Q11-5 6-15 6-3 2 7Z" fill={LILAC} />
    <rect x="-18" y="6" width="36" height="4" fill="#c99a5b" /><path d="M-24 10H24V24H-24Z" fill={BLUE} /><path d="M-12 14q3-2 6 0t6 0 6 0 6 0" {...stroke(WHITE, 1.6)} />
  </>],
  'country-master': ['#8b62e8', <>
    <path d="M-23 16-2-10 19 16Z" fill="#4b318c" /><path d="M-10 0-2-10 6 0 2-1-2 3-6-1Z" fill={WHITE} /><path d="M4 16 14 3 26 16Z" fill="#6b4ec0" />
    <path d="M-2-9V-19" {...stroke(INK, 2)} /><path className="badge-flag" d="M-1-19 11-16-1-12Z" fill={GOLD} />
  </>],
  'lost-tourist': [GREEN, <>
    <Ground fill={DEEP} y={12} /><path d="M0 16V-15" {...stroke('#6b3f2a', 3.5)} />
    <path d="M-2-14h13l4 4-4 4H-2Z" fill={GOLD} /><path d="M3-4H-11l-4 4 4 4H3Z" fill={PINK} /><path d="M-2 6 9 4l4 3-3 4L-1 13Z" fill={WHITE} transform="rotate(4)" />
    <path d="M-12-12a2.8 2.8 0 1 1 3.8 2.600q-1.2.6-1.2 2M-9.4-4.500v.1" {...stroke(INK, 2)} />
  </>],
  'wrong-continent': ['#f9c86b', <>
    <circle cx="13" cy="-12" r="4.5" fill={RED} /><Ground fill="#e8a24a" y={12} /><path d="M-14 15V1M-14 9h-3V5M-14 7h4V3" {...stroke(DEEP, 3.4)} />
    <ellipse cx="3" cy="3" rx="9" ry="12" fill={INK} /><ellipse cx="3" cy="6" rx="6" ry="8" fill={WHITE} /><circle cx="3" cy="-7" r="7" fill={INK} /><path d="M-1-6a4 4 0 0 1 8 0q0 4-4 4t-4-4Z" fill={WHITE} />
    <circle cx="1.2" cy="-7" r="1.1" fill={INK} /><circle cx="4.8" cy="-7" r="1.1" fill={INK} /><path d="M1-5h4l-2 3ZM-3 14h5M4 14h5" fill="#f08a3c" stroke="#f08a3c" strokeWidth="2" strokeLinecap="round" />
  </>],
  'panic-guess': ['#ff9ec4', <>
    <circle r="15" fill={GOLD} /><circle cx="-5.5" cy="-3" r="4.5" fill={WHITE} /><circle cx="5.5" cy="-3" r="4.5" fill={WHITE} /><circle cx="-5" cy="-2.5" r="1.5" fill={INK} /><circle cx="5" cy="-2.5" r="1.5" fill={INK} />
    <path d="M-7 8q2.3-4 4.6 0t4.7 0 4.7 0" {...stroke(INK, 2.2)} /><path d="M14-14q4 6 0 7-4-1 0-7Z" fill={BLUE} /><path d="M-9-11l4-1M9-11 5-12" {...stroke(INK, 1.8)} />
  </>],
  'lucky-shot': ['#ffe3b0', <>
    <path d="M1 2Q3 11 9 16" {...stroke(DEEP, 3)} />
    {[0, 90, 180, 270].map((a) => <path key={a} d="M0 1C-11-4-9-15-3.5-14Q-1-13.5 0-11 1-13.5 3.5-14C9-15 11-4 0 1Z" transform={`translate(0 -1) rotate(${a + 45})`} fill={a % 180 ? GREEN : '#3f9c8c'} />)}
  </>],
  'almost-there': ['#f2a65a', <><Target x={-5} y={3} /><Dart x={9} y={1} /><path d="M9 1h0" {...stroke(INK, 4)} /></>],
  'home-sweet-home': ['#8fd3f0', <>
    <Ground fill={GREEN} y={12} /><path d="M7-13h5v9H7Z" fill="#a8455a" /><rect x="-11" y="-3" width="22" height="17" rx="1.5" fill={WHITE} /><path d="M-16-1 0-15 16-1Z" fill="#e0567a" stroke="#e0567a" strokeWidth="2.5" strokeLinejoin="round" />
    <path d="M0 10C-9 4-5-2 0 2 5-2 9 4 0 10Z" fill={RED} />
  </>],
};
