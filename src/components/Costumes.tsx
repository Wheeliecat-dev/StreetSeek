import type { ReactNode } from 'react';

/**
 * The clothes and hats that are earned in Pixel Cities, by the names in PARTS.
 * They are drawn on the figure of CharacterArt: the head ends at y -56, the
 * trunk runs from there to -17, and the shoes start at -10.
 */
const WHITE = '#f8f5ff';
const RED = '#d3283c';
const GOLD = '#ffc145';
const DARK = '#2b2733';

const TRUNK = 'M-16-62H16Q23-60 24-46V-17H-24V-46Q-23-60-16-62Z';
const ROBE = 'M-16-62H16Q23-60 24-46L27-8Q0-4-27-8L-24-46Q-23-60-16-62Z';
const BELL = 'M-15-62H15L33-11Q0-3-33-11Z';

interface GarmentProps {
  id: string;
  fill: string;
  shape?: string;
  sleeve?: string;
  cuff?: string;
  /** How thick the sleeves are. */
  wide?: number;
  /** Drawn on the cloth, and cut off at its edges. */
  children?: ReactNode;
}

function Garment({ id, fill, shape = TRUNK, sleeve = fill, cuff, wide = 12, children }: GarmentProps) {
  return (
    <>
      <g stroke={sleeve} strokeWidth={wide} strokeLinecap="round" fill="none"><path d="M-20-52-29-37" /><path className="character-arm" d="M20-52 29-37" /></g>
      {cuff && <g stroke={cuff} strokeWidth={wide + 0.6} fill="none"><path d="M-26.500-41-29.500-36" /><path className="character-arm" d="M26.500-41 29.500-36" /></g>}
      <path d={shape} fill={fill} />
      <clipPath id={`${id}costume`}><path d={shape} /></clipPath>
      <g clipPath={`url(#${id}costume)`}>
        {children}
        <path d="M10-64H40V0H18Q20-36 10-64Z" fill="#180b34" opacity=".1" />
      </g>
    </>
  );
}

/** The same thing at several places. */
const at = (places: number[][], draw: (i: number) => ReactNode) =>
  places.map(([x, y, turn = 0], i) => <g key={i} transform={`translate(${x} ${y}) rotate(${turn})`}>{draw(i)}</g>);

const flower = (petal: string, heart = GOLD, r = 2.2) => (
  <>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cy={-r} r={r} fill={petal} transform={`rotate(${a})`} />)}<circle r={r * 0.8} fill={heart} /></>
);
const buttons = (ys: number[], fill = GOLD, r = 1.8) => ys.map((y) => <circle key={y} cy={y} r={r} fill={fill} />);

interface Look { colour: string; skin: string; id: string }
interface Costume {
  /** The colour of the legs. Without it they are bare. */
  legs?: string;
  /** Whether the player's own colour shows in it. */
  coloured?: boolean;
  draw: (look: Look) => ReactNode;
}

