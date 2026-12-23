import { useEffect, useRef, type RefObject } from 'react';
import { Globe, type GlobeFocus } from '../lib/globe';
import { readCharacter } from '../lib/character';
import type { GameData, LatLng } from '../types/game';
import { CharacterArt } from './CharacterArt';
import { PlanetTown } from './PlanetTown';

export interface Resident { username: string; character: string | null; country: string; at: LatLng }

interface Props {
  data: GameData;
  focus: GlobeFocus | null;
  /** The player's character and the country it stands on. */
  resident: Resident | null;
  /** The part of the page the globe should rise from. */
  space: RefObject<HTMLElement | null>;
}

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The sky and the turning globe behind the whole home screen. */
export function HomeStage({ data, focus, resident, space }: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const globe = useRef<Globe>(null);
  const character = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const instance = (globe.current = new Globe(canvas.current!, data, reducedMotion()));
    const element = stage.current!;
    const layout = () => {
      // Offsets, unlike getBoundingClientRect, ignore the entrance animation.
      const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = space.current!;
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

  useEffect(() => globe.current?.setHome(resident && { ...resident, element: character.current! }), [resident, data]);

  return (
    <div className="stage" ref={stage}>
      <canvas
        ref={canvas}
        aria-hidden="true"
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => e.buttons && globe.current?.drag(e.movementX)}
      />
      {resident && (
        <a ref={character} className="home-character" href={`#/u/${resident.username}`} aria-label="Your character" draggable={false}>
          <CharacterArt character={readCharacter(resident.character)} />
        </a>
      )}
      <PlanetTown />
    </div>
  );
}
