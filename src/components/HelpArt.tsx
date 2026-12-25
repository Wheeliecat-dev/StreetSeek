import { t } from '../lib/language';
/** The drawings on the help page. The marks look the same as the ones in the game. */
const NIGHT = '#180b34';
const LAMP = '#ffc145';
const MIST = '#f5f1ff';
const LAND = '#5cb5a5';

/** The player's mark. */
const Guess = () => <><circle r="11" fill={NIGHT} /><circle r="7" fill="#e6dcff" stroke="#b99dff" strokeWidth="4.5" /><circle r="2.500" fill={NIGHT} /></>;
/** The right answer. */
const Answer = () => <><circle r="15" fill={LAMP} opacity=".4" /><circle r="8" fill={LAMP} stroke={NIGHT} strokeWidth="4" /></>;

function House({ x, width, height, wall, trim, flat }: { x: number; width: number; height: number; wall: string; trim: string; flat?: boolean }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path d={`M0 0V${-height}H${width}V0Z`} fill={wall} />
      <path d={flat ? `M-3 ${-height}v-7h${width + 6}v7Z` : `M-4 ${-height}L${width / 2} ${-height - 22}L${width + 4} ${-height}Z`} fill={trim} />
      {[0.18, 0.6].map((at) => <rect key={at} x={width * at} y={-height + 12} width={width * 0.22} height="14" rx="1.500" fill={LAMP} />)}
      <path d={`M${width / 2 - 6} 0v-16a6 6 0 0 1 12 0V0Z`} fill={NIGHT} />
    </g>
  );
}

const Scene = ({ children, box = '0 0 240 150' }: { children: React.ReactNode; box?: string }) => (
  <svg className="help-art" viewBox={box} preserveAspectRatio="xMidYMid slice" aria-hidden="true">{children}</svg>
);

const Cursor = () => <path d="M0 0v23l6-5 4 9 5-2-4-9h8Z" fill="#fff" stroke={NIGHT} strokeWidth="2.500" strokeLinejoin="round" />;

const MapLand = () => (
  <>
    <path d="M-10-10h260v170H-10Z" fill="#6a4bd0" />
    <path d="M-10 20q30-26 66-14t44 10q16 12 2 26t-22 34-14 30-22-14-10-30-44-12Z" fill={LAND} />
    <path d="M136 26q22-20 54-12t70-2v80q-30 4-42 22t-30 16-18-26-26-18-20-30Z" fill={LAND} />
    <path d="M92 124q18-8 28 4t-10 16-18-20Z" fill={LAND} />
  </>
);

export function PickScene() {
  return (
    <Scene>
      <rect width="240" height="150" fill="#33206a" />
      <g transform="translate(28 22)">
        <rect y="5" width="184" height="48" rx="13" fill={LAMP} /><rect width="184" height="48" rx="13" fill={MIST} />
        <text x="16" y="31" fontSize="19" fontWeight="900" fill={NIGHT}>{t('World')}</text>
        <circle cx="154" cy="24" r="17" fill="#6a4bd0" /><path d="M141 17q8-9 17-6l1 8-8 5-3 7-7-5ZM159 27l9-3q1 9-8 14Z" fill={LAND} />
      </g>
      <rect x="62" y="96" width="116" height="38" rx="19" fill="#b06f10" />
      <g className="help-press">
        <rect x="62" y="89" width="116" height="38" rx="19" fill={LAMP} />
        <text x="120" y="115" fontSize="19" fontWeight="900" textAnchor="middle" fill={NIGHT}>{t('Play')}</text>
      </g>
      <g className="help-press-cursor"><g transform="translate(150 110)"><Cursor /></g></g>
    </Scene>
  );
}

export function LookScene() {
  return (
    <Scene>
      <rect width="240" height="150" fill="#9fd8ee" />
      <g className="help-pan">
        <path d="M-90 104q60-44 130-14t120-16 150 20v30H-90Z" fill="#7cc8a8" />
        <g transform="translate(0 112)">
          <House x={-64} width={52} height={50} wall="#a48ce0" trim="#6a4bd0" />
          <House x={-6} width={46} height={66} wall="#ff9ec4" trim="#d94c5c" flat />
          <House x={72} width={58} height={46} wall={MIST} trim="#e0567a" />
          <House x={136} width={48} height={70} wall="#7c60c6" trim="#cbb9f5" flat />
          <House x={222} width={56} height={54} wall="#ffb27a" trim="#b5652f" />
          <circle cx="56" cy="-32" r="15" fill="#2f8075" /><path d="M56-20V0M204-20V0" stroke="#6b3f2a" strokeWidth="5" /><circle cx="204" cy="-36" r="18" fill="#2f8075" />
        </g>
        <path d="M-90 112h430v40H-90Z" fill="#4a4366" /><path d="M-90 132h430" stroke={MIST} strokeWidth="4" strokeDasharray="22 16" />
      </g>
      <g className="help-hand"><g transform="translate(112 74) scale(1.150)"><Cursor /></g></g>
    </Scene>
  );
}

