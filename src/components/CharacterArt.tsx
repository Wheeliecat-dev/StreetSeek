import { useId } from 'react';
import { CLOTHES_COLOURS, HAIR_COLOURS, PARTS, SKINS, type Character } from '../lib/character';
import { COSTUMES, FOLK_HATS } from './Costumes';
import '../character.css';

const INK = '#2a1a3f';

/** Hair behind the head. Styles without any are left out. */
const BACK: Record<number, string> = {
  2: 'M-43-94C-43-146 43-146 43-94V-70Q43-58 31-58H-31Q-43-58-43-70Z',
  3: 'M-43-94C-43-146 43-146 43-94L47-42Q46-32 34-34H-34Q-46-32-47-42Z',
};
/** Hair over the forehead. */
const FRONT: Record<number, string> = {
  0: 'M-40-90C-46-142 34-150 40-90Q35-104 24-109Q4-100-22-111Q-35-104-40-90Z',
  1: 'M-40-88-49-108-37-112-42-130-24-126-20-146-4-132 9-149 17-130 35-136 34-117 48-112 40-88Q35-102 26-107L14-101 5-110-7-101-18-110-29-102Q-36-98-40-88Z',
  2: 'M-41-84C-46-142 46-142 41-84Q38-100 34-103H-34Q-38-100-41-84Z',
  3: 'M-41-82C-46-142 46-142 41-82Q36-104 6-116Q-30-108-41-82Z',
  4: 'M-40-90C-44-140 44-140 40-90Q30-112 0-113Q-30-112-40-90Z',
  6: 'M-40-88C-44-140 44-140 40-88Q34-108 0-116Q-34-108-40-88Z',
};
const CURLS = [[-37, -92, 11], [-36, -108, 13], [-23, -120, 14], [-6, -126, 15], [12, -124, 15], [27, -115, 14], [37, -101, 12], [39, -88, 9]];

function HairBack({ style, colour }: { style: number; colour: string }) {
  return (
    <g fill={colour}>
      {BACK[style] && <path d={BACK[style]} />}
      {style === 4 && <circle cy="-137" r="15" />}
      {style === 5 && <circle cy="-98" r="43" />}
      {style === 6 && [-1, 1].map((s) => <ellipse key={s} cx={s * 50} cy="-84" rx="13" ry="21" transform={`rotate(${s * -14} ${s * 50} -84)`} />)}
    </g>
  );
}

function HairFront({ style, colour }: { style: number; colour: string }) {
  return (
    <g fill={colour}>
      {FRONT[style] && <path d={FRONT[style]} />}
      {style === 5 && CURLS.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} />)}
      {style === 6 && [-1, 1].map((s) => <circle key={s} cx={s * 41} cy="-99" r="5" fill="#ffc145" />)}
    </g>
  );
}

const Eye = ({ x, r = 5 }: { x: number; r?: number }) => (
  <><ellipse cx={x} cy="-86" rx={r} ry={r * 1.25} fill={INK} /><circle cx={x + 1.6} cy="-88.5" r={r * 0.34} fill="#fff" /></>
);
const line = { fill: 'none', stroke: INK, strokeWidth: 3.2, strokeLinecap: 'round' } as const;

function Face({ face }: { face: number }) {
  const closed = face === 3;
  return (
    <>
      <g fill="#ff6f7d" opacity=".38"><ellipse cx="-25" cy="-75" rx="7" ry="4.5" /><ellipse cx="25" cy="-75" rx="7" ry="4.5" /></g>
      <g className={closed ? undefined : 'character-eyes'}>
        {closed ? <path d="M-21-86q6 6 12 0M9-86q6 6 12 0" {...line} /> : (
          <>
            <Eye x={-15} r={face === 4 ? 6 : 5} />
            {face === 2 ? <path d="M9-85q6-6 12 0" {...line} /> : <Eye x={15} r={face === 4 ? 6 : 5} />}
          </>
        )}
      </g>
      {(face === 0 || face === 2) && <path d="M-8-74q8 8 16 0" {...line} />}
      {face === 3 && <path d="M-5-73q5 5 10 0" {...line} />}
      {face === 1 && <><path d="M-11-76h22q-1 13-11 13t-11-13Z" fill={INK} /><path d="M-9-76h18l-1 4H-8Z" fill="#fff" /></>}
      {face === 4 && <ellipse cy="-71" rx="4.5" ry="5.5" fill={INK} />}
      {face === 5 && <><path d="M-1-73h9v5a4.5 4.5 0 0 1-9 0Z" fill="#ff6f7d" /><path d="M-9-74q9 4 18-1" {...line} /></>}
    </>
  );
}

