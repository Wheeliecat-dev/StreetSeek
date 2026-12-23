/**
 * The dusk street on the menu, drawn in one-point perspective.
 * X is metres right of the camera, Y metres above the road, Z metres ahead.
 */
type Point = [x: number, y: number, z: number];

const SIZE = 800;
const HORIZON = 440;
const EYE = 1.7;
const WALL = 5.6;
const FAR = 70;

const project = ([x, y, z]: Point): string =>
  `${(SIZE / 2 + (430 * x) / z).toFixed(1)} ${(HORIZON - (430 * (y - EYE)) / z).toFixed(1)}`;
const shape = (points: Point[]): string => `M${points.map(project).join('L')}Z`;

/** A rectangle on the wall along one side of the street. */
const onWall = (x: number, z1: number, z2: number, y1: number, y2: number): string =>
  shape([[x, y1, z1], [x, y2, z1], [x, y2, z2], [x, y1, z2]]);
/** A strip lying on the road. */
const onRoad = (x1: number, x2: number, near = 1.5): string =>
  shape([[x1, 0, near], [x2, 0, near], [x2, 0, FAR], [x1, 0, FAR]]);

interface House {
  side: -1 | 1;
  from: number;
  to: number;
  height: number;
  wall: string;
  frame: string;
  tiled?: boolean;
}

const HOUSES: House[] = [
  { side: -1, from: 3, to: 5.6, height: 10, wall: '#40297b', frame: '#a48ce0' },
  { side: -1, from: 5.6, to: 10, height: 11, wall: '#a48ce0', frame: '#7c60c6', tiled: true },
  { side: -1, from: 10, to: 15, height: 8.5, wall: '#a48ce0', frame: '#7c60c6' },
  { side: -1, from: 15, to: 20, height: 11, wall: '#5cb5a5', frame: '#b99dff' },
  { side: -1, from: 20, to: 28, height: 8.5, wall: '#7c60c6', frame: '#cbb9f5' },
  { side: -1, from: 28, to: 40, height: 10, wall: '#c0adef', frame: '#7c60c6' },
  { side: -1, from: 40, to: FAR, height: 9, wall: '#6a4fb4', frame: '#a48ce0' },
  { side: 1, from: 3, to: 7.5, height: 11, wall: '#241149', frame: '#a48ce0' },
  { side: 1, from: 7.5, to: 12, height: 10.5, wall: '#7c60c6', frame: '#cbb9f5' },
  { side: 1, from: 12, to: 18, height: 8, wall: '#c0adef', frame: '#7c60c6' },
  { side: 1, from: 18, to: 24, height: 10, wall: '#40297b', frame: '#a48ce0' },
  { side: 1, from: 24, to: 32, height: 9, wall: '#5cb5a5', frame: '#b99dff' },
  { side: 1, from: 32, to: FAR, height: 9, wall: '#6a4fb4', frame: '#a48ce0' },
];

function tiles({ side, from, to, height }: House): string {
  const [w, h] = [0.22, 0.32];
  let path = '';
  for (let row = 0; 1 + row * h < height; row++) {
    for (let z = from + w + (row % 2) * w; z < to - w / 2; z += 2 * w) {
      const y = 1 + row * h;
      const x = side * WALL;
      path += shape([[x, y - h, z], [x, y, z - w], [x, y + h, z], [x, y, z + w]]);
    }
  }
  return path;
}

function Facade({ house, index }: { house: House; index: number }) {
  const { side, from, to, height, wall, frame } = house;
  const x = side * WALL;
  const columns = Math.max(2, Math.round((to - from) / 1.7));
  const step = (to - from) / columns;
  const openings = [];
  for (let floor = 0; floor * 3 + 3 < height; floor++) {
    for (let c = 0; c < columns; c++) {
      const near = from + step * (c + 0.28);
      const far = from + step * (c + 0.72);
      const door = floor === 0 && c % 3 === 1;
      const bottom = door ? 0.1 : floor * 3 + 1.1;
      const top = floor * 3 + 2.7;
      const lit = (index * 5 + floor * 7 + c * 3) % 5 < 2;
      openings.push(
        <g key={`${floor}-${c}`}>
          <path d={onWall(x, near - 0.1, far + 0.1, bottom - (door ? 0 : 0.1), top + 0.12)} fill={frame} />
          <path d={onWall(x, near, far, bottom, top)} fill={lit ? '#ffc145' : '#2f1b5c'} />
        </g>,
      );
    }
  }
  return (
    <g>
      <path d={onWall(x, from, to, 0, height)} fill={wall} />
      {house.tiled && <path d={tiles(house)} fill="#5d43a5" />}
      <path d={onWall(x, from, to, 0, 0.7)} fill="#2b1853" fillOpacity=".25" />
      {openings}
    </g>
  );
}

const BOLLARDS = [4.6, 7, 10.5, 15, 22];

export function StreetScene() {
  return (
    <svg className="scene" viewBox={`0 0 ${SIZE} ${SIZE}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width={SIZE} height={SIZE} fill="#5a3ea8" />
      <circle cx="520" cy="205" r="82" fill="#f5f1ff" />
      <path d="M250 440 410 345 470 370 560 440Z" fill="#452c85" />
      <rect y={HORIZON} width={SIZE} height={SIZE - HORIZON} fill="#331e60" />
      {([-1, 1] as const).map((side) => (
        <g key={side}>
          <path d={onRoad(side * 3.4, side * WALL)} fill="#4b3389" />
          <path d={onRoad(side * 3.2, side * 3.4)} fill="#a48ce0" />
          <path d={onRoad(side * 0.75, side * 0.87)} fill="#8f76d3" />
          <path d={onRoad(side * 1.9, side * 1.98)} fill="#8f76d3" />
        </g>
      ))}
      {HOUSES.map((house, i) => <Facade key={i} house={house} index={i} />).reverse()}
      {BOLLARDS.map((z) => [-1, 1].map((side) => {
        const scale = 430 / z;
        const x = SIZE / 2 + side * 3.9 * scale;
        const foot = HORIZON + EYE * scale;
        return (
          <g key={`${z}${side}`}>
            <rect x={x - 0.08 * scale} y={foot - scale} width={0.16 * scale} height={scale} rx={0.08 * scale} fill="#180b34" />
            <rect x={x - 0.08 * scale} y={foot - 0.82 * scale} width={0.16 * scale} height={0.12 * scale} fill="#cbb9f5" />
          </g>
        );
      }))}
      <g fill="none" stroke="#180b34">
        <path d="M400 0V350" strokeWidth="3" />
        <path d="M60 165Q400 195 740 165" strokeWidth="4" />
        <path d="M205 275Q400 292 595 275" strokeWidth="3" />
      </g>
      <g>
        <rect x="350" y="345" width="100" height="164" rx="12" fill="#ffc145" />
        <path d="M350 367v-10a12 12 0 0 1 12-12h76a12 12 0 0 1 12 12v10Z" fill="#c0adef" />
        {[357, 387, 417].map((x) => <rect key={x} x={x} y="376" width="26" height="52" rx="3" fill="#241149" />)}
        <circle cx="400" cy="458" r="12" fill="#c0adef" />
        <rect x="346" y="498" width="108" height="13" rx="3" fill="#180b34" />
      </g>
    </svg>
  );
}