export const COSTUMES: Partial<Record<string, Costume>> = {
  'Flamenco dress': {
    coloured: true,
    draw: ({ colour, id }) => (
      <Garment id={id} fill={colour} shape={BELL} cuff={colour === WHITE || colour === '#f5f1ff' ? RED : '#f5f1ff'}>
        <g fill={colour === '#f5f1ff' ? RED : '#f5f1ff'}>
          {at([[-8, -50], [8, -50], [0, -43], [-10, -37], [10, -37], [0, -31], [-13, -25], [13, -25], [-5, -18], [6, -18], [-21, -14], [21, -14]], () => <circle r="2" />)}
        </g>
        <path d="M-30-27q5 5 10 0t10 0 10 0 10 0 10 0 10 0M-36-17q6 5 12 0t12 0 12 0 12 0 12 0 12 0" fill="none" stroke="#180b34" strokeOpacity=".4" strokeWidth="2.500" />
      </Garment>
    ),
  },
  'Guard’s tunic': {
    legs: '#25233f',
    draw: ({ id }) => (
      <Garment id={id} fill={RED} cuff="#25233f">
        <path d="M-14-64H14V-53Q0-49-14-53Z" fill="#25233f" />
        {buttons([-46, -40, -34, -21])}
        <path d="M-26-31H26V-25H-26Z" fill={WHITE} /><path d="M-4-32H4V-24H-4Z" fill={GOLD} />
      </Garment>
    ),
  },
  Lederhosen: {
    draw: ({ id }) => (
      <>
        <path d="M-20-26H20V-12H3V-17H-3V-12H-20Z" fill="#7a4a28" />
        <Garment id={id} fill={WHITE}>
          <path d="M-24-52H24M-24-44H24M-24-36H24M-16-62V-17M-6-62V-17M6-62V-17M16-62V-17" stroke={RED} strokeOpacity=".3" strokeWidth="1.500" />
          <path d="M-26-30H26V-10H-26ZM-17-64H-10V-28H-17ZM10-64H17V-28H10ZM-12-45H12V-37H-12Z" fill="#7a4a28" />
          <path d="M-9-23V-17M9-23V-17M-9-23H9" stroke="#d8b06a" strokeWidth="1.600" fill="none" />
          <g transform="translate(0 -41)">{flower(WHITE, GOLD, 1.5)}</g>
        </Garment>
      </>
    ),
  },
  'Edelweiss shirt': {
    legs: '#4a4038',
    draw: ({ id }) => (
      <Garment id={id} fill="#6fa3dc">
        {at([[-15, -47], [15, -47], [-9, -36], [9, -36], [-18, -30], [18, -30], [-10, -22], [10, -22]], () => flower(WHITE, GOLD, 1.9))}
        <path d="M0-56V-17" stroke="#4778b4" strokeWidth="1.500" />{buttons([-46, -36, -26], WHITE, 1.5)}
        <path d="M-14-60-2-54-8-46ZM14-60 2-54 8-46Z" fill="#8bb8e8" />
      </Garment>
    ),
  },
  'Kalocsa vest': {
    legs: DARK,
    draw: ({ id }) => (
      <Garment id={id} fill={WHITE} cuff={RED}>
        <path d="M-26-10V-64H-11Q-10-40-3-17V-10ZM26-10V-64H11Q10-40 3-17V-10Z" fill={DARK} />
        {at([[-17, -45], [17, -45], [-12, -25], [12, -25]], (i) => flower(i % 3 ? '#ff9ec4' : '#f0414f', GOLD, 2.6))}
        {at([[-16, -35], [16, -35], [-20, -23], [20, -23]], (i) => flower(i % 3 ? '#5b8ff0' : '#b77ae8', WHITE, 1.7))}
        <path d="M-20-39l4 2M20-39l-4 2M-20-30l5 1M20-30l-5 1" stroke="#48b465" strokeWidth="2" strokeLinecap="round" />
      </Garment>
    ),
  },
  Vyshyvanka: {
    legs: '#33406f',
    draw: ({ id }) => (
      <Garment id={id} fill={WHITE} cuff={RED}>
        {/* The embroidered front, with the slit at the neck. */}
        <path d="M-9-64V-27H9V-64" fill={WHITE} stroke={RED} strokeWidth="2" />
        {at([[-4.8, -51], [4.8, -51], [-4.8, -43], [4.8, -43], [-4.8, -35], [4.8, -35]], () => <><path d="M0-3.800 3.300 0 0 3.800-3.300 0Z" fill={RED} /><path d="M0-1.300 1.200 0 0 1.300-1.200 0Z" fill={DARK} /></>)}
        <path d="M0-58V-31" stroke={DARK} strokeWidth="1" />
        <path d="M-15-57Q0-49 15-57" fill="none" stroke={RED} strokeWidth="3" />
        <path d="M-26-24H26" stroke={RED} strokeWidth="1.300" />
        {at([-20, -12, -4, 4, 12, 20].map((x) => [x, -20.2]), (i) => <path d="M0-2.800 3 0 0 2.800-3 0Z" fill={i % 2 ? DARK : RED} />)}
        <path d="M-1-54-4-46M1-54 4-46" stroke={RED} strokeWidth="1.500" strokeLinecap="round" />
      </Garment>
    ),
  },
  'Setesdal sweater': {
    legs: '#4a5a9e',
    draw: ({ id }) => (
      <Garment id={id} fill={DARK} cuff={RED}>
        <path d="M-9-64H9V-44H-9Z" fill={RED} /><path d="M-9-62V-44H9V-62" fill="none" stroke="#48b465" strokeWidth="2" />
        {buttons([-52, -47], '#d9dce8', 2)}
        <path d="M-26-41l4-4 4 4 4-4 4 4 4-4 3 3 3-3 3 3 4-4 4 4 4-4 4 4 4-4" transform="translate(0 4)" fill="none" stroke={WHITE} strokeWidth="2" />
        <g fill={WHITE}>{[-32, -26, -20].flatMap((y, row) => [-21, -14, -7, 0, 7, 14, 21].map((x) => <rect key={`${x} ${y}`} x={x - 1 + (row % 2) * 3.5} y={y} width="2.200" height="2.200" />))}</g>
      </Garment>
    ),
  },
  Cravat: {
    legs: '#33304a',
    draw: ({ id }) => (
      <>
        <Garment id={id} fill={WHITE}>
          <path d="M-26-10V-64H-15L0-31 15-64H26V-10Z" fill="#33304a" />{buttons([-27, -21])}
        </Garment>
        <path d="M-3-51-9-33-1-30 1-48ZM2-51 9-35 3-31-1-48Z" fill={RED} /><path d="M-14-58Q0-50 14-58V-53Q0-46-14-53Z" fill={RED} /><rect x="-4.500" y="-55" width="9" height="7" rx="3" fill="#a81c30" />
      </>
    ),
  },
  Fustanella: {
    legs: WHITE,
    draw: ({ id }) => (
      <>
        <path d="M-20-36H20L34-14Q0-7-34-14Z" fill={WHITE} />
        <path d="M-15-34-23-12M-9-34-14-11M-3-34-5-10M3-34 5-10M9-34 14-11M15-34 23-12" stroke="#c9c2dd" strokeWidth="1.800" />
        <Garment id={id} fill={WHITE} shape="M-16-62H16Q23-60 24-46L22-33H-22L-24-46Q-23-60-16-62Z" wide={15}>
          <path d="M-26-30V-64H-9L-7-30ZM26-30V-64H9L7-30Z" fill="#8f1f33" /><path d="M-9-62-7-32M9-62 7-32M-19-52q5 3 0 8M19-52q-5 3 0 8" fill="none" stroke={GOLD} strokeWidth="2" />
          <path d="M-26-38H26V-30H-26Z" fill="#2f4f9c" />
        </Garment>
      </>
    ),
  },
  Chokha: {
    legs: DARK,
    draw: ({ id }) => (
      <Garment id={id} fill="#7b2238" shape={ROBE} cuff="#591528">
        <path d="M-9-64H9L0-34Z" fill={DARK} /><path d="M0-28V0" stroke="#591528" strokeWidth="2" />
        {/* The row of cartridge holders on the chest. */}
        <g stroke="#e4e6f0" strokeWidth="2" strokeLinecap="round">{[9.5, 13, 16.5, 20].flatMap((x) => [-x, x]).map((x) => <path key={x} d={`M${x}-47V-41`} />)}</g>
        <path d="M-27-33H27V-28H-27Z" fill={DARK} /><path d="M-3-34H3V-27H-3Z" fill="#e4e6f0" />
        <path d="M-4-28 4-14" stroke="#e4e6f0" strokeWidth="3" strokeLinecap="round" />
      </Garment>
    ),
  },
  Yukata: {
    coloured: true,
    draw: ({ colour, id }) => {
      const light = colour === '#f5f1ff';
      return (
        <Garment id={id} fill={colour} shape={ROBE} wide={17}>
          {at([[-16, -46], [18, -44], [-17, -17], [4, -19], [18, -13], [-6, -11]], () => flower(light ? '#4f8df0' : WHITE, light ? WHITE : colour, 2.3))}
          <path d="M-13-64 3-40M13-64-6-38" stroke={light ? '#3b2a63' : WHITE} strokeWidth="4.500" />
          <path d="M5-28 9-4" stroke="#180b34" strokeOpacity=".3" strokeWidth="2" />
          <path d="M-28-39H28V-27H-28Z" fill={colour === '#3b2a63' ? RED : '#3b2a63'} /><path d="M-28-33H28" stroke={GOLD} strokeWidth="2" />
        </Garment>
      );
    },
  },
  Hanbok: {
    coloured: true,
    draw: ({ colour, id }) => {
      const jacket = colour === '#f5f1ff' ? '#ff9ec4' : '#f5f1ff';
      return (
        <>
          <Garment id={id} fill={colour} shape="M-17-48H17Q35-32 34-10Q0-3-34-10Q-35-32-17-48Z" sleeve={jacket} cuff={colour} wide={15}>
            <path d="M-10-42-18-6M0-42V-4M10-42 18-6" stroke="#180b34" strokeOpacity=".18" strokeWidth="2" />
          </Garment>
          <path d="M-16-62H16Q23-60 24-46L23-41Q0-35-23-41L-24-46Q-23-60-16-62Z" fill={jacket} />
          <path d="M-11-59 3-46M11-59-3-44" stroke={colour} strokeWidth="3.500" />
          <path d="M2-46 0-20M3-46 8-25" stroke={RED} strokeWidth="3.500" strokeLinecap="round" /><path d="M2-46q9-7 11 0-3 4-11 0Z" fill={RED} />
        </>
      );
    },
  },
  'Tang jacket': {
    legs: DARK,
    draw: ({ id }) => (
      <Garment id={id} fill="#c9202f" cuff={GOLD}>
        <path d="M0-56V-17" stroke="#8d1220" strokeWidth="1.500" /><path d="M-13-59Q0-49 13-59" fill="none" stroke={GOLD} strokeWidth="3" />
        {at([[-15, -42], [15, -42], [-15, -25], [15, -25]], () => <g fill="none" stroke={GOLD} strokeWidth="1.300"><circle r="4.500" /><path d="M-2.500 0H2.500M0-2.500V2.500" /></g>)}
        <path d="M-6-45H6M-6-35H6M-6-25H6" stroke={GOLD} strokeWidth="2.500" strokeLinecap="round" />{buttons([-45, -35, -25], '#fff0b8')}
      </Garment>
    ),
  },
  'Batik shirt': {
    legs: DARK,
    draw: ({ id }) => (
      <Garment id={id} fill="#6e3b1f">
        <g fill="none" stroke="#efcf94" strokeWidth="2.200">{[-60, -46, -32, -18, -4, 10, 24].map((x) => <path key={x} d={`M${x}-10q3-7 8-8t8-9 8-8 8-9 8-8 8-9`} />)}</g>
        <g fill="#d98a3a">{at([[-18, -38], [-7, -27], [7, -39], [18, -28], [-17, -22], [8, -20]], () => <path d="M0-2.500 2 0 0 2.500-2 0Z" />)}</g>
        <path d="M0-54V-17" stroke="#3d1f10" strokeWidth="1.800" /><path d="M-14-60-1-54-9-46ZM14-60 1-54 9-46Z" fill="#4d2714" />
      </Garment>
    ),
  },
  Barong: {
    legs: DARK,
    draw: ({ id }) => (
      <Garment id={id} fill="#f3e6c4" shape="M-16-62H16Q23-60 24-46L25-13H-25L-24-46Q-23-60-16-62Z" cuff="#d9bd83">
        <path d="M-9-62V-24H9V-62" fill="#fbf4de" stroke="#c39f5c" strokeWidth="1.500" />
        <path d="M-5-50q3 3 0 6t0 6 0 6M5-50q-3 3 0 6t0 6 0 6M-17-52V-15M17-52V-15" fill="none" stroke="#c39f5c" strokeWidth="1.600" />
        <path d="M0-54V-28" stroke="#c39f5c" strokeWidth="1" /><path d="M-13-60-1-54-8-48ZM13-60 1-54 8-48Z" fill="#fffaf0" stroke="#d9bd83" />
      </Garment>
    ),
  },
  Sari: {
    coloured: true,
    draw: ({ colour, skin, id }) => {
      const blouse = colour === '#8b62e8' || colour === '#3b2a63' ? '#ff6f6f' : '#6a2c91';
      return (
        <Garment id={id} fill={colour} shape={ROBE} sleeve={skin}>
          <path d="M-28-64H4L-28-38Z" fill={blouse} /><path d="M-28-40-10-50-2-32-28-28Z" fill={skin} />
          <path d="M14-64H30V-20L-28-24V-32Z" fill={colour} /><path d="M12-64-28-31" stroke={GOLD} strokeWidth="4" />
          <path d="M-4-26-7-6M3-26 2-6M10-26 11-6" stroke="#180b34" strokeOpacity=".2" strokeWidth="2" />
          <path d="M-30-11Q0-7 30-11" fill="none" stroke={GOLD} strokeWidth="4" />
          <g fill={GOLD}>{at([[14, -48], [6, -38], [18, -35], [-16, -19], [18, -20]], () => <circle r="1.600" />)}</g>
        </Garment>
      );
    },
  },
  Thobe: {
    legs: WHITE,
    draw: ({ id }) => (
      <Garment id={id} fill="#fdfcff" shape={ROBE} cuff="#e2dded">
        <path d="M-12-59Q0-50 12-59" fill="none" stroke="#d3ccdf" strokeWidth="3" /><path d="M-3-54V-32H3V-54" fill="none" stroke="#c9c2d8" strokeWidth="1.300" />
        {buttons([-48, -42, -36], '#a9a1bd', 1.2)}<path d="M8-46h8v7H8Z" fill="none" stroke="#c9c2d8" strokeWidth="1.300" /><path d="M-10-24-12-6M10-24 12-6" stroke="#d9d3e6" strokeWidth="1.800" />
      </Garment>
    ),
  },
  'Show jumpsuit': {
    legs: WHITE,
    draw: ({ skin, id }) => (
      <>
        <path d="M-18-22H-4L-2-7H-23ZM18-22H4L2-7H23Z" fill={WHITE} />
        <Garment id={id} fill={WHITE} cuff={GOLD}>
          <path d="M-10-64H10L0-36Z" fill={skin} /><path d="M-11-62 0-35 11-62" fill="none" stroke={GOLD} strokeWidth="2.500" />
          {at([[-16, -50], [16, -50], [-13, -42], [13, -42], [-18, -37], [18, -37]], (i) => <path d="M0-3 .9-.9 3 0 .9.9 0 3-.9.9-3 0-.9-.9Z" fill={['#e0405e', '#4f8df0', GOLD][i >> 1]} />)}
          <path d="M-26-31H26V-22H-26Z" fill={RED} /><ellipse cy="-26.500" rx="7" ry="5" fill={GOLD} />{at([[-15, -26.5], [15, -26.5]], () => <circle r="2.500" fill={GOLD} />)}
        </Garment>
        <path d="M-10-58-20-66-17-52ZM10-58 20-66 17-52Z" fill={WHITE} stroke={GOLD} strokeWidth="1.500" />
      </>
    ),
  },
  Kilt: {
    draw: ({ id }) => (
      <>
        <path d="M-17-9.500H-5M5-9.500H17" stroke={WHITE} strokeWidth="5" />
        <path d="M-22-34H22L27-13Q0-8-27-13Z" fill="#1f5a45" />
        <path d="M-15-34-18-11M-5-34-6-10M5-34 6-10M15-34 18-11M-25-22H25" stroke="#1c2f63" strokeWidth="3.500" /><path d="M-10-34-12-11M0-34V-10M10-34 12-11M-24-27H24M-26-17H26" stroke={RED} strokeWidth="1.300" />
        <Garment id={id} fill={WHITE} shape="M-16-62H16Q23-60 24-46L22-33H-22L-24-46Q-23-60-16-62Z">
          <path d="M-26-30V-64H-13L-3-30ZM26-30V-64H13L3-30Z" fill={DARK} /><path d="M-26-37H26V-32H-26Z" fill="#17141f" /><rect x="-4" y="-38" width="8" height="6" rx="1" fill="#d9dce8" />
        </Garment>
        <path d="M-5-29H5V-21Q0-15-5-21Z" fill="#e8e0d4" /><path d="M-2-20V-15M2-20V-15" stroke={DARK} strokeWidth="1.500" />
      </>
    ),
  },
  'Gondolier shirt': {
    legs: '#25233f',
    draw: ({ id }) => (
      <>
        <Garment id={id} fill={WHITE} cuff={RED}><path d="M-30-49H30M-30-41H30M-30-33H30M-30-25H30" stroke={RED} strokeWidth="3.800" /><path d="M-26-20H26V-10H-26Z" fill="#25233f" /></Garment>
        <path d="M-14-59Q0-50 14-59V-54Q0-45-14-54Z" fill={RED} /><path d="M-1-50-6-39-1-38 1-49ZM1-50 7-40 3-37-1-49Z" fill="#a81c30" />
      </>
    ),
  },
  'Lumberjack shirt': {
    legs: '#3f5488',
    draw: ({ id }) => (
      <Garment id={id} fill={RED} cuff={DARK}>
        <path d="M-26-50H26M-26-36H26M-26-22H26M-18-64V-10M-6-64V-10M6-64V-10M18-64V-10" stroke={DARK} strokeOpacity=".6" strokeWidth="6" />
        <path d="M0-54V-17" stroke="#8d1220" strokeWidth="1.500" />{buttons([-45, -35, -25], WHITE, 1.4)}<path d="M-14-61-1-54-9-46ZM14-61 1-54 9-46Z" fill="#8d1220" />
      </Garment>
    ),
  },
  Guayabera: {
    legs: '#8a7a62',
    draw: ({ id }) => (
      <Garment id={id} fill="#fdfbf2" shape="M-16-62H16Q23-60 24-46L25-13H-25L-24-46Q-23-60-16-62Z">
        <path d="M-15-60V-13M-12-60V-13M12-60V-13M15-60V-13" stroke="#b9ae93" strokeWidth="1.300" /><path d="M0-54V-13" stroke="#cfc6b0" strokeWidth="1.500" />
        <path d="M-20-44H-7V-35H-20ZM7-44H20V-35H7ZM-20-26H-7V-17H-20ZM7-26H20V-17H7Z" fill="#f3eddc" stroke="#b9ae93" strokeWidth="1.300" />
        {buttons([-47, -38, -29, -20], '#a08f6c', 1.3)}<path d="M-13-61-1-54-9-47ZM13-61 1-54 9-47Z" fill={WHITE} stroke="#cfc6b0" />
      </Garment>
    ),
  },
  Poncho: {
    legs: '#4a4038',
    draw: ({ id }) => (
      <Garment id={id} fill={RED} shape="M-15-62H15Q30-52 36-28L0-11-36-28Q-30-52-15-62Z" sleeve="#e8dcc8">
        {[[0, '#5b2a86', 4], [6, GOLD, 2.5], [11, '#1f9c8a', 4], [17, WHITE, 1.8], [30, GOLD, 2.5], [35, '#e8663c', 4]].map(([y, stroke, w]) => <path key={y} d={`M-40 ${Number(y) - 48}L0 ${Number(y) - 31} 40 ${Number(y) - 48}`} transform="translate(0 -3)" fill="none" stroke={String(stroke)} strokeWidth={w} />)}
        <path d="M-37-29 0-12 37-29" fill="none" stroke="#e8dcc8" strokeWidth="4" strokeDasharray="1.800 1.500" /><path d="M-9-63 0-47 9-63Z" fill={DARK} />
      </Garment>
    ),
  },
  'Baiana dress': {
    draw: ({ id }) => (
      <>
        <Garment id={id} fill={WHITE} shape="M-16-62H16Q23-60 22-44L36-11Q0-2-36-11L-22-44Q-23-60-16-62Z" wide={16}>
          <path d="M-29-27q5 4 10 0t10 0 9 0 10 0 10 0 10 0M-35-17q6 4 12 0t11 0 12 0 12 0 11 0 12 0" fill="none" stroke="#b9b0d0" strokeWidth="1.800" /><path d="M-36-10Q0-1 36-10" fill="none" stroke="#b9b0d0" strokeWidth="2" strokeDasharray="1.500 2" />
          <path d="M-25-41H25V-35H-25Z" fill="#4fa8e0" />
        </Garment>
        <path d="M-14-57Q0-32 14-57" fill="none" stroke={RED} strokeWidth="2.800" strokeDasharray=".1 3.300" strokeLinecap="round" /><path d="M-17-55Q0-22 17-55" fill="none" stroke={GOLD} strokeWidth="2.800" strokeDasharray=".1 3.300" strokeLinecap="round" />
      </>
    ),
  },
  Djellaba: {
    coloured: true,
    draw: ({ colour, id }) => (
      <>
        <Garment id={id} fill={colour} shape={ROBE} wide={16}>
          <path d="M-20-64V0M-13-64V0M-6-40V0M6-40V0M13-64V0M20-64V0" stroke="#180b34" strokeOpacity=".16" strokeWidth="2" /><path d="M0-52V-22" stroke={colour === '#ffc145' ? WHITE : GOLD} strokeWidth="3" />
          {at([-46, -40, -34, -28].map((y) => [0, y]), () => <circle r="2.200" fill={colour === '#ffc145' ? WHITE : GOLD} />)}
        </Garment>
        {/* The hood, down on the shoulders. */}
        <path d="M-22-58Q0-40 22-58 17-46 0-41-17-46-22-58Z" fill={colour} stroke="#180b34" strokeOpacity=".35" strokeWidth="1.800" />
      </>
    ),
  },
  'Kente cloth': {
    draw: ({ skin, id }) => (
      <Garment id={id} fill={GOLD} shape={ROBE} sleeve={skin}>
        {[-24, -12, 0, 12].flatMap((x, col) => [-62, -50, -38, -26, -14].map((y, row) => (
          <g key={`${x} ${y}`} transform={`translate(${x} ${y})`}>
            {(col + row) % 2 ? <><rect width="12" height="12" fill="#1d7a45" /><path d="M0 3H12M0 9H12" stroke={GOLD} strokeWidth="2.200" /></> : <><rect width="12" height="12" fill={GOLD} /><path d="M6 1 11 6 6 11 1 6Z" fill={RED} /><rect x="4.500" y="4.500" width="3" height="3" fill={DARK} /></>}
          </g>
        )))}
        <path d="M2-66H30V-30Q26-50 2-66Z" fill={skin} /><path d="M1-64Q24-50 28-26" fill="none" stroke={DARK} strokeWidth="3" />
      </Garment>
    ),
  },
  'Maasai shuka': {
    draw: ({ skin, id }) => (
      <>
        <Garment id={id} fill={RED} shape="M-16-62H16Q23-60 24-46L27-12Q0-7-27-12L-24-46Q-23-60-16-62Z" sleeve={skin}>
          <path d="M-26-46H26M-26-34H26M-26-22H26M-17-64V0M-7-64V0M3-64V0M13-64V0M22-64V0" stroke="#24368f" strokeWidth="2.800" /><path d="M-26-40H26M-26-28H26M-26-16H26" stroke={DARK} strokeOpacity=".5" strokeWidth="1.500" />
          <path d="M5-66H30V-34Q24-54 5-66Z" fill={skin} /><path d="M4-64Q23-52 26-30" fill="none" stroke="#8d1220" strokeWidth="2.500" />
        </Garment>
        <path d="M-15-57Q0-46 15-57" fill="none" stroke={WHITE} strokeWidth="4" /><path d="M-16-54Q0-41 16-54" fill="none" stroke="#3d7be0" strokeWidth="3" strokeDasharray="4 2" /><path d="M-17-51Q0-36 17-51" fill="none" stroke={GOLD} strokeWidth="2.500" />
      </>
    ),
  },
  'Habesha kemis': {
    draw: ({ id }) => (
      <Garment id={id} fill="#fffdf6" shape={ROBE} cuff="#2f8f4e" wide={14}>
        <path d="M0-56V-14" stroke="#2f8f4e" strokeWidth="8" /><path d="M0-56V-14" stroke={GOLD} strokeWidth="4.500" /><path d="M0-54V-14" stroke={RED} strokeWidth="2.500" strokeDasharray="3 2.500" />
        <path d="M-13-59Q0-48 13-59" fill="none" stroke="#2f8f4e" strokeWidth="3.500" />
        <path d="M0-22V-9M-6-16H6" stroke={RED} strokeWidth="2.500" /><path d="M-29-9Q0-4 29-9" fill="none" stroke="#2f8f4e" strokeWidth="7" /><path d="M-29-9Q0-4 29-9" fill="none" stroke={GOLD} strokeWidth="3" strokeDasharray="3 2" />
        <path d="M-13-38-17-14M13-38 17-14" stroke="#d9d0c0" strokeWidth="1.800" />
      </Garment>
    ),
  },
  'Shweshwe dress': {
    draw: ({ id }) => (
      <Garment id={id} fill="#24449c" shape={BELL} cuff={WHITE}>
        {at([[-12, -50], [12, -50], [-6, -42], [6, -42], [-13, -29], [0, -29], [13, -29], [-20, -20], [-7, -21], [7, -21], [20, -20]], () => <><circle r="2.600" fill="none" stroke={WHITE} strokeWidth="1.100" strokeDasharray="1.300 1" /><circle r=".9" fill={WHITE} /></>)}
        <path d="M-26-38H26V-34H-26Z" fill={WHITE} /><path d="M-36-13Q0-5 36-13" fill="none" stroke={WHITE} strokeWidth="2" /><path d="M-36-9Q0-1 36-9" fill="none" stroke={RED} strokeWidth="3" />
      </Garment>
    ),
  },
  'Shearer’s singlet': {
    legs: '#5a5f6e',
    draw: ({ skin, id }) => (
      <Garment id={id} fill={DARK} sleeve={skin} shape="M-16-62H16Q23-60 24-46V-15H-24V-46Q-23-60-16-62Z">
        <path d="M-9-66H9V-52Q0-42-9-52ZM-28-66H-17Q-15-50-26-42ZM28-66H17Q15-50 26-42Z" fill={skin} />
        <path d="M-9-62V-52Q0-42 9-52V-62M-17-62Q-15-50-25-42M17-62Q15-50 25-42" fill="none" stroke="#6b6678" strokeWidth="1.800" /><path d="M-26-18H26" stroke="#6b6678" strokeWidth="1.500" />
      </Garment>
    ),
  },
  'Ikat chapan': {
    legs: DARK,
    draw: ({ id }) => (
      <Garment id={id} fill="#5c2d91" shape={ROBE} wide={15} cuff={GOLD}>
        {at([[-15, -48], [15, -48], [-15, -18], [15, -18]], () => <><path d="M0-12Q5-8 5 0T0 12Q-5 8-5 0T0-12Z" fill={WHITE} /><path d="M0-8Q3-5 3 0T0 8Q-3 5-3 0T0-8Z" fill="#e0356b" /></>)}
        <path d="M-25-60V-6M25-60V-6" stroke="#1fa39a" strokeWidth="3" strokeDasharray="5 2" />
        <path d="M-7-64H7L2-34V0H-2V-34Z" fill={WHITE} /><path d="M-8-64-2-34V0M8-64 2-34V0" fill="none" stroke={GOLD} strokeWidth="2.500" /><path d="M-27-37H27V-30H-27Z" fill="#e0356b" /><path d="M2-31 7-17M1-31-3-18" stroke="#e0356b" strokeWidth="3.500" strokeLinecap="round" />
      </Garment>
    ),
  },
  'Lace collar': {
    legs: '#2c2a3c',
    draw: ({ id }) => (
      <Garment id={id} fill="#3a4a6e" shape={BELL} cuff={WHITE}>
        <path d="M-29-62Q-34-46-25-43-23-37-17-39-13-33-7-36 0-31 7-36 13-33 17-39 23-37 25-43 34-46 29-62Z" fill={WHITE} />
        <path d="M-22-58Q0-42 22-58" fill="none" stroke="#a9b0cc" strokeWidth="1.500" strokeDasharray="2.500 2" />
        {at([[-21, -46], [-12, -42], [0, -40], [12, -42], [21, -46]], () => <><circle r="2.600" fill="none" stroke="#a9b0cc" strokeWidth="1.300" /><circle r=".9" fill="#a9b0cc" /></>)}
        <path d="M-34-10H34" stroke={WHITE} strokeWidth="2.500" strokeDasharray="4 2.500" />
      </Garment>
    ),
  },
  Cojoc: {
    legs: '#e9e2d2',
    draw: ({ id }) => (
      <Garment id={id} fill={WHITE} cuff={RED}>
        <path d="M-26-10V-64H-9Q-8-40-3-17V-10ZM26-10V-64H9Q8-40 3-17V-10Z" fill="#c98d56" />
        <path d="M-9-64Q-8-40-3-17M9-64Q8-40 3-17M-26-18.500H26" fill="none" stroke="#fbf0da" strokeWidth="5" strokeDasharray="1 3" strokeLinecap="round" />
        {at([[-17, -46], [17, -46]], () => flower(RED, GOLD, 3))}
        {at([[-15, -29], [15, -29]], () => flower('#2f4f8f', WHITE, 2.4))}
        <path d="M-21-38q4 4 8 0M21-38q-4 4-8 0" stroke="#3f7f46" strokeWidth="2" fill="none" strokeLinecap="round" />
      </Garment>
    ),
  },
  'Aran sweater': {
    legs: '#4a5568',
    draw: ({ id }) => (
      <Garment id={id} fill="#f1e6cd" cuff="#d8c8a4" wide={13}>
        {at([[-15, 0], [15, 0]], () => <path d="M-3-58q6 4 0 8t0 8 0 8 0 8 0 8M3-58q-6 4 0 8t0 8 0 8 0 8 0 8" fill="none" stroke="#c2ae84" strokeWidth="1.800" />)}
        {at([[0, -47], [0, -37], [0, -27]], () => <path d="M0-5 5 0 0 5-5 0ZM0-1.500V1.500" fill="none" stroke="#c2ae84" strokeWidth="1.800" />)}
        <path d="M-8.500-58V-20M8.500-58V-20" stroke="#d8c8a4" strokeWidth="1.500" />
        <path d="M-26-19.500H26" stroke="#d0bd94" strokeWidth="5" strokeDasharray="2 1.500" />
        <path d="M-14-60Q0-48 14-60" fill="none" stroke="#d8c8a4" strokeWidth="5" />
      </Garment>
    ),
  },
  'Suzani coat': {
    legs: '#7b2238',
    draw: ({ id }) => (
      <Garment id={id} fill="#f6ead0" shape={ROBE} cuff={RED} wide={13}>
        {at([[-15, -47], [15, -47], [-16, -17], [16, -17]], () => <><circle r="7.500" fill="#2f6a4a" /><circle r="6" fill={RED} /><circle r="3.300" fill={GOLD} /><circle r="1.500" fill="#7b2238" /></>)}
        {at([[-14, -32], [14, -32]], () => flower('#2f4f8f', GOLD, 2.4))}
        <path d="M-24-37q5 1 5 6M24-37q-5 1-5 6" fill="none" stroke="#2f6a4a" strokeWidth="2" />
        <path d="M-6-64V-4M6-64V-4" stroke={RED} strokeWidth="2.500" /><path d="M-4.500-64H4.500V0H-4.500Z" fill="#2f4f8f" />
        <path d="M-28-9Q0-5 28-9" fill="none" stroke={RED} strokeWidth="3" />
      </Garment>
    ),
  },
  'Shinsengumi haori': {
    legs: '#4b4d5c',
    draw: ({ id }) => (
      <Garment id={id} fill="#6fb6dc" shape={ROBE} cuff={WHITE} wide={16}>
        <path d="M-7-64H7L5-4H-5Z" fill="#2f3040" /><path d="M-9-62 0-49 9-62" fill="none" stroke={WHITE} strokeWidth="3.500" />
        <path d="M-9-64-6-2M9-64 6-2" stroke={WHITE} strokeWidth="2.500" />
        <path d="M-30-13-26-24-22-15-18-24-14-14-10-24-7-14ZM30-13 26-24 22-15 18-24 14-14 10-24 7-14Z" fill={WHITE} />
        <path d="M-8-38H8" stroke={WHITE} strokeWidth="2" /><circle cy="-38" r="2.500" fill={WHITE} />
      </Garment>
    ),
  },
  Longyi: {
    coloured: true,
    draw: ({ colour, id }) => (
      <Garment id={id} fill={WHITE} shape={ROBE}>
        <path d="M-14-62Q0-54 14-62M0-57V-34" fill="none" stroke="#c9c2dd" strokeWidth="2" />{at([[0, -51], [0, -44], [0, -37]], () => <path d="M-4 0H4" stroke="#a89fc4" strokeWidth="1.800" />)}
        <path d="M-30-32H30V0H-30Z" fill={colour} />
        <path d="M-20-32V0M-10-32V0M10-32V0M20-32V0M-30-24H30M-30-15H30" stroke="#180b34" strokeOpacity=".35" strokeWidth="2.200" /><path d="M-15-32V0M15-32V0M-30-19.500H30" stroke={WHITE} strokeOpacity=".7" strokeWidth="1.200" />
        <path d="M-5-32Q0-37 5-32L3-20H-3Z" fill={colour} stroke="#180b34" strokeOpacity=".45" strokeWidth="1.500" />
      </Garment>
    ),
  },
  Karakou: {
    legs: '#f1e2bd',
    draw: ({ id }) => (
      <Garment id={id} fill="#7a1f3d" cuff={GOLD}>
        <path d="M-26-22H26V-10H-26Z" fill="#f1e2bd" />
        <path d="M-15-62Q-10-46 0-44 10-46 15-62" fill="none" stroke={GOLD} strokeWidth="3" /><path d="M0-44V-22" stroke={GOLD} strokeWidth="2.500" /><path d="M-26-22.500H26" stroke={GOLD} strokeWidth="3" />
        {[-1, 1].map((s) => <path key={s} d={`M${s * 5}-26q${s * 9} 0 ${s * 9}-7t${s * -6}-3q${s * -3} 4 ${s * 2} 4M${s * 17}-27q${s * 5}-8 0-14t${s * 2}-12`} fill="none" stroke={GOLD} strokeWidth="1.900" strokeLinecap="round" />)}
        {at([[-9, -41], [9, -41], [-20, -33], [20, -33]], () => <circle r="1.700" fill="#ffe6a3" />)}
      </Garment>
    ),
  },
  'Aloha shirt': {
    coloured: true, legs: '#e6d3ad',
    draw: ({ colour, id }) => (
      <Garment id={id} fill={colour}>
        {at([[-14, -46, 20], [15, -38, -30], [-9, -27, 60], [13, -22, 10]], () => <><path d="M3 2Q12 0 14 8 6 9 3 2ZM-3 2Q-12 0-14 8-6 9-3 2Z" fill="#2f8f5b" />{flower(colour === '#f5f1ff' ? '#ff5f8f' : WHITE, GOLD, 3.4)}</>)}
        <path d="M0-52V-17" stroke="#180b34" strokeOpacity=".3" strokeWidth="1.500" />{buttons([-44, -35, -26], WHITE, 1.4)}
        <path d="M-14-63 0-51-10-45ZM14-63 0-51 10-45Z" fill={colour} stroke="#180b34" strokeOpacity=".35" strokeWidth="1.500" />
      </Garment>
    ),
  },
  Huipil: {
    draw: ({ id }) => (
      <Garment id={id} fill="#c8285a" shape={ROBE} cuff="#3fb0a4" wide={15}>
        <path d="M-30-26H30V0H-30Z" fill="#23356b" /><path d="M-30-18H30M-30-10H30" stroke="#6f86c9" strokeWidth="1.500" strokeDasharray="3 2" />
        <path d="M-30-28.500H30" stroke={GOLD} strokeWidth="5" /><path d="M-30-28.500H30" stroke="#3f8f57" strokeWidth="2" strokeDasharray="4 3" />
        {at([[-18, -46], [-9, -46], [0, -46], [9, -46], [18, -46], [-18, -36], [-9, -36], [0, -36], [9, -36], [18, -36]], (i) => <path d="M0-4.500 4 0 0 4.500-4 0Z" fill={[GOLD, '#3fb0a4', WHITE, '#7a4fc0'][(i + (i > 4 ? 1 : 0)) % 4]} />)}
        <path d="M-15-61Q0-46 15-61" fill="none" stroke={GOLD} strokeWidth="3.500" /><path d="M-15-61Q0-46 15-61" fill="none" stroke="#23356b" strokeWidth="1.500" strokeDasharray="2 2" />
      </Garment>
    ),
  },
  Gomesi: {
    coloured: true,
    draw: ({ colour, id }) => (
      <>
        <Garment id={id} fill={colour} shape={ROBE}>
          <path d="M-9-64V-53H9V-64Z" fill="#180b34" fillOpacity=".22" />
          {at([[-14, -46], [2, -46], [15, -42], [-17, -14], [16, -16], [-19, -22]], () => flower(colour === '#f5f1ff' ? '#ff5f8f' : WHITE, GOLD, 1.7))}
          <path d="M-28-36H28V-26H-28Z" fill={GOLD} /><path d="M-28-33H28M-28-29H28" stroke="#c98a1c" strokeWidth="1.300" /><path d="M-5-28H6L9-6H-4Z" fill={GOLD} stroke="#c98a1c" strokeWidth="1.300" />
        </Garment>
        <path d="M-14-60-34-71Q-38-57-30-46L-20-48ZM14-60 34-71Q38-57 30-46L20-48Z" fill={colour} stroke="#180b34" strokeOpacity=".25" strokeWidth="1.500" strokeLinejoin="round" />{at([[-17, -55], [17, -55]], () => <circle r="1.800" fill={GOLD} />)}
      </>
    ),
  },
  Dirndl: {
    coloured: true,
    draw: ({ colour, id }) => (
      <Garment id={id} fill={colour} shape={BELL} sleeve={WHITE} wide={15}>
        <path d="M-19-64H19L15-47Q0-41-15-47Z" fill={WHITE} /><path d="M-15-47Q0-41 15-47" fill="none" stroke="#c9cfe2" strokeWidth="1.800" strokeDasharray="2.500 1.500" />
        <path d="M-6-44 6-38M6-44-6-38M-5-37 5-32M5-37-5-32" stroke={GOLD} strokeWidth="1.600" />
        <path d="M-12-29H12L18-3H-18Z" fill={colour === '#f5f1ff' ? '#8fb7e6' : WHITE} /><path d="M-7-27-10-5M0-27V-5M7-27 10-5" stroke="#180b34" strokeOpacity=".15" strokeWidth="1.500" />
        <path d="M-26-29.500H26" stroke={RED} strokeWidth="4" /><path d="M9-29 5-19M9-29 14-18" stroke={RED} strokeWidth="3" strokeLinecap="round" />
      </Garment>
    ),
  },
  'Kashubian vest': {
    legs: '#e9e2d2',
    draw: ({ id }) => (
      <Garment id={id} fill={WHITE} cuff="#2c5fa8">
        <path d="M-26-10V-64H-9Q-8-40-3-17V-10ZM26-10V-64H9Q8-40 3-17V-10Z" fill="#23407c" /><path d="M-9-64Q-8-40-3-17M9-64Q8-40 3-17" fill="none" stroke={GOLD} strokeWidth="1.800" />
        {at([[-17, -47], [17, -47]], () => <><path d="M-6 0Q-6-7 0-3 6-7 6 0 4 6 0 7-4 6-6 0Z" fill="#6fa8e4" /><path d="M-3 1Q0-4 3 1 2 4 0 5-2 4-3 1Z" fill={GOLD} /></>)}
        {at([[-14, -29], [14, -29]], () => flower(RED, GOLD, 2.4))}
        <path d="M-21-37q0 5 6 5M21-37q0 5-6 5M-21-24q4-3 6 0M21-24q-4-3-6 0" fill="none" stroke="#4fae62" strokeWidth="2" strokeLinecap="round" />
        <path d="M-26-18H26" stroke={RED} strokeWidth="4" />
      </Garment>
    ),
  },
  Sinh: {
    coloured: true,
    draw: ({ colour, id }) => (
      <Garment id={id} fill={WHITE} shape={ROBE} wide={11}>
        <path d="M-28-33H28V0H-28Z" fill={colour} /><path d="M-28-14H28V-5H-28Z" fill="#5b2238" /><path d="M-28-14.500H28M-28-5.500H28" stroke={GOLD} strokeWidth="1.800" />
        {at([[-19, -10], [-9.500, -10], [0, -10], [9.500, -10], [19, -10]], () => <path d="M0-3.200 3.200 0 0 3.200-3.200 0Z" fill={GOLD} />)}
        <path d="M-28-33H28" stroke={GOLD} strokeWidth="3" /><path d="M-22-60-8-64 24-37 14-33Z" fill={colour} stroke={GOLD} strokeWidth="1.800" />
        {at([[-9, -55], [2, -47], [12, -39]], () => <circle r="1.800" fill={GOLD} />)}
      </Garment>
    ),
  },
  Pollera: {
    draw: ({ id }) => (
      <Garment id={id} fill={WHITE} shape={BELL} wide={15} cuff={RED}>
        <path d="M-30-56Q-20-41 0-43 20-41 30-56V-49Q20-34 0-36-20-34-30-49Z" fill="#eef1fb" stroke="#c9cfe2" strokeWidth="1.300" />
        {at([[-19, -46], [-10, -42], [0, -40], [10, -42], [19, -46]], () => flower(RED, GOLD, 1.7))}
        {at([[-20, -13], [-10, -11], [0, -10], [10, -11], [20, -13]], () => flower(RED, GOLD, 2.2))}
        <path d="M-15-20q3 4 5 0t5 0 5 0 5 0 5 0 5 0" fill="none" stroke="#3f9f57" strokeWidth="1.800" /><path d="M-24-28.500H24" stroke={RED} strokeWidth="3" /><path d="M-34-5.500Q0 1 34-5.500" fill="none" stroke={RED} strokeWidth="1.800" strokeDasharray="3 2" />
        <path d="M-8-62Q0-46 8-62" fill="none" stroke={GOLD} strokeWidth="2.200" /><circle cy="-52" r="3" fill={GOLD} stroke="#c98a1c" strokeWidth="1" />
      </Garment>
    ),
  },
  'Fallera dress': {
    coloured: true,
    draw: ({ colour, id }) => (
      <Garment id={id} fill={colour} shape={BELL} wide={15} cuff={WHITE}>
        {at([[-21, -14], [21, -14], [-15, -23], [15, -23]], () => flower(GOLD, RED, 2.6))}
        <path d="M-11-30H11L15-4H-15Z" fill={WHITE} /><path d="M-11-30H11L15-4H-15Z" fill="none" stroke={GOLD} strokeWidth="1.800" strokeDasharray="2.500 1.500" />{at([[0, -22], [-6, -13], [6, -13]], () => flower(GOLD, WHITE, 1.8))}
        <path d="M-17-64-2-31M17-64 2-31" stroke={WHITE} strokeWidth="9" /><path d="M-20-62-4-31M20-62 4-31" stroke={GOLD} strokeWidth="1.800" /><path d="M-24-30H24" stroke={GOLD} strokeWidth="2.500" />
        <circle cy="-46" r="3.500" fill={GOLD} stroke="#c98a1c" strokeWidth="1.200" /><circle cy="-46" r="1.500" fill={RED} />
      </Garment>
    ),
  },
  'Faroese sweater': {
    legs: '#3a3448',
    draw: ({ id }) => (
      <Garment id={id} fill="#efe6d4" cuff="#2c3f66">
        <path d="M-26-64H26V-49Q0-41-26-49Z" fill="#2c3f66" />{at([[-20, -54], [-12, -52], [-4, -51], [4, -51], [12, -52], [20, -54]], () => <path d="M0-3.500 2.500 0 0 3.500-2.500 0Z" fill="#efe6d4" />)}
        {at([[-20, -39], [-10, -39], [0, -39], [10, -39], [20, -39]], () => <><path d="M-3 0H3M0-3V3" stroke="#2c3f66" strokeWidth="1.800" /></>)}
        {at([[-15, -31], [-5, -31], [5, -31], [15, -31]], () => <circle r="1.500" fill="#7d2c3a" />)}
        <path d="M-26-24H26" stroke="#2c3f66" strokeWidth="5" /><path d="M-24-24H26" stroke="#efe6d4" strokeWidth="1.800" strokeDasharray="3 3" /><path d="M0-62V-46" stroke="#c8cfdc" strokeWidth="1.800" />{at([[0, -58], [0, -52]], () => <circle r="1.700" fill="#c8cfdc" />)}
      </Garment>
    ),
  },
  'Carabinier’s tunic': {
    legs: WHITE,
    draw: ({ id }) => (
      <Garment id={id} fill={WHITE} cuff={RED}>
        <path d="M-10-63H10V-57H-10Z" fill={RED} />{buttons([-51, -44, -37, -30])}
        <path d="M-24-57H-13M24-57H13" stroke={RED} strokeWidth="6" strokeLinecap="round" /><path d="M-25-54H-13M25-54H13" stroke={GOLD} strokeWidth="1.800" strokeDasharray="1.500 1.200" />
        <path d="M-18-55Q-14-38 0-50" fill="none" stroke={RED} strokeWidth="2.600" /><path d="M-18-55Q-17-44-6-46" fill="none" stroke={RED} strokeWidth="1.800" />
        <path d="M-26-25H26" stroke={DARK} strokeWidth="4.500" /><path d="M-4-28H4V-22H-4Z" fill={GOLD} />
      </Garment>
    ),
  },
  'Áo dài': {
    coloured: true,
    draw: ({ colour, id }) => (
      <Garment id={id} fill={WHITE} shape={ROBE} sleeve={colour} wide={11}>
        <path d="M-26-64H26V-33Q17-28 15-1H-15Q-17-28-26-33Z" fill={colour} /><path d="M-7-64H7V-58H-7Z" fill={colour} stroke="#180b34" strokeOpacity=".3" strokeWidth="1.300" />
        <path d="M0-58Q10-56 18-50" fill="none" stroke="#180b34" strokeOpacity=".4" strokeWidth="1.600" />{at([[4, -57.500], [10, -55], [16, -51.500]], () => <circle r="1.300" fill={GOLD} />)}
        <path d="M-9-5Q-11-24 3-37M-7-20Q-14-24-12-30M-1-31Q5-29 9-34" fill="none" stroke={GOLD} strokeWidth="1.700" strokeLinecap="round" />{at([[4, -39], [-12, -31], [10, -35], [-3, -13]], () => flower(colour === '#f5f1ff' ? RED : WHITE, GOLD, 2.1))}
      </Garment>
    ),
  },
  Kebaya: {
    coloured: true,
    draw: ({ colour, id }) => (
      <Garment id={id} fill={colour} shape={ROBE} wide={11} cuff={WHITE}>
        <path d="M-28-28H28V0H-28Z" fill="#7a3b26" />{at([[-18, -20], [-6, -20], [6, -20], [18, -20], [-12, -10], [0, -10], [12, -10]], () => <><path d="M0-4.500 4.500 0 0 4.500-4.500 0Z" fill={GOLD} /><circle r="1.600" fill="#7a3b26" /></>)}
        <path d="M-26-64H26V-29L0-22-26-29Z" fill={colour} /><path d="M-9-64 0-45 9-64Z" fill={WHITE} /><path d="M-9-64 0-45 9-64M0-45V-23M-26-29 0-22 26-29" fill="none" stroke={WHITE} strokeWidth="3" strokeDasharray="2.500 1.200" />
        {at([[-15, -35], [15, -35], [-14, -47], [14, -47]], () => flower(WHITE, GOLD, 2.2))}{at([[0, -42], [0, -35], [0, -28]], () => <circle r="2" fill={GOLD} stroke="#c98a1c" strokeWidth=".800" />)}
      </Garment>
    ),
  },
  Gho: {
    legs: '#1f1c28',
    draw: ({ id }) => (
      <Garment id={id} fill="#a8432f" wide={14} cuff={WHITE}>
        <path d="M-20-64V-10M-12-64V-10M-4-64V-10M4-64V-10M12-64V-10M20-64V-10" stroke={GOLD} strokeWidth="2.200" /><path d="M-16-64V-10M0-64V-10M16-64V-10" stroke="#2f6b52" strokeWidth="1.800" /><path d="M-26-50H26M-26-38H26M-26-22H26" stroke="#5c1f1c" strokeOpacity=".6" strokeWidth="1.800" />
        <path d="M-12-66 4-36 14-64Z" fill={WHITE} /><path d="M-9-66 4-42 11-64Z" fill="#a8432f" /><path d="M-26-33Q0-27 26-33V-28Q0-21-26-28Z" fill="#23407c" /><path d="M-26-30Q0-24 26-30" fill="none" stroke={GOLD} strokeWidth="1.300" />
      </Garment>
    ),
  },
  'Terracotta armour': {
    legs: '#a8785a',
    draw: ({ id }) => (
      <Garment id={id} fill="#b98a68" cuff="#8f6448">
        <path d="M-22-58H22V-23L0-16-22-23Z" fill="#9c7052" />{at([[-15, -52], [-5, -52], [5, -52], [15, -52], [-15, -43], [-5, -43], [5, -43], [15, -43], [-15, -34], [-5, -34], [5, -34], [15, -34], [-10, -25], [0, -25], [10, -25]], () => <><path d="M-4.400-4H4.400V4H-4.400Z" fill="#c89c78" stroke="#7a5238" strokeWidth="1.200" /><path d="M-1.500-1.500V1.500M1.500-1.500V1.500" stroke="#7a5238" strokeWidth="1.100" /></>)}
        <path d="M-13-64Q0-53 13-64" fill="none" stroke="#8f6448" strokeWidth="6" /><path d="M-5-57 0-53 5-57 3-49H-3Z" fill="#8f6448" />
      </Garment>
    ),
  },
  'Prison stripes': {
    legs: '#f2c23c',
    draw: ({ id }) => (
      <Garment id={id} fill={GOLD} cuff="#24407a">
        <path d="M-26-57H26M-26-46H26M-26-35H26M-26-24H26" stroke="#24407a" strokeWidth="5.500" /><path d="M0-64V-16" stroke="#180b34" strokeOpacity=".35" strokeWidth="1.500" /><path d="M6-52H19V-43H6Z" fill={WHITE} stroke={DARK} strokeWidth="1.200" /><path d="M9-50V-45M12.500-50V-45M16-50V-45" stroke={DARK} strokeWidth="1.500" />
      </Garment>
    ),
  },
  'Palenquera dress': {
    draw: ({ id }) => (
      <Garment id={id} fill={GOLD} shape={BELL} sleeve={GOLD} wide={15} cuff={RED}>
        <path d="M-30-29Q0-22 30-29L33-18Q0-10-33-18Z" fill="#2458b0" /><path d="M-34-18Q0-10 34-18V0H-34Z" fill={RED} /><path d="M-31-28q5 4 10 1t11 1 10 0 10 0 11-1 10-1M-34-17q6 4 12 1t11 1 11 0 11 0 11-1 12-1" fill="none" stroke={WHITE} strokeWidth="1.800" />
        <path d="M-28-56Q-14-45 0-46 14-45 28-56V-50Q14-37 0-38-14-37-28-50Z" fill="#2458b0" /><path d="M-28-50Q-14-37 0-38 14-37 28-50" fill="none" stroke={RED} strokeWidth="2.500" /><path d="M-9-62Q0-52 9-62" fill="none" stroke={RED} strokeWidth="2.500" strokeDasharray="2 1.200" />
      </Garment>
    ),
  },
  Koto: {
    coloured: true,
    draw: ({ colour, id }) => (
      <Garment id={id} fill={colour} shape={BELL} wide={16}>
        <g stroke="#180b34" strokeOpacity=".28" strokeWidth="1.600"><path d="M-22-64V0M-14-64V0M-6-64V0M2-64V0M10-64V0M18-64V0M26-64V0" /></g><g stroke={WHITE} strokeWidth="2"><path d="M-34-52H34M-34-42H34M-34-21H34M-34-11H34" strokeOpacity=".75" /></g>
        <path d="M-32-37Q0-29 32-37L36-27Q0-17-36-27Z" fill={WHITE} /><path d="M-32-37Q0-29 32-37M-36-27Q0-17 36-27" fill="none" stroke={RED} strokeWidth="1.800" />{at([[-18, -29], [-6, -26.500], [6, -26.500], [18, -29]], () => flower(RED, GOLD, 1.8))}
        <path d="M-12-64Q0-50 12-64" fill={WHITE} /><path d="M-10-62Q0-48 10-62" fill="none" stroke={RED} strokeWidth="2.600" strokeDasharray="2.200 1.200" />
      </Garment>
    ),
  },
  Umushanana: {
    coloured: true,
    draw: ({ colour, id }) => (
      <Garment id={id} fill={WHITE} shape={ROBE} sleeve="none">
        <path d="M-26-34Q0-28 26-34L29 0H-29Z" fill={colour} /><path d="M-22-64-6-66 26-36 22-24Q-4-36-22-64Z" fill={colour} /><path d="M-15-64Q2-42 24-31M-9-65Q8-46 25-36" fill="none" stroke="#180b34" strokeOpacity=".22" strokeWidth="1.700" /><path d="M-14-29-17-4M-4-28-5-3M7-28 8-3M17-30 20-5" stroke="#180b34" strokeOpacity=".18" strokeWidth="1.700" />
        <path d="M-22-64Q-4-36 22-24M-29-7Q0-1 29-7" fill="none" stroke={GOLD} strokeWidth="2" /><path d="M-9-62Q0-52 9-62" fill="none" stroke={RED} strokeWidth="2.600" strokeDasharray="2 1.200" />
      </Garment>
    ),
  },
  Libaas: {
    draw: ({ id }) => (
      <Garment id={id} fill="#b3243a" shape={ROBE} wide={13} cuff={GOLD}>
        <path d="M-30-64H30V-49Q0-37-30-49Z" fill={DARK} />{[13, 17, 21].map((r) => <path key={r} d={`M${-r}-64Q0${-64 + r * 1.5} ${r}-64`} fill="none" stroke={r === 17 ? WHITE : GOLD} strokeWidth="2.300" strokeDasharray={r === 17 ? '2 1.500' : undefined} />)}
        <path d="M-30-7H30" stroke={DARK} strokeWidth="6" /><path d="M-30-11H30M-30-4H30" stroke={GOLD} strokeWidth="1.500" />
      </Garment>
    ),
  },
  'Zigzag sulu': {
    draw: ({ id }) => (
      <Garment id={id} fill="#c8283a">
        <path d="M-26-33H26V-19L21.700-12 17.300-19 13-12 8.700-19 4.300-12 0-19-4.300-12-8.700-19-13-12-17.300-19-21.700-12-26-19Z" fill={WHITE} /><path d="M-10-63H10V-57H-10Z" fill="#23407c" />{buttons([-53, -46, -39])}
        <path d="M-26-33H26" stroke="#23407c" strokeWidth="5" /><path d="M-3-36H3V-30H-3Z" fill={GOLD} /><path d="M-24-56H-14M24-56H14" stroke={GOLD} strokeWidth="2.200" strokeLinecap="round" />
      </Garment>
    ),
  },
};