function Clothes({ style, colour, clip }: { style: number; colour: string; clip: string }) {
  const body = style === 4 ? 'M-15-62H15L30-18Q0-9-30-18Z' : 'M-16-62H16Q23-60 24-46V-17H-24V-46Q-23-60-16-62Z';
  const shirt = style === 3 ? '#f5f1ff' : colour;
  return (
    <>
      <g stroke={shirt} strokeWidth="12" strokeLinecap="round" fill="none"><path d="M-20-52-29-37" /><path className="character-arm" d="M20-52 29-37" /></g>
      <path d={body} fill={shirt} />
      <clipPath id={clip}><path d={body} /></clipPath>
      <g clipPath={`url(#${clip})`}>
        {style === 1 && <path d="M-30-49H30M-30-36H30M-30-23H30" stroke={colour === '#f5f1ff' ? '#ff6f6f' : '#f5f1ff'} strokeWidth="5" />}
        {style === 3 && <path d="M-24-17V-34H-15V-62H-8V-44H8V-62H15V-34H24V-10H-24Z" fill={colour} />}
        <path d="M10-64H34V-8H16Q20-36 10-64Z" fill="#180b34" opacity=".1" />
      </g>
      {style === 2 && (
        <>
          <path d="M-20-60Q0-46 20-60Q18-50 0-47Q-18-50-20-60Z" fill="#180b34" opacity=".22" />
          <path d="M-6-49v10M6-49v10" stroke="#f5f1ff" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M-13-30h26l3 11h-32Z" fill="#180b34" opacity=".16" />
        </>
      )}
      {style === 3 && [-11, 11].map((x) => <circle key={x} cx={x} cy="-43" r="2.5" fill="#ffc145" />)}
      {style === 4 && <path d="M-19-41Q0-35 19-41" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="3.5" />}
      {style === 5 && <path d="M0-28C-17-40-7-50 0-42C7-50 17-40 0-28Z" fill={colour === '#ff6f6f' ? '#f5f1ff' : '#ff4f6d'} />}
    </>
  );
}

/** Hats that fit over the head, so hair must not stick out above them. */
const COVERS = [1, 2, 3];

function Hat({ hat }: { hat: number }) {
  if (hat === 1) {
    return <><path d="M-41-102C-42-144 42-144 41-102Z" fill="#ff6f6f" /><path d="M-10-103Q30-112 60-99Q54-91 30-94Q8-97-10-95Z" fill="#d94c5c" /><circle cy="-133" r="4" fill="#d94c5c" /></>;
  }
  if (hat === 2) {
    return <><circle cy="-140" r="10" fill="#f5f1ff" /><path d="M-40-106C-42-146 42-146 40-106Z" fill="#4f8df0" /><rect x="-44" y="-112" width="88" height="14" rx="7" fill="#f5f1ff" /></>;
  }
  if (hat === 3) {
    return <><path d="M-31-106C-33-134-22-143-10-139Q0-135 10-139C22-143 33-134 31-106Z" fill="#c99a5b" /><path d="M-32-114H32V-104H-32Z" fill="#7a4c2c" /><ellipse cy="-103" rx="58" ry="8" fill="#dcb072" /></>;
  }
  if (hat === 4) {
    return (
      <g transform="translate(27 -116)">
        {[0, 72, 144, 216, 288].map((a) => <circle key={a} cy="-8" r="7" fill="#ff9ec4" transform={`rotate(${a})`} />)}
        <circle r="5.5" fill="#ffc145" />
      </g>
    );
  }
  if (hat === 5) {
    return <><path d="M-42-90C-46-148 46-148 42-90" fill="none" stroke="#3b2a63" strokeWidth="7" />{[-1, 1].map((s) => <g key={s}><rect x={s * 42 - 8} y="-101" width="16" height="28" rx="8" fill="#ff6f6f" /><rect x={s * 47 - 3} y="-96" width="6" height="18" rx="3" fill="#d94c5c" /></g>)}</>;
  }
  if (hat === 6) {
    return <><path d="M-26-118-31-148-14-134 0-154 14-134 31-148 26-118Q0-111-26-118Z" fill="#ffc145" /><circle cy="-126" r="4" fill="#ff6f6f" />{[-14, 14].map((x) => <circle key={x} cx={x} cy="-125" r="3" fill="#5cc8e0" />)}</>;
  }
  return null;
}

