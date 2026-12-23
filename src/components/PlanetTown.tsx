/**
 * The little town on top of the globe. The globe's centre is 0,0 and its radius
 * is 500, so everything stands on the ground after a turn around the centre.
 */
const R = 500;
const DARK = '#180b34';
const PANE = '#2f1b5c';
const LAMP = '#ffc145';

type Roof = 'gable' | 'steps' | 'flat' | 'dome';
interface House { angle: number; width: number; height: number; wall: string; trim: string; roof: Roof }

const HOUSES: House[] = [
  { angle: -31, width: 46, height: 62, wall: '#7c60c6', trim: '#cbb9f5', roof: 'gable' },
  { angle: -25.4, width: 48, height: 92, wall: '#a48ce0', trim: '#7c60c6', roof: 'steps' },
  { angle: -19.6, width: 52, height: 118, wall: '#5a3ea8', trim: '#a48ce0', roof: 'gable' },
  { angle: -13.6, width: 50, height: 88, wall: '#5cb5a5', trim: '#d5f5ec', roof: 'flat' },
  { angle: -7.6, width: 54, height: 138, wall: '#c0adef', trim: '#7c60c6', roof: 'steps' },
  { angle: 7.4, width: 52, height: 112, wall: '#6a4fb4', trim: '#cbb9f5', roof: 'dome' },
  { angle: 13.4, width: 50, height: 84, wall: '#c0adef', trim: '#7c60c6', roof: 'gable' },
  { angle: 19.4, width: 52, height: 124, wall: '#7c60c6', trim: '#cbb9f5', roof: 'flat' },
  { angle: 25.2, width: 46, height: 74, wall: '#5cb5a5', trim: '#d5f5ec', roof: 'gable' },
];

const on = (angle: number, height = 0) => `rotate(${angle}) translate(0 ${-R - height})`;

function roofOf({ roof, width, height }: House): string {
  const [w, h] = [width / 2, -height];
  if (roof === 'gable') return `M${-w - 4} ${h}L0 ${h - 32}L${w + 4} ${h}Z`;
  if (roof === 'steps') return `M${-w} ${h}v-9h9v-9h9v-9h${width - 36}v9h9v9h9v9Z`;
  if (roof === 'dome') return `M${-w} ${h}a${w} ${w * 0.9} 0 0 1 ${width} 0Z`;
  return `M${-w - 4} ${h}v-8h${width + 8}v8Z`;
}

function HouseShape({ house, index }: { house: House; index: number }) {
  const { angle, width, height, wall, trim } = house;
  const windows = [];
  for (let floor = 0; floor * 26 + 46 < height; floor++) {
    for (const side of [-1, 1]) {
      const n = index * 5 + floor * 3 + side;
      windows.push(
        <rect
          key={`${floor}${side}`} x={side * width * 0.23 - 6} y={-floor * 26 - 50} width="12" height="16" rx="1.5"
          fill={n % 3 === 0 ? PANE : LAMP} stroke={trim} strokeWidth="2.5"
          className={n % 4 === 1 ? 'flicker' : undefined} style={{ animationDelay: `${-(n * 1.7) % 9}s` }}
        />,
      );
    }
  }
  return (
    <g transform={on(angle)}>
      <rect x={-width / 2} y={-height} width={width} height={height + 8} fill={wall} />
      <path d={roofOf(house)} fill={trim} />
      {windows}
      <path d="M-7 4v-20a7 7 0 0 1 14 0v20Z" fill={DARK} />
    </g>
  );
}

const TREES = [-68, -60, -55, -36, 30, 47, 53, 62, 70];
const LAMPS = [-28.4, -10.6, 10.4, 22.4];