export function MarkScene() {
  return (
    <Scene>
      <MapLand />
      <g className="help-move">
        <g transform="translate(66 52)"><Guess /></g>
        <g transform="translate(72 58)"><Cursor /></g>
      </g>
    </Scene>
  );
}

export function LockScene({ score }: { score: string }) {
  return (
    <Scene>
      <MapLand />
      <path className="help-measure" d="M150 50 86 88" pathLength="1" stroke={MIST} strokeWidth="4" strokeLinecap="round" />
      <g transform="translate(150 50)"><Guess /></g>
      <g transform="translate(86 88)"><g className="help-found"><Answer /></g></g>
      <g transform="translate(168 112)"><g className="help-found">
        <rect x="-48" y="-18" width="96" height="36" rx="18" fill={NIGHT} />
        <text y="8" fontSize="21" fontWeight="900" textAnchor="middle" fill={LAMP}>{score}</text>
      </g></g>
    </Scene>
  );
}

/** The map behind the distance slider. */
export const PointsMap = () => (
  <Scene box="0 0 1000 170">
    <rect width="1000" height="170" fill="#6a4bd0" />
    <path d="M-10-10h210q50 24 22 56t-60 30-34 50-60 14-78 40Z" fill={LAND} />
    <path d="M300 180q-6-46 44-60t70-52 84-28 90 32 60 40 96 14 50 54Z" fill={LAND} />
    <path d="M690-10q10 40 62 44t84 34 84 10 90 20V-10Z" fill={LAND} />
    <path d="M880 134q30-18 58-4t-10 26-48-22Z" fill={LAND} />
  </Scene>
);

const TIP = '0 0 360 150';