function Glasses({ glasses }: { glasses: number }) {
  if (glasses === 1) {
    return <g fill="#fff" fillOpacity=".22" stroke={INK} strokeWidth="3"><circle cx="-15" cy="-86" r="11.5" /><circle cx="15" cy="-86" r="11.5" /><path d="M-3.5-87q3.5-3 7 0M-26-88l-11-3M26-88l11-3" fill="none" /></g>;
  }
  if (glasses === 2) {
    return <g fill="#fff" fillOpacity=".22" stroke="#d94c5c" strokeWidth="3.5"><rect x="-28" y="-96" width="24" height="19" rx="5" /><rect x="4" y="-96" width="24" height="19" rx="5" /><path d="M-4-88h8M-28-90l-9-2M28-90l9-2" fill="none" /></g>;
  }
  if (glasses === 3) {
    return <g><path d="M-37-93H37" stroke={INK} strokeWidth="4" /><path d="M-29-95H-3V-87Q-5-76-16-76T-29-87ZM3-95H29V-87Q27-76 16-76T3-87Z" fill={INK} /><path d="M-24-91-18-91-23-83ZM8-91 14-91 9-83Z" fill="#fff" opacity=".35" /></g>;
  }
  return null;
}

/** The whole character, with its feet at the bottom middle of the picture, or only its head. */
export function CharacterArt({ character, label, head = false }: { character: Character; label?: string; head?: boolean }) {
  const id = useId();
  const skin = SKINS[character.skin];
  const hair = HAIR_COLOURS[character.hairColour];
  const colour = CLOTHES_COLOURS[character.clothesColour];
  const costume = COSTUMES[PARTS.clothes[character.clothes]];
  const folkHat = FOLK_HATS[PARTS.hat[character.hat]];
  const tucked = COVERS.includes(character.hat) || folkHat?.covers ? `url(#${id}hat)` : undefined;
  const legs = costume ? costume.legs ?? skin : character.clothes === 4 ? skin : character.clothes === 3 ? colour : '#4a5a9e';
  return (
    <svg className="character" viewBox={head ? '-64 -158 128 108' : '-65 -160 130 164'} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <clipPath id={`${id}hat`}><path d="M-70-106H70V0H-70Z" /></clipPath>
      <ellipse rx="30" ry="4" fill="#180b34" opacity=".35" />
      <g className="character-body">
        <path d="M-11-22V-6M11-22V-6" stroke={legs} strokeWidth="13" />
        <path d="M-22 0v-3q1-7 11-7 7 0 7 6v4ZM22 0v-3q-1-7-11-7-7 0-7 6v4Z" fill="#f5f1ff" />
        <path d="M-22 0v-3H-4v3ZM22 0v-3H4v3Z" fill="#e0567a" />
        <g className="character-top">
          <g clipPath={tucked}><HairBack style={character.hair} colour={hair} /></g>
          <circle cx="-31" cy="-34" r="6.5" fill={skin} />
          <circle className="character-arm" cx="31" cy="-34" r="6.5" fill={skin} />
          {costume ? costume.draw({ colour, skin, id }) : <Clothes style={character.clothes} colour={colour} clip={`${id}body`} />}
          <g className="character-head">
            <circle cx="-39" cy="-84" r="7" fill={skin} /><circle cx="39" cy="-84" r="7" fill={skin} />
            <rect x="-39" y="-124" width="78" height="68" rx="34" fill={skin} />
            <Face face={character.face} />
            <g clipPath={tucked}><HairFront style={character.hair} colour={hair} /></g>
            <Glasses glasses={character.glasses} />
            {folkHat ? folkHat.draw(id) : <Hat hat={character.hat} />}
          </g>
        </g>
      </g>
    </svg>
  );
}
