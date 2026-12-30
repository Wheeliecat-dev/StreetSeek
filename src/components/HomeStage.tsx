import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { Globe, type GlobeFocus } from '../lib/globe';
import { readCharacter } from '../lib/character';
import { t } from '../lib/language';
import type { GameData, LatLng } from '../types/game';
import { CharacterArt } from './CharacterArt';
import { PlanetTown } from './PlanetTown';

export interface Resident { username: string; character: string | null; country: string; at: LatLng }

/** Characters closer together than this many degrees stand side by side. */
const NEAR = 9;
const STEP = 62;

/**
 * Finds everybody a place to stand. Close ones gather around the first of them, which is the player
 * at home: those from the west on the left, the others on the right, two on each side and then a row behind.
 */
function standing(residents: Resident[]) {
  const groups: { at: LatLng; left: number; right: number }[] = [];
  return residents.map((resident) => {
    const { lat, lng } = resident.at;
    const group = groups.find(({ at }) =>
      Math.hypot(lat - at.lat, (((lng - at.lng + 540) % 360) - 180) * Math.cos(lat * Math.PI / 180)) < NEAR);
    if (!group) {
      groups.push({ at: resident.at, left: 0, right: 0 });
      return { ...resident, shift: { x: 0, y: 0 } };
    }
    const west = lng === group.at.lng ? group.left < group.right : lng < group.at.lng;
    const place = west ? group.left++ : group.right++;
    const x = STEP * (1 + (place % 2)) * (west ? -1 : 1);
    return { ...resident, at: group.at, shift: { x, y: -44 * Math.floor(place / 2) } };
  });
}

interface Props {
  data: GameData;
  focus: GlobeFocus | null;
  /** The player's character and the country it stands on. */
  resident: Resident | null;
  friends: Resident[];
  onFriend: (username: string) => void;
  /** The part of the page the globe should rise from. */
  space: RefObject<HTMLElement | null>;
}

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The sky and the turning globe behind the whole home screen. */
export function HomeStage({ data, focus, resident, friends, onFriend, space }: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const globe = useRef<Globe>(null);
  const elements = useRef(new Map<string, HTMLElement>());
  const everybody = useMemo(() => standing([...(resident ? [resident] : []), ...friends]), [resident, friends]);
  const own = resident?.username;
  const keep = (username: string) => (element: HTMLElement | null) => {
    if (element) elements.current.set(username, element);
    else elements.current.delete(username);
  };

  useEffect(() => {
    const instance = (globe.current = new Globe(canvas.current!, data, reducedMotion()));
    const element = stage.current!;
    const layout = () => {
      if (!space.current) return;
      // Offsets, unlike getBoundingClientRect, ignore the entrance animation.
      const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = space.current;
      const radius = Math.min(offsetWidth * 0.5, offsetHeight * 0.62, 470);
      const x = offsetLeft + offsetWidth / 2;
      const top = offsetTop + Math.max(radius * 0.42, offsetHeight * 0.36);
      const bottom = offsetTop + offsetHeight;
      element.style.setProperty('--x', `${x}px`);
      element.style.setProperty('--y', `${top + radius}px`);
      element.style.setProperty('--r', `${radius}px`);
      instance.layout({
        width: element.offsetWidth, height: element.offsetHeight, x, y: top + radius, radius,
        targetY: top + Math.min(radius, bottom - top) * 0.5,
      });
    };
    const observer = new ResizeObserver(layout);
    observer.observe(element);
    observer.observe(space.current!);
    const look = (e: PointerEvent) => instance.look((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    addEventListener('pointermove', look);
    return () => {
      removeEventListener('pointermove', look);
      observer.disconnect();
      instance.destroy();
    };
  }, [data, space]);

  useEffect(() => globe.current?.setFocus(focus), [focus, data]);

  useEffect(() => globe.current?.setHome(resident && resident.at), [resident, data]);
  useEffect(() => globe.current?.setResidents(
    everybody.map((r) => ({ ...r, element: elements.current.get(r.username)! })),
  ), [everybody, data]);

  return (
    <div className="stage" ref={stage}>
      <canvas
        ref={canvas}
        aria-hidden="true"
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => e.buttons && globe.current?.drag(e.movementX)}
      />
      {/* Whoever stands further back comes first, so that the front row covers it. */}
      {everybody.toSorted((a, b) => a.shift.y - b.shift.y).map(({ username, character }) => (username === own ? (
        <a key={username} ref={keep(username)} className="home-character" href={`#/u/${username}`} aria-label={t('Your character')} draggable={false}>
          <CharacterArt character={readCharacter(character)} />
        </a>
      ) : (
        <button key={username} ref={keep(username)} className="home-character friend" onClick={() => onFriend(username)}>
          <CharacterArt character={readCharacter(character)} />
          <span>{username}</span>
        </button>
      )))}
      <PlanetTown />
    </div>
  );
}