export function PlanetTown() {
  return (
    <svg className="town" viewBox="-650 -700 1300 1300" aria-hidden="true">
      <defs>
        <linearGradient id="beam"><stop stopColor="#fff3cf" stopOpacity=".75" /><stop offset="1" stopColor="#fff3cf" stopOpacity="0" /></linearGradient>
      </defs>

      <g className="balloon">
        <path d="M-250 -520c-36-34-52-54-52-82a52 52 0 0 1 104 0c0 28-16 48-52 82Z" fill={LAMP} />
        <path d="M-250 -520c-15-34-22-54-22-82s9-52 22-52 22 24 22 52-7 48-22 82Z" fill="#f5f1ff" />
        <path d="M-259 -528l3 24M-241 -528l-3 24" stroke="#cbb9f5" strokeWidth="2" />
        <rect x="-260" y="-505" width="20" height="15" rx="3" fill="#8a5a3c" />
      </g>

      {TREES.map((angle, i) => (
        <g key={angle} transform={on(angle)}>
          <g className="tree" style={{ animationDelay: `${-i * 0.7}s` }}>
            <rect x="-3" y="-20" width="6" height="26" fill="#24114a" />
            {i % 2
              ? <circle cy="-34" r="19" fill="#3f9384" />
              : <path d="M0-68 17-32h-7l12 20h-44l12-20h-7Z" fill="#2f8075" />}
          </g>
        </g>
      ))}

      <g transform={on(-44)}>
        <path d="M-20 6-13-74h26L20 6Z" fill="#f5f1ff" />
        <path d="M-16-72a16 17 0 0 1 32 0Z" fill="#7c60c6" />
        <path d="M-6 6v-20a6 6 0 0 1 12 0v20Z" fill={DARK} />
        <circle cy="-48" r="5" fill={LAMP} />
        <g transform="translate(0 -76)">
          <g className="sails">
            {[0, 90, 180, 270].map((a) => (
              <g key={a} transform={`rotate(${a})`}>
                <path d="M0 0V-58" stroke={DARK} strokeWidth="4" />
                <path d="M2-56h13v40H2Z" fill="#cbb9f5" stroke={DARK} strokeWidth="1.5" />
              </g>
            ))}
          </g>
          <circle r="5" fill={DARK} />
        </g>
      </g>

      <g transform={on(38)}>
        <g transform="translate(0 -102)"><g className="beam"><path d="M0-3 210-34v68L0 3Z" fill="url(#beam)" /></g></g>
        <path d="M-16 6-10-90h20L16 6Z" fill="#f5f1ff" />
        <path d="M-14.600-20h29.200l1.700 22h-32.600ZM-12-60h24l1.300 20h-26.600Z" fill="#e0567a" />
        <rect x="-13" y="-94" width="26" height="6" rx="2" fill={DARK} />
        <rect x="-8" y="-110" width="16" height="17" fill={LAMP} />
        <path d="M-12-109 0-124l12 15Z" fill="#e0567a" />
      </g>

      {HOUSES.map((house, i) => <HouseShape key={house.angle} house={house} index={i} />)}

      <circle r={R} fill="none" stroke="#24114a" strokeWidth="9" />
      <circle r={R + 5} fill="none" stroke="#a48ce0" strokeWidth="2" />
      <path d={`M${-R * 0.72 - 40} ${-R * 0.72 - 40}A${R + 80} ${R + 80} 0 0 1 ${R * 0.72 + 40} ${-R * 0.72 - 40}`} fill="none" stroke={DARK} strokeWidth="2" />
      {LAMPS.map((angle) => (
        <g key={angle} transform={on(angle)}>
          <circle cy="-60" r="19" fill={LAMP} opacity=".22" className="glow" />
          <path d="M0 2v-56" stroke={DARK} strokeWidth="4" />
          <circle cy="-59" r="7" fill="#fff3cf" />
        </g>
      ))}

      <g className="tram">
        <g transform={`translate(0 ${-R - 5})`}>
          <path d="M-6-60 8-68-4-76" fill="none" stroke={DARK} strokeWidth="3" />
          <rect x="-66" y="-56" width="132" height="48" rx="10" fill={LAMP} />
          <path d="M-66-44v-6a10 10 0 0 1 10-10H56a10 10 0 0 1 10 10v6Z" fill="#f5f1ff" />
          {[-57, -31, -5, 21].map((x) => <rect key={x} x={x} y="-40" width="21" height="17" rx="3" fill="#241149" />)}
          <path d="M47-40h12a5 5 0 0 1 5 5v12H47Z" fill="#b8f0e2" />
          {[-47, -21, 31].map((x) => <circle key={x} cx={x} cy="-28" r="5" fill="#cbb9f5" />)}
          <path d="M-66-16H66" stroke="#e0567a" strokeWidth="4" />
          <circle cx="63" cy="-13" r="4" fill="#fff" />
          {[-40, 40].map((x) => (
            <g key={x} transform={`translate(${x} -4)`}>
              <g className="wheel"><circle r="9" fill={DARK} /><path d="M-6 0H6M0-6V6" stroke="#a48ce0" strokeWidth="2.500" /></g>
            </g>
          ))}
        </g>
      </g>
    </svg>
  );
}