export function SignsScene() {
  const shop = (x: number, wall: string, awning: string, sign: string, web: string) => (
    <g transform={`translate(${x} 0)`}>
      <rect y="12" width="164" height="124" fill={wall} />
      <rect x="10" y="22" width="144" height="32" rx="5" fill={NIGHT} />
      <text x="82" y="45" fontSize="20" fontWeight="900" textAnchor="middle" fill={LAMP}>{sign}</text>
      {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${10 + i * 24} 60h24v16a12 10 0 0 1-24 0Z`} fill={i % 2 ? MIST : awning} />)}
      <rect x="16" y="92" width="82" height="32" rx="3" fill="#b8f0e2" />
      <text x="57" y="115" fontSize="18" fontWeight="800" textAnchor="middle" fill={NIGHT}>{web}</text>
      <path d="M112 136V92h34v44Z" fill={NIGHT} /><circle cx="119" cy="115" r="2.500" fill={LAMP} />
    </g>
  );
  return (
    <Scene box={TIP}>
      <rect width="360" height="150" fill="#ffcf9e" />
      {shop(12, '#a48ce0', '#e0567a', 'PIEKARNIA', '.pl')}
      {shop(184, '#5cb5a5', '#6a4bd0', 'PADARIA', '.com.br')}
      <rect y="136" width="360" height="14" fill="#4a4366" />
    </Scene>
  );
}

const Car = ({ colour }: { colour: string }) => (
  <>
    <path d="M-20-15h11M9-15h11M-20 15h11M9 15h11" stroke={NIGHT} strokeWidth="6" strokeLinecap="round" />
    <rect x="-30" y="-14" width="60" height="28" rx="9" fill={colour} />
    <rect x="-17" y="-10" width="30" height="20" rx="5" fill={NIGHT} opacity=".75" /><rect x="-10" y="-10" width="15" height="20" fill={colour} />
    <path d="M28-9v4M28 5v4" stroke="#fff3cf" strokeWidth="4" strokeLinecap="round" />
  </>
);

/** Seen from above: both cars keep to their own left. */
export function TrafficScene() {
  return (
    <Scene box={TIP}>
      <rect width="360" height="150" fill="#5cb5a5" />
      <rect y="24" width="360" height="102" fill="#4a4366" />
      <path d="M0 30h360M0 120h360" stroke={MIST} strokeWidth="3" /><path d="M0 75h360" stroke={MIST} strokeWidth="4" strokeDasharray="24 18" />
      <g transform="translate(120 52)"><g className="help-car"><Car colour="#ff6f6f" /></g></g>
      <g transform="translate(240 98) rotate(180)"><g className="help-car second"><Car colour={LAMP} /></g></g>
    </Scene>
  );
}

export function LinesScene() {
  const road = (x: number, sky: string, ground: string, name: string, line: React.ReactNode) => (
    <g transform={`translate(${x} 0)`}>
      <rect width="180" height="150" fill={sky} /><rect y="58" width="180" height="92" fill={ground} />
      <path d="M80 58h20l62 92H18Z" fill="#4a4366" />{line}
      <rect x="35" y="12" width="110" height="30" rx="15" fill={NIGHT} /><text x="90" y="33" fontSize="16" fontWeight="800" textAnchor="middle" fill={MIST}>{name}</text>
    </g>
  );
  return (
    <Scene box={TIP}>
      {road(0, '#ffcf9e', '#d98f5c', t('Americas'), <path d="M88.500 58h1L87 150h-6ZM90.500 58h1L99 150h-6Z" fill={LAMP} />)}
      {road(180, '#9fd8ee', '#7cc8a8', t('Europe'), <path d="M89.300 62h1.400l.8 12h-3ZM88 82h4l1 18h-6ZM86.500 112h7l1.500 30h-10Z" fill={MIST} />)}
    </Scene>
  );
}

export function SunScene() {
  const half = (x: number, sky: string, ground: string, name: string, side: string) => (
    <g transform={`translate(${x} 0)`}>
      <rect width="180" height="150" fill={sky} />
      <g transform="translate(90 42)"><g className="help-rays"><path d="M0-32v64M-32 0h64M-22.600-22.600l45.200 45.200M22.600-22.600l-45.200 45.200" stroke={LAMP} strokeWidth="5" strokeLinecap="round" /></g><circle r="21" fill={LAMP} stroke={sky} strokeWidth="5" /></g>
      <path d="M0 104q90-26 180 0v46H0Z" fill={ground} />
      <path d="M90 78v9" stroke={NIGHT} strokeWidth="3" />
      <circle cx="90" cy="98" r="14" fill={NIGHT} /><text x="90" y="104.500" fontSize="17" fontWeight="900" textAnchor="middle" fill={MIST}>{side}</text>
      <text x="90" y="137" fontSize="16" fontWeight="800" textAnchor="middle" fill={NIGHT}>{name}</text>
    </g>
  );
  return <Scene box={TIP}>{half(0, '#9fd8ee', '#7cc8a8', t('Europe'), 'S')}{half(180, '#b8e4f2', '#eba46c', t('Australia'), 'N')}</Scene>;
}

export function LandScene() {
  return (
    <Scene box={TIP}>
      <rect width="120" height="150" fill="#cfe6f7" /><rect x="120" width="120" height="150" fill="#ffcf9e" /><rect x="240" width="120" height="150" fill="#9fe0dc" />
      <path d="M0 116q60-16 120 0v34H0Z" fill="#f5f1ff" /><path d="M120 116q60-16 120 0v34H120Z" fill="#e39a5a" /><path d="M240 116q60-16 120 0v34H240Z" fill="#c4553b" />
      {[[34, 1], [82, 0.75]].map(([x, s]) => (
        <g key={x} transform={`translate(${x} 118) scale(${s})`}><g className="tree"><path d="M0 0v-20" stroke="#6b3f2a" strokeWidth="8" /><path d="M0-94 20-58H12L28-34H18L34-12H-34L-18-34H-28L-12-58H-20Z" fill="#2f8075" /></g></g>
      ))}
      <g transform="translate(178 120)" fill="none" stroke="#3f9384" strokeLinecap="round" strokeLinejoin="round"><path d="M0 0V-76" strokeWidth="19" /><path d="M0-28H-26V-52M0-38H25V-62" strokeWidth="12" /></g>
      <g transform="translate(296 118)"><g className="tree">
        <path d="M0 0Q-10-40 6-76" fill="none" stroke="#8a5230" strokeWidth="9" strokeLinecap="round" />
        <path d="M6-76Q-22-104-42-68-20-82 6-76ZM6-76Q34-104 52-66 32-82 6-76ZM6-76Q-20-74-24-42-12-64 6-76ZM6-76Q32-72 32-40 22-62 6-76ZM6-76Q0-108 26-108 10-96 6-76Z" fill="#2f8075" />
        <circle cx="2" cy="-71" r="5" fill="#6b3f2a" /><circle cx="11" cy="-70" r="5" fill="#6b3f2a" />
      </g></g>
    </Scene>
  );
}

export function AnywayScene({ score }: { score: string }) {
  const half = (x: number, points: string, mark: React.ReactNode) => (
    <g transform={`translate(${x} 0)`}>
      <circle cx="90" cy="64" r="50" fill="#6a4bd0" />
      <path d="M50 42q16-24 40-26l10 16-16 12-6 20-20-8ZM84 78l20-6 14 14-14 26-14-10ZM108 40l26-2q8 18 4 32l-20-8Z" fill={LAND} />
      {mark}
      <text x="90" y="140" fontSize="22" fontWeight="900" textAnchor="middle" fill={points === '0' ? '#cbb9f5' : LAMP}>{points}</text>
    </g>
  );
  return (
    <Scene box={TIP}>
      <rect width="360" height="150" fill="#24114a" />
      {half(0, score, <g transform="translate(74 48)"><g className="help-bob"><Guess /></g></g>)}
      {half(180, '0', null)}
    </Scene>
  );
}

/** Drawn, because the font has no arrows that point left and right. */
export const Arrow = ({ turn }: { turn: number }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V5M5 11.500 12 4.500l7 7" transform={`rotate(${turn} 12 12)`} fill="none" stroke="currentColor" strokeWidth="3.500" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

export const MiniCompass = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill={NIGHT} /><g className="help-needle"><path d="M24 6l7 18H17Z" fill={LAMP} /><path d="M24 42l7-18H17Z" fill={MIST} /></g></svg>
);