/** Clothes that come in one colour only, so there is nothing to choose. */
export const FIXED_COLOURS: ReadonlySet<string> = new Set(Object.keys(COSTUMES).filter((name) => !COSTUMES[name]!.coloured));

/** Places around the top of the head, for wreaths: x, y and the direction of the band. */
const band = (steps: number[]) => steps.map((x) => [x, -104 - 15 * Math.sqrt(Math.max(0, 1 - (x / 44) ** 2)), x * 0.7]);
const leaf = (fill: string, long = 9, wide = 4) => <path d={`M0 ${long}Q${-wide * 1.5} 0 0 ${-long}Q${wide * 1.5} 0 0 ${long}Z`} fill={fill} />;

interface FolkHat {
  /** Hair must not stick out above it. */
  covers?: boolean;
  draw: (id: string) => ReactNode;
}

export const FOLK_HATS: Partial<Record<string, FolkHat>> = {
  'Campino cap': {
    covers: true,
    draw: () => (
      <>
        <path d="M-40-106C-42-150 20-152 44-128Q58-114 53-88L45-88Q46-104 38-106Z" fill="#23804a" /><path d="M20-134Q42-124 45-100" fill="none" stroke="#17613a" strokeWidth="2.500" />
        <rect x="-43" y="-113" width="86" height="13" rx="6.500" fill={RED} /><circle cx="49" cy="-84" r="7" fill={RED} />
      </>
    ),
  },
  Bearskin: {
    covers: true,
    draw: () => (
      <>
        <path d="M-38-98Q-37-61 0-58 37-61 38-98" fill="none" stroke={GOLD} strokeWidth="3" />
        <path d="M-42-100l-3-8 1-8-2-8 4-7 1-8 7-5 4-7 9-2 8-4 11 0 11 0 8 4 9 2 4 7 7 5 1 8 4 7-2 8 1 8-3 8Q0-112-42-100Z" fill="#211d2b" />
        <path d="M-28-138-30-128M-14-146-15-136M2-147V-137M17-143 18-133M-20-122-21-113M-4-128V-118M12-124 13-115M29-129 30-119" stroke="#454055" strokeWidth="2.500" strokeLinecap="round" />
      </>
    ),
  },
  Beret: {
    covers: true,
    draw: () => (
      <>
        <path d="M4-140 7-150" stroke="#1f2a52" strokeWidth="4" strokeLinecap="round" />
        <path d="M-40-103C-62-112-50-138-10-142 34-146 62-126 52-112Q48-105 40-104Q0-114-40-103Z" fill="#2c3a6e" /><path d="M-40-103Q0-114 40-104" fill="none" stroke="#1f2a52" strokeWidth="5" strokeLinecap="round" />
      </>
    ),
  },
  'Volendam bonnet': {
    covers: true,
    draw: () => (
      <>
        <path d="M0-157C12-140 38-134 42-108Q46-98 59-100 60-84 46-82 38-84 37-97 28-113 0-113-28-113-37-97-38-84-46-82-60-84-59-100-46-98-42-108C-38-134-12-140 0-157Z" fill={WHITE} />
        <path d="M-37-101Q-28-118 0-118 28-118 37-101" fill="none" stroke="#c9c2dd" strokeWidth="2" strokeDasharray="3 2.500" /><path d="M0-148V-122M-14-136-18-120M14-136 18-120" stroke="#dcd6ea" strokeWidth="2" />
      </>
    ),
  },
  'Tyrolean hat': {
    covers: true,
    draw: () => (
      <>
        <path d="M30-114Q36-150 50-155 52-134 38-112Z" fill={WHITE} /><path d="M32-114Q38-138 50-155" stroke="#a89f94" strokeWidth="1.500" fill="none" />
        <path d="M-34-106Q-32-140-18-146-6-140 8-145 28-146 34-106Z" fill="#4b7a45" /><path d="M-35-115Q0-123 35-115V-105H-35Z" fill="#2c4a2b" /><path d="M-35-110Q0-118 35-110" fill="none" stroke={GOLD} strokeWidth="2.200" strokeDasharray="4 2" />
        <path d="M-54-108Q0-118 54-108 48-97 0-98-48-97-54-108Z" fill="#5a8d52" />
      </>
    ),
  },
  'Laurel wreath': {
    draw: () => (
      <>
        <path d="M-42-92Q-40-116-10-126M42-92Q40-116 10-126" fill="none" stroke="#a8842c" strokeWidth="3" />
        {[-1, 1].map((s) => <g key={s}>{at([[s * 45, -92, s * 8], [s * 38, -99, s * -30], [s * 44, -106, s * 0], [s * 33, -110, s * -55], [s * 36, -119, s * -20], [s * 23, -117, s * -75], [s * 24, -128, s * -40], [s * 11, -124, s * -80]], (i) => leaf(i % 2 ? '#e3b53c' : GOLD, 8, 3.6))}</g>)}
      </>
    ),
  },
  'Kraków cap': {
    covers: true,
    draw: () => (
      <>
        <path d="M27-116Q32-140 45-154" stroke="#3f8f57" strokeWidth="3" fill="none" /><ellipse cx="45" cy="-148" rx="7" ry="10" fill="#3f9f6a" transform="rotate(25 45 -148)" /><ellipse cx="45" cy="-149" rx="4" ry="5.500" fill={GOLD} transform="rotate(25 45 -149)" /><circle cx="45" cy="-149" r="2.600" fill="#2547a8" />
        <path d="M-37-112-45-137Q-20-143 0-150 20-143 40-137L37-112Z" fill={RED} /><path d="M0-150V-120" stroke="#9c1b2c" strokeWidth="2" />
        <path d="M-42-120q5-4 10 0 5-4 11 0 5-4 11 0 5-4 10 0 5-4 11 0 5-4 11 0 5-4 10 0 5-4 10 0V-103Q0-110-42-103Z" fill={DARK} />
      </>
    ),
  },
  'Oak leaf crown': {
    draw: () => (
      <>
        {at(band([-44, -36, -27, -18, -9, 0, 9, 18, 27, 36, 44]), (i) => (
          <path transform={`rotate(${i % 2 ? 24 : -20}) scale(1.150)`} d="M0 11Q-6 9-5 5-10 3-7-1-10-5-5-7-4-13 0-13 4-13 5-7 10-5 7-1 10 3 5 5 6 9 0 11Z" fill={['#3f8f3c', '#5cab48', '#2f7434'][i % 3]} />
        ))}
        {at(band([-31, -4, 23]), () => <><ellipse cy="3" rx="3.500" ry="5" fill="#c98f45" /><path d="M-4.500 0Q0-7 4.500 0Z" fill="#7a4c2c" /></>)}
      </>
    ),
  },
  Ushanka: {
    covers: true,
    draw: () => (
      <>
        <path d="M-38-110C-38-150 38-150 38-110Z" fill="#6d5a4d" />
        {[-1, 1].map((s) => <path key={s} d={`M${s * 33}-112H${s * 47}Q${s * 54}-92 ${s * 47}-70 ${s * 40}-64 ${s * 36}-72 ${s * 38}-94 ${s * 33}-112Z`} fill="#8d7666" />)}
        <path d="M-46-104q-3-8 2-13 2-8 10-8 6-5 13-2 7-4 13-1 8-4 14 0 7-3 13 1 8-1 11 6 7 3 6 10 2 5-2 8Q0-112-46-104Z" fill="#a08877" />
        <path d="M-30-117l2 6M-14-120l1 6M3-121v6M19-119l-1 6M33-114l-2 5M-44-90l1 7M44-90l-1 7" stroke="#7c6657" strokeWidth="2.200" strokeLinecap="round" />
      </>
    ),
  },
  'Midsummer crown': {
    draw: () => (
      <>
        {at(band([-45, -39, -32, -24, -16, -8, 0, 8, 16, 24, 32, 39, 45]), (i) => <g transform={`rotate(${i % 2 ? 55 : -50})`}>{leaf(i % 2 ? '#4fa34a' : '#79c05a', 11, 4)}</g>)}
        {at(band([-41, -27, -13, 1, 15, 29, 42]), (i) => flower([WHITE, '#5b8ff0', '#ff9ec4', GOLD][i % 4], i % 4 === 3 ? '#e08a2a' : GOLD, 4))}
      </>
    ),
  },
  'Šajkača': {
    covers: true,
    draw: () => (
      <>
        <path d="M-40-102-37-134Q-20-147 0-134 20-147 37-134L40-102Q0-111-40-102Z" fill="#6d7358" /><path d="M-37-134Q-20-126 0-134 20-126 37-134" fill="none" stroke="#4d523d" strokeWidth="2.500" />
        <path d="M-40-103-38-119 0-108 38-119 40-103Q0-111-40-103Z" fill="#7f8668" stroke="#4d523d" strokeWidth="1.500" />
      </>
    ),
  },
  Qeleshe: {
    covers: true,
    draw: () => <><path d="M-39-103C-41-154 41-154 39-103Q0-113-39-103Z" fill="#fbf8f2" /><path d="M22-137Q33-125 33-107L39-103Q40-128 22-137Z" fill="#ddd6cc" /><path d="M-38-108Q0-118 38-108" fill="none" stroke="#ddd6cc" strokeWidth="2" /></>,
  },
  'Nón lá': {
    covers: true,
    draw: () => (
      <>
        <path d="M-37-100Q-34-62 0-57 34-62 37-100" fill="none" stroke="#ff9ec4" strokeWidth="3" />
        <path d="M0-157 63-104Q0-90-63-104Z" fill="#ecd49a" /><path d="M0-157 63-104Q40-98 20-97Z" fill="#cfae6c" opacity=".5" />
        <path d="M-15-144Q0-140 15-144M-30-131Q0-123 30-131M-46-118Q0-106 46-118" fill="none" stroke="#c09a55" strokeWidth="1.800" />
      </>
    ),
  },
  'Sindhi cap': {
    covers: true,
    draw: () => (
      <>
        <path d="M-40-101-38-131Q0-143 38-131L40-101 17-104Q14-123 0-124-14-123-17-104Z" fill="#b3202e" />
        <path d="M-38-127Q0-139 38-127M-40-104-20-106M40-104 20-106M-19-105Q-16-126 0-127 16-126 19-105" fill="none" stroke={GOLD} strokeWidth="2.500" />
        {at([[-29, -117], [29, -117], [-18, -128], [18, -128]], () => <><path d="M0-6 6 0 0 6-6 0Z" fill="#2c2350" /><circle r="2.500" fill="#e9f3ff" /></>)}
      </>
    ),
  },
  Ghutra: {
    covers: true,
    draw: (id) => {
      const cloth = 'M-44-98C-48-154 48-154 44-98L53-50Q46-43 36-48L38-94Q0-122-38-94L-36-48Q-46-43-53-50Z';
      return (
        <>
          <path d={cloth} fill={WHITE} /><clipPath id={`${id}cloth`}><path d={cloth} /></clipPath>
          <g clipPath={`url(#${id}cloth)`} stroke={RED} strokeWidth="2.200" strokeDasharray="3.500 2">
            {[...Array(23).keys()].map((i) => <path key={i} d={`M${i * 7 - 130}-150l110 110M${i * 7 - 24}-150l-110 110`} />)}
          </g>
          <path d="M-43-112Q0-138 43-112" fill="none" stroke={DARK} strokeWidth="5" strokeLinecap="round" /><path d="M-41-119Q0-145 41-119" fill="none" stroke={DARK} strokeWidth="5" strokeLinecap="round" />
        </>
      );
    },
  },
  'Cowboy hat': {
    covers: true,
    draw: () => (
      <>
        <path d="M-33-106Q-34-146-18-150-8-150 0-143 8-150 18-150 34-146 33-106Z" fill="#a8703d" /><path d="M0-143V-128" stroke="#7d4e27" strokeWidth="3" strokeLinecap="round" />
        <path d="M-34-117H34V-106H-34Z" fill="#5a3419" /><rect x="-5" y="-117" width="10" height="10" rx="2" fill={GOLD} />
        <path d="M-64-121Q-52-108-30-108H30Q52-108 64-121 62-96 0-95-62-96-64-121Z" fill="#c08650" />
      </>
    ),
  },
  'Gondolier hat': {
    covers: true,
    draw: () => (
      <>
        <path d="M-31-108V-133Q0-142 31-133V-108Z" fill="#f0dca4" /><path d="M-31-122Q0-130 31-122V-108H-31Z" fill={RED} />
        <path d="M36-108Q50-100 47-84L41-88 38-82Q40-98 28-104Z" fill={RED} /><ellipse cy="-106" rx="55" ry="7.500" fill="#f7e8bd" /><path d="M-52-104Q0-94 52-104" fill="none" stroke="#cdb271" strokeWidth="1.800" />
      </>
    ),
  },
  Sombrero: {
    covers: true,
    draw: () => (
      <>
        <path d="M-27-108Q-22-156 0-157 22-156 27-108Z" fill="#d9a441" /><path d="M-27-117Q0-125 27-117V-106H-27Z" fill={RED} /><path d="M-26-112l5-4 5 4 5-4 5 4 6-4 5 4 5-4 5 4 5-4 5 4" fill="none" stroke={WHITE} strokeWidth="2" />
        <path d="M-64-122Q-58-108-30-109H30Q58-108 64-122 66-92 0-92-66-92-64-122Z" fill="#edbd5a" /><path d="M-62-112Q-52-97 0-97 52-97 62-112" fill="none" stroke={RED} strokeWidth="3" strokeDasharray="5 3" />
      </>
    ),
  },
  Chullo: {
    covers: true,
    draw: () => (
      <>
        {[-1, 1].map((s) => <g key={s}><path d={`M${s * 30}-108H${s * 46}V-88L${s * 41}-70 ${s * 34}-88Z`} fill="#e8663c" /><path d={`M${s * 41}-70V-52`} stroke={GOLD} strokeWidth="2.500" /><circle cx={s * 41} cy="-50" r="4" fill={RED} /></g>)}
        <path d="M-42-102Q-40-136 0-152 40-136 42-102 0-112-42-102Z" fill={RED} /><circle cy="-152" r="5.500" fill={GOLD} />
        <path d="M-37-122Q0-134 37-122" fill="none" stroke="#1f9c8a" strokeWidth="8" /><path d="M-36-121l6-5 6 2 6-6 6 2 6-5 6 0 6 0 6 5 6-2 6 6 6-2 6 5" fill="none" stroke={WHITE} strokeWidth="2" /><path d="M-41-107Q0-117 41-107" fill="none" stroke={GOLD} strokeWidth="4" />
      </>
    ),
  },
  'Chola bowler': {
    covers: true,
    draw: () => (
      <>
        <path d="M-27-111C-31-154 31-154 27-111Z" fill="#6b432b" /><path d="M-28-119Q0-126 28-119V-109H-28Z" fill="#3a2317" /><path d="M27-117q7-3 8 4-4 5-8 2Z" fill="#3a2317" />
        <path d="M-42-113Q-36-107 0-109 36-107 42-113 42-100 0-100-42-100-42-113Z" fill="#7f5237" />
      </>
    ),
  },
  'Huaso hat': {
    covers: true,
    draw: () => (
      <><path d="M-31-108V-131Q0-137 31-131V-108Z" fill="#e2cb93" /><path d="M-31-119Q0-125 31-119V-106H-31Z" fill={DARK} /><ellipse cy="-106" rx="63" ry="8" fill="#f0dca9" /><path d="M-60-104Q0-93 60-104M-50-107Q0-116 50-107" fill="none" stroke="#c2a765" strokeWidth="1.600" /></>
    ),
  },
  Fez: {
    covers: true,
    draw: () => (
      <><path d="M-36-104-28-143Q0-149 28-143L36-104Q0-114-36-104Z" fill="#b01f30" /><ellipse cy="-143" rx="28" ry="4.500" fill="#cf3345" /><path d="M0-143Q26-146 33-134L36-116" fill="none" stroke={DARK} strokeWidth="2.200" /><path d="M33-118H39L41-103H32Z" fill={DARK} /></>
    ),
  },
  'Fila cap': {
    covers: true,
    draw: () => (
      <>
        <path d="M-39-103C-42-134-30-145-8-147 18-151 48-146 53-128 55-116 47-112 39-114V-103Q0-113-39-103Z" fill="#2f6fb5" /><path d="M39-114Q36-132 12-140" fill="none" stroke="#1d4a80" strokeWidth="2.500" />
        <path d="M-39-106Q0-116 39-106" fill="none" stroke={GOLD} strokeWidth="4" /><path d="M-34-120l6-6 6 5 6-6 6 5 6-6 6 5 6-5 6 6 6-4 6 6" fill="none" stroke={WHITE} strokeWidth="2.200" />
      </>
    ),
  },
  Kofia: {
    covers: true,
    draw: () => (
      <>
        <path d="M-39-102-36-134Q0-146 36-134L39-102Q0-113-39-102Z" fill={WHITE} /><path d="M-36-134Q0-124 36-134 0-146-36-134Z" fill="#e6dfd0" />
        {at([[-29, -117, -6], [-15, -120, -3], [0, -121], [15, -120, 3], [29, -117, 6]], () => <><path d="M0-6 5 0 0 6-5 0Z" fill="none" stroke="#c08a2c" strokeWidth="1.800" /><circle r="1.500" fill="#1f9c8a" /></>)}<path d="M-39-106Q0-117 39-106" fill="none" stroke="#c08a2c" strokeWidth="2" />
      </>
    ),
  },
  'Cork hat': {
    covers: true,
    draw: () => (
      <>
        <path d="M-32-108Q-32-144-16-148-6-142 0-142 6-142 16-148 32-144 32-108Z" fill="#a98a58" /><path d="M-33-118Q0-124 33-118V-107H-33Z" fill="#5e4526" /><path d="M-60-110Q-30-117 0-117 30-117 60-110 52-97 0-97-52-97-60-110Z" fill="#c2a26c" />
        {[-56, -46, 46, 56].map((x, i) => <g key={x}><path d={`M${x}-107V${i % 3 ? -84 : -90}`} stroke="#efe6d2" strokeWidth="1.300" /><rect x={x - 3} y={i % 3 ? -86 : -92} width="6" height="8" rx="1.500" fill="#d8a566" stroke="#8a5f30" /></g>)}
      </>
    ),
  },
  Doppi: {
    covers: true,
    draw: () => (
      <>
        <path d="M-39-103-34-129-16-142H16L34-129 39-103Q0-113-39-103Z" fill="#1f2433" /><path d="M-34-129-16-142H16L34-129Q0-137-34-129Z" fill="#343b50" /><path d="M-18-134V-111M18-134V-111" stroke="#0f121c" strokeWidth="1.500" />
        {at([[-27, -118, -20], [0, -121], [27, -118, 20]], () => <path d="M-5 6Q-8-6 2-9 8-6 4-1 1 1 0-3-2 3 5 6Z" fill={WHITE} />)}<path d="M-38-105Q0-115 38-105" fill="none" stroke={WHITE} strokeWidth="2.500" strokeDasharray="3 2" />
      </>
    ),
  },
  'Dhaka topi': {
    covers: true,
    draw: (id) => {
      const cap = 'M-39-102-34-130Q-16-150 12-147 34-142 36-124L39-102Q0-113-39-102Z';
      return (
        <>
          <path d={cap} fill="#e85c74" /><clipPath id={`${id}topi`}><path d={cap} /></clipPath>
          <g clipPath={`url(#${id}topi)`}>{[-30, -15, 0, 15, 30].flatMap((x, c) => [-140, -128, -116, -104].map((y, r) => <path key={`${x} ${y}`} d={`M${x + (r % 2) * 7}${y - 6}l6 6-6 6-6-6Z`} fill={[DARK, WHITE, '#f29a3d'][(c + r) % 3]} />))}</g>
          <path d="M-34-130Q0-118 36-126" fill="none" stroke="#7b2238" strokeWidth="2.200" />
        </>
      );
    },
  },
  'Cordobés hat': {
    covers: true,
    draw: () => (
      <>
        <path d="M-33-108-31-141Q0-148 31-141L33-108Z" fill="#2b2733" /><path d="M-31-141Q0-134 31-141" fill="none" stroke="#4b4558" strokeWidth="2" /><path d="M-33-117Q0-111 33-117V-107H-33Z" fill={RED} />
        <path d="M-63-108Q0-119 63-108 60-99 0-99-60-99-63-108Z" fill="#37313f" /><path d="M-60-105Q0-98 60-105" fill="none" stroke="#1d1a24" strokeWidth="2" />
      </>
    ),
  },
  'Florentine straw hat': {
    covers: true,
    draw: () => (
      <>
        <path d="M-35-106Q-36-143 0-144 36-143 35-106Z" fill="#f0d48a" /><path d="M-32-126Q0-134 32-126M-27-136Q0-142 27-136" fill="none" stroke="#cfa954" strokeWidth="1.800" strokeDasharray="4 2" />
        <path d="M-35-119Q0-126 35-119V-106Q0-112-35-106Z" fill="#c43b50" />
        <path d="M-64-101Q-40-116 0-114 40-116 64-101 50-91 0-100-50-91-64-101Z" fill="#f7e0a0" /><path d="M-58-101Q0-112 58-101" fill="none" stroke="#cfa954" strokeWidth="1.800" strokeDasharray="4 2" />
        {at([[22, -116], [33, -111], [28, -122]], (i) => flower([WHITE, '#ff9ec4', '#ffdf7a'][i], GOLD, 3.4))}
      </>
    ),
  },
  'Lajkonik hat': {
    covers: true,
    draw: () => (
      <>
        <path d="M-33-108Q-20-128-3-152H3Q20-128 33-108Z" fill={RED} /><path d="M-22-122Q0-114 22-122M-13-136Q0-130 13-136" fill="none" stroke={GOLD} strokeWidth="3" />
        {at([[-14, -115], [0, -112], [14, -115], [0, -126]], () => <circle r="2.500" fill="#4fa3dc" />)}
        <path d="M4-165A8 8 0 1 0 8-153 7 7 0 0 1 4-165Z" fill={GOLD} />
        <path d="M-43-112Q0-124 43-112 47-104 42-98 0-108-42-98-47-104-43-112Z" fill={GOLD} /><path d="M-36-114-30-101M-20-117-14-104M-3-118 3-105M14-117 20-104M30-115 35-102" stroke="#2f8f5b" strokeWidth="4" strokeLinecap="round" />
      </>
    ),
  },
  'Sou’wester': {
    covers: true,
    draw: () => (
      <>
        <path d="M-40-104Q-40-144 0-146 40-144 40-104Z" fill="#ffc932" /><path d="M0-146V-110M-20-140Q-26-124-25-108M20-140Q26-124 25-108" fill="none" stroke="#d99a14" strokeWidth="2" />
        <path d="M-41-110Q0-120 41-110 57-101 60-76 48-80 41-94 0-106-41-94-48-80-60-76-57-101-41-110Z" fill="#ffd65a" stroke="#d99a14" strokeWidth="1.800" strokeLinejoin="round" />
      </>
    ),
  },
  'Jester’s cap': {
    covers: true,
    draw: () => (
      <>
        <path d="M-40-103Q-42-136-14-140-40-150-60-128-66-118-62-106-52-122-40-116Z" fill={RED} /><path d="M40-103Q42-136 14-140 40-150 60-128 66-118 62-106 52-122 40-116Z" fill={WHITE} />
        <path d="M-40-103Q-38-140 0-142V-108Z" fill={RED} /><path d="M40-103Q38-140 0-142V-108Z" fill={WHITE} /><path d="M-13-136Q-8-160 6-161 0-150 13-136 6-128 0-128-7-128-13-136Z" fill="#d3283c" /><path d="M0-128Q7-128 13-136 0-150 6-161 0-160-3-157 0-145 0-128Z" fill="#a51c2e" />
        <path d="M-42-110q7-8 14 0 7-8 14 0 7-8 14 0 7-8 14 0 7-8 14 0 7-8 14 0V-100Q0-110-42-100Z" fill={GOLD} />
        {at([[-62, -104], [62, -104], [7, -162]], () => <><circle r="5" fill={GOLD} stroke="#c98a1c" strokeWidth="1.500" /><path d="M-2.500 1H2.500" stroke="#7a4a10" strokeWidth="1.500" /></>)}
      </>
    ),
  },
  'Dalmatian cap': {
    covers: true,
    draw: () => (
      <>
        <path d="M-36-106-33-128Q0-138 33-128L36-106Q0-116-36-106Z" fill="#d6303f" /><path d="M-33-128Q0-119 33-128" fill="none" stroke="#a51c2e" strokeWidth="2.200" /><path d="M-35-111Q0-121 35-111" fill="none" stroke={DARK} strokeWidth="3.500" strokeDasharray="5 2" />
        <path d="M31-126Q41-124 41-112" fill="none" stroke={DARK} strokeWidth="2.500" /><path d="M36-114H46L48-92H45L44-98 42-91 40-98 38-91 35-93Z" fill={DARK} />
      </>
    ),
  },
  Capeline: {
    covers: true,
    draw: () => (
      <>
        <path d="M-64-105Q-30-126 0-127 30-126 64-105 40-95 0-102-40-95-64-105Z" fill="#f6e3ae" /><path d="M-54-105Q0-123 54-105M-38-110Q0-124 38-110M-22-116Q0-125 22-116" fill="none" stroke="#cda95a" strokeWidth="1.800" strokeDasharray="5 2" />
        <path d="M-29-113Q0-126 29-113L26-119Q0-131-26-119Z" fill={DARK} /><path d="M-8-122-22-131-20-119ZM8-122 22-131 20-119Z" fill={DARK} /><circle cy="-122" r="3.500" fill="#4b4558" />
      </>
    ),
  },
  'Elf hat': {
    covers: true,
    draw: () => (
      <>
        <path d="M-38-106Q-30-138 0-150 26-160 47-146 32-146 29-134 40-120 38-106Z" fill="#2f9a55" /><path d="M29-134Q14-140 4-134" fill="none" stroke="#1f7040" strokeWidth="2.500" strokeLinecap="round" />
        <path d="M-42-99-44-113-33-107-28-120-18-110-10-122-1-112 9-122 18-110 28-120 34-107 44-113 42-99Q0-110-42-99Z" fill={RED} /><circle cx="48" cy="-143" r="5.500" fill={GOLD} stroke="#c98a1c" strokeWidth="1.500" />
      </>
    ),
  },
  'Carapuça': {
    covers: true,
    draw: () => (
      <>
        <path d="M-3-134Q-2-152 7-164 11-164 9-158 4-148 5-134Z" fill="#23407c" /><path d="M-37-106Q-36-137 0-138 36-137 37-106Q0-117-37-106Z" fill="#2f55a4" />
        <path d="M0-138V-113M-19-133Q-23-120-22-110M19-133Q23-120 22-110" fill="none" stroke="#1c3468" strokeWidth="2" /><path d="M-38-106Q0-117 38-106" fill="none" stroke={RED} strokeWidth="5" strokeLinecap="round" />
      </>
    ),
  },
  Kumma: {
    covers: true,
    draw: () => (
      <>
        <path d="M-38-104-35-138Q0-148 35-138L38-104Q0-115-38-104Z" fill={WHITE} /><path d="M-35-138Q0-129 35-138" fill="none" stroke="#c9b48a" strokeWidth="2.200" />
        <path d="M-37-109Q0-120 37-109" fill="none" stroke="#b5762c" strokeWidth="2.500" strokeDasharray="3 2" /><path d="M-36-129Q0-120 36-129" fill="none" stroke="#b5762c" strokeWidth="2" strokeDasharray="3 2" />
        {at([[-27, -119], [-14, -117], [0, -116], [14, -117], [27, -119]], (i) => <><path d="M0-6Q5 0 0 6-5 0 0-6Z" fill={i % 2 ? '#2f7a8f' : '#c98a3c'} /><circle r="1.300" fill={WHITE} /></>)}
      </>
    ),
  },
  'Alsatian bow': {
    covers: true,
    draw: () => (
      <>
        <path d="M-37-104Q-36-134 0-136 36-134 37-104 0-116-37-104Z" fill={RED} /><path d="M-36-108Q0-119 36-108" fill="none" stroke={GOLD} strokeWidth="2.500" />
        <path d="M0-132Q-24-166-54-156-68-138-56-110-44-128 0-126Z" fill={DARK} /><path d="M0-132Q24-166 54-156 68-138 56-110 44-128 0-126Z" fill={DARK} />
        <path d="M-8-133Q-30-150-50-147M8-133Q30-150 50-147M-10-129Q-34-136-54-126M10-129Q34-136 54-126" fill="none" stroke="#4b4558" strokeWidth="2" strokeLinecap="round" /><path d="M-8-139Q0-143 8-139L7-121Q0-118-7-121Z" fill="#3a3448" />
      </>
    ),
  },
  Coppola: {
    covers: true,
    draw: () => (
      <>
        <path d="M-43-108Q-50-134-14-141 32-144 44-120 46-112 41-105 0-120-43-108Z" fill="#7d7466" /><path d="M-38-124Q-4-134 40-120M-28-134Q-20-122-22-113M4-142Q8-128 6-116M28-135Q30-124 28-112" fill="none" stroke="#5e5649" strokeWidth="1.800" />
        <path d="M-43-108Q0-122 41-105 30-97 0-101-30-101-46-94-49-103-43-108Z" fill="#5e5649" /><circle cx="-2" cy="-141.500" r="3" fill="#5e5649" />
      </>
    ),
  },
  Txapela: {
    covers: true,
    draw: () => (
      <>
        <path d="M-37-104Q-35-122 0-123 35-122 37-104 0-114-37-104Z" fill="#17141f" /><path d="M-58-116Q-54-138 2-141 50-140 56-122 52-110 0-117-44-116-52-108-58-110-58-116Z" fill={DARK} />
        <path d="M-50-121Q-38-133 0-135" fill="none" stroke="#5a5368" strokeWidth="2.500" strokeLinecap="round" /><path d="M2-140Q1-147 5-149" fill="none" stroke={DARK} strokeWidth="3.500" strokeLinecap="round" />
      </>
    ),
  },
  'Kukeri mask': {
    covers: true,
    draw: () => (
      <>
        <path d="M-30-124Q-60-130-58-160-46-142-22-136ZM30-124Q60-130 58-160 46-142 22-136Z" fill="#e9dcc0" stroke="#b59c6c" strokeWidth="1.800" strokeLinejoin="round" />
        <path d="M-42-90-46-110-40-124-30-136-16-143 0-146 16-143 30-136 40-124 46-110 42-90 36-103Q0-116-36-103Z" fill="#6d4a30" /><path d="M-38-116-30-128M-22-122-17-137M0-122V-140M22-122 17-137M38-116 30-128" stroke="#4d321e" strokeWidth="2.500" strokeLinecap="round" />
        <path d="M-38-106Q0-122 38-106L36-114Q0-130-36-114Z" fill={RED} />{at([[-26, -114], [-9, -118], [9, -118], [26, -114]], (i) => <circle r="3.200" fill={i % 2 ? WHITE : GOLD} />)}
        {at([[-15, -131], [15, -131]], () => <><circle r="6" fill={WHITE} /><circle r="2.600" fill={DARK} /></>)}
        {at([[-58, -160], [58, -160]], () => <circle r="3.500" fill={RED} />)}
      </>
    ),
  },
  Pagri: {
    covers: true,
    draw: () => (
      <>
        <path d="M34-116Q58-108 56-74L46-78Q46-98 32-106Z" fill="#d8402c" /><path d="M-43-106Q-52-138-12-149 38-152 45-124 47-112 42-103 0-118-43-106Z" fill="#f2682c" />
        <path d="M-46-118Q-10-144 34-142M-44-108Q0-138 45-126M-24-111Q14-130 45-114M-38-134Q-20-146 2-149" fill="none" stroke={GOLD} strokeWidth="3" /><path d="M-40-128Q-8-146 22-148" fill="none" stroke="#d8306f" strokeWidth="3" />
        <path d="M0-120Q-6-134 2-148 10-134 4-120Z" fill="#2f8f7a" /><circle cx="2" cy="-121" r="5" fill={GOLD} stroke="#c98a1c" strokeWidth="1.500" /><circle cx="2" cy="-121" r="2" fill={RED} />
      </>
    ),
  },
  'Herero hat': {
    covers: true,
    draw: () => (
      <>
        <path d="M-38-103Q-38-122-64-127-62-139-30-140 0-147 30-140 62-139 64-127 38-122 38-103 0-116-38-103Z" fill="#c8324a" /><path d="M-60-130Q-28-126 0-129 28-126 60-130" fill="none" stroke="#8f1d33" strokeWidth="2.500" />
        <path d="M-38-106Q0-119 38-106L38-114Q0-127-38-114Z" fill="#23407c" />{at([[-26, -114], [-13, -117.500], [0, -118.500], [13, -117.500], [26, -114]], () => <circle r="1.900" fill={GOLD} />)}
        {at([[-40, -134], [-20, -136], [0, -138], [20, -136], [40, -134]], () => <circle r="2.200" fill={WHITE} />)}
      </>
    ),
  },
  'Guard’s kepi': {
    covers: true,
    draw: () => (
      <>
        <path d="M-37-104-33-139Q0-149 33-139L37-104Q0-120-37-104Z" fill={DARK} /><path d="M-33-139Q0-149 33-139 0-130-33-139Z" fill="#4b4558" /><path d="M-36-111Q0-127 36-111" fill="none" stroke={GOLD} strokeWidth="2.500" /><path d="M-37-104Q0-120 37-104L44-94Q0-110-44-94Z" fill="#17141f" />
        <path d="M-2-138Q-16-156-7-172 2-184 12-176 6-168 11-160 13-148 3-138Z" fill={RED} /><path d="M0-141Q-6-158 3-173" fill="none" stroke="#f0697a" strokeWidth="1.800" strokeLinecap="round" /><circle cy="-129" r="6.500" fill={WHITE} /><path d="M-6.500-129A6.500 6.500 0 0 0 6.500-129Z" fill="#8fc4ee" /><circle cy="-129" r="6.500" fill="none" stroke={GOLD} strokeWidth="1.500" />
      </>
    ),
  },
  Barretina: {
    covers: true,
    draw: () => (
      <>
        <path d="M-41-101Q-45-134-12-146 28-156 52-128 60-116 57-98 46-92 42-102 46-118 38-122 40-112 41-101 0-116-41-101Z" fill="#c02638" /><path d="M-20-138Q14-150 44-126" fill="none" stroke="#8f1828" strokeWidth="2" strokeLinecap="round" /><path d="M-41-101Q0-118 41-101L41-110Q0-127-41-110Z" fill={DARK} />
      </>
    ),
  },
  'Polar hood': {
    covers: true,
    draw: () => (
      <>
        <path d="M-44-88Q-54-146 0-150 54-146 44-88L37-100Q34-116 0-118-34-116-37-100Z" fill="#e0742c" /><path d="M0-149V-128" stroke="#b5551a" strokeWidth="2" />
        {at([[-41, -90], [-42, -100], [-37, -110], [-28, -117], [-16, -121], [-4, -123], [8, -122.500], [20, -120], [31, -114.500], [39, -106], [42, -96], [41, -88]], (i) => <circle r={i % 2 ? 7.500 : 6.500} fill={i % 2 ? '#e6dac8' : '#cbb89e'} />)}
        <path d="M-27-125Q0-137 27-125L25-133Q0-144-25-133Z" fill={DARK} /><ellipse cx="-11" cy="-132" rx="8.500" ry="5" fill="#ffb84d" /><ellipse cx="11" cy="-132" rx="8.500" ry="5" fill="#ffb84d" /><path d="M-15-134-10-135M7-134 12-135" stroke={WHITE} strokeWidth="1.800" strokeLinecap="round" />
      </>
    ),
  },
  'Goliard hat': {
    covers: true,
    draw: () => (
      <>
        <path d="M-41-102Q-40-138 0-140 38-138 41-102L62-104Q52-118 0-120-30-118-41-102Z" fill={RED} /><path d="M-41-103Q-38-122 6-121 48-119 66-103 40-112 0-111-28-110-41-103Z" fill="#a01c2e" /><path d="M-22-130Q0-138 22-130" fill="none" stroke="#f0697a" strokeWidth="2" strokeLinecap="round" />
        {at([[-26, -118], [-10, -126], [10, -128]], (i) => <><circle r="4" fill={[GOLD, '#4fae62', '#6fa8e4'][i]} /><circle r="1.600" fill={WHITE} /></>)}<path d="M26-126V-116" stroke={GOLD} strokeWidth="1.500" /><circle cx="26" cy="-113" r="3.200" fill={GOLD} />
      </>
    ),
  },
  'Dwarf cap': {
    covers: true,
    draw: () => (
      <>
        <path d="M-41-102Q-32-136-6-164 6-178 22-172 12-162 18-150 34-128 41-102 0-118-41-102Z" fill="#b0723c" /><path d="M-26-126Q-14-146 2-160M10-150Q24-132 30-116" fill="none" stroke="#e8b678" strokeWidth="2.500" strokeLinecap="round" /><path d="M-43-101Q0-119 43-101L42-111Q0-129-42-111Z" fill="#8a5527" />
        {at([[-28, -113], [-14, -117.500], [0, -119], [14, -117.500], [28, -113]], () => <circle r="2.200" fill={GOLD} />)}
      </>
    ),
  },
  'Traffic cone': {
    covers: true,
    draw: () => (
      <>
        <path d="M-31-112-7-182Q0-186 7-182L31-112Q0-122-31-112Z" fill="#f2702c" /><path d="M-23.500-134-16.500-154Q0-159 16.500-154L23.500-134Q0-142-23.500-134Z" fill={WHITE} /><path d="M16-116 5-182 7-182 31-112Z" fill="#180b34" opacity=".14" />
        <path d="M-50-105-36-114Q0-124 36-114L50-105Q48-98 42-99 0-114-42-99-48-98-50-105Z" fill="#d85618" />
      </>
    ),
  },
  'Nutcracker hat': {
    covers: true,
    draw: () => (
      <>
        <path d="M-34-107-37-152H37L34-107Q0-120-34-107Z" fill={RED} /><path d="M-38-152-30-162-20-152-10-164 0-152 10-164 20-152 30-162 38-152V-144H-38Z" fill={GOLD} />{at([[-30, -162], [-10, -164], [10, -164], [30, -162]], () => <circle r="2.500" fill={WHITE} />)}
        <path d="M-35-105Q0-120 35-105L42-96Q0-111-42-96Z" fill={DARK} /><path d="M-35-106Q0-121 35-106" fill="none" stroke={GOLD} strokeWidth="3" /><path d="M0-141 9-130 0-119-9-130Z" fill={GOLD} /><path d="M0-136 5-130 0-124-5-130Z" fill="#2f7a4c" />
      </>
    ),
  },
  'Stovepipe hat': {
    covers: true,
    draw: () => (
      <>
        <path d="M-32-108-34-182Q0-190 34-182L32-108Q0-120-32-108Z" fill="#231f2c" /><ellipse cy="-182" rx="34" ry="5" fill="#3b3548" /><path d="M-32.500-110Q0-122 32.500-110L33-123Q0-135-33-123Z" fill="#4b4558" /><path d="M-24-130-25-176" stroke="#5a5368" strokeWidth="3" strokeLinecap="round" />
        <path d="M-56-106Q0-128 56-106 50-98 40-101 0-116-40-101-50-98-56-106Z" fill="#231f2c" />
      </>
    ),
  },
  Kalpak: {
    covers: true,
    draw: () => (
      <>
        <path d="M-37-108Q-30-146 0-172 30-146 37-108 0-122-37-108Z" fill={WHITE} /><path d="M0-172V-120M-20-142Q-14-128-14-117M20-142Q14-128 14-117" fill="none" stroke="#2f7ea6" strokeWidth="2" />{at([[-9, -132], [9, -132]], (i) => <path d={i ? 'M-3 7Q-6-2 1-4 5-2 2 1' : 'M3 7Q6-2-1-4-5-2-2 1'} fill="none" stroke={GOLD} strokeWidth="2" strokeLinecap="round" />)}
        <path d="M-44-99-50-118Q-22-128-6-122L0-110 6-122Q22-128 50-118L44-99Q0-117-44-99Z" fill="#2f9ab0" /><path d="M-46-112Q-24-120-8-115M46-112Q24-120 8-115" fill="none" stroke={GOLD} strokeWidth="2" /><circle cy="-173" r="4" fill={GOLD} />
      </>
    ),
  },
  Telpek: {
    covers: true,
    draw: () => (
      <>
        <path d="M-42-104Q-56-140-28-154 0-164 28-154 56-140 42-104 0-122-42-104Z" fill="#efe4d0" />
        {at([[-45, -106], [-49, -118], [-48, -131], [-41, -143], [-29, -152], [-15, -157], [0, -159], [15, -157], [29, -152], [41, -143], [48, -131], [49, -118], [45, -106], [-33, -110], [-20, -114], [-7, -116], [7, -116], [20, -114], [33, -110], [-32, -128], [-16, -134], [0, -136], [16, -134], [32, -128], [-24, -144], [-8, -148], [8, -148], [24, -144]], (i) => <><circle r="8" fill={i % 2 ? '#f8f0e0' : '#e6d8c0'} /><path d="M-4 1Q0 6 4 1" fill="none" stroke="#bfae92" strokeWidth="1.600" /></>)}
      </>
    ),
  },
  'Felt hat': {
    covers: true,
    draw: () => (
      <>
        <path d="M-38-103Q-40-148 0-152 40-148 38-103 0-118-38-103Z" fill="#a8825c" /><path d="M-30-124Q-28-142 0-145" fill="none" stroke="#c9a57e" strokeWidth="3" strokeLinecap="round" /><path d="M-38-104Q0-119 38-104M-38-110Q0-125 38-110" fill="none" stroke="#7d5c3a" strokeWidth="2" /><circle cx="-14" cy="-131" r="1.500" fill="#7d5c3a" /><circle cx="16" cy="-136" r="1.500" fill="#7d5c3a" />
      </>
    ),
  },
  Blangkon: {
    covers: true,
    draw: () => (
      <>
        <path d="M-41-101Q-46-138 0-141 46-138 41-101 0-118-41-101Z" fill="#4a2a1c" /><path d="M-41-103Q-20-134 0-116 20-134 41-103 0-119-41-103Z" fill="#6d3f26" /><path d="M-36-112Q-18-134 0-117 18-134 36-112" fill="none" stroke={GOLD} strokeWidth="1.800" />
        {at([[-26, -126], [-12, -133], [2, -135], [16, -132], [28, -125], [-20, -115], [20, -115]], () => <><path d="M0-4 3.500 0 0 4-3.500 0Z" fill="none" stroke="#e8c48c" strokeWidth="1.500" /><circle r="1" fill="#e8c48c" /></>)}<circle cx="42" cy="-110" r="7" fill="#4a2a1c" /><circle cx="42" cy="-110" r="3" fill="#6d3f26" />
      </>
    ),
  },
  'Sombrero vueltiao': {
    covers: true,
    draw: () => (
      <>
        <path d="M-31-110-28-141Q-14-150 0-142 14-150 28-141L31-110Q0-122-31-110Z" fill="#f2e6c8" /><path d="M-30-118Q0-130 30-118M-29-128Q0-140 29-128" fill="none" stroke={DARK} strokeWidth="4" /><path d="M-29-123Q0-135 29-123" fill="none" stroke={DARK} strokeWidth="2.500" strokeDasharray="3 3" />
        <path d="M-66-112Q-40-120 0-122 40-120 66-112 56-96 40-100 0-114-40-100-56-96-66-112Z" fill="#f2e6c8" /><path d="M-60-109Q-34-114 0-117 34-114 60-109M-52-102Q-26-109 0-111.500 26-109 52-102" fill="none" stroke={DARK} strokeWidth="2.600" /><path d="M-56-105.500Q-30-111.500 0-114.300 30-111.500 56-105.500" fill="none" stroke={DARK} strokeWidth="1.800" strokeDasharray="4 3" />
      </>
    ),
  },
  'Red tuque': {
    covers: true,
    draw: () => (
      <>
        <path d="M-40-104Q-40-146 0-150 40-146 40-104 0-120-40-104Z" fill={RED} /><path d="M-38-124Q0-138 38-124" fill="none" stroke={WHITE} strokeWidth="5" /><path d="M-38-124Q0-138 38-124" fill="none" stroke="#2f5fa8" strokeWidth="2" strokeDasharray="4 4" /><path d="M-42-102Q0-119 42-102L41-114Q0-131-41-114Z" fill={WHITE} />
        <path d="M-32-109V-117M-22-112V-120M-11-114V-122M0-115V-123M11-114V-122M22-112V-120M32-109V-117" stroke="#c9cfe2" strokeWidth="1.800" /><circle cy="-156" r="10" fill={WHITE} /><path d="M-5-160 5-152M5-160-5-152M0-164V-148" stroke="#d9dced" strokeWidth="1.600" />
      </>
    ),
  },
  Nemes: {
    covers: true,
    draw: () => (
      <>
        <path d="M-40-106Q-40-142 0-145 40-142 40-106L58-62Q50-54 38-58L39-98Q0-116-39-98L-38-58Q-50-54-58-62Z" fill={GOLD} /><g stroke="#2458a0" strokeWidth="4" fill="none"><path d="M-54-68-39-68M-51-78-39-78M-47-88-39-88M54-68 39-68M51-78 39-78M47-88 39-88" /><path d="M-36-124Q-22-136-14-142M36-124Q22-136 14-142M-39-112Q-30-122-22-125M39-112Q30-122 22-125" /></g>
        <path d="M-40-103Q0-121 40-103L40-111Q0-129-40-111Z" fill="#e8a02c" /><path d="M-3-118Q-9-128-5-138 0-146 5-138 9-128 3-118Z" fill="#2f9a8a" /><circle cy="-139" r="3" fill={RED} />
      </>
    ),
  },
  'Carnival plumes': {
    covers: true,
    draw: () => (
      <>
        {at([[0, -118, -62], [0, -118, -46], [0, -118, -31], [0, -118, -15], [0, -118, 0], [0, -118, 15], [0, -118, 31], [0, -118, 46], [0, -118, 62]], (i) => <><path d="M0 0Q-9-32 0-62 9-32 0 0Z" fill={['#2fa88a', '#f2832e', '#e84a8a'][i % 3]} /><path d="M0-4V-54" stroke={WHITE} strokeOpacity=".6" strokeWidth="1.400" /><circle cy="-52" r="4" fill={GOLD} /></>)}
        <path d="M-41-102Q-38-126 0-140 38-126 41-102 0-118-41-102Z" fill={GOLD} />{at([[-26, -114], [-13, -120], [13, -120], [26, -114]], (i) => <circle r="3" fill={i % 2 ? RED : '#2fa88a'} />)}<path d="M0-136 7-126 0-116-7-126Z" fill={RED} />
      </>
    ),
  },
};
