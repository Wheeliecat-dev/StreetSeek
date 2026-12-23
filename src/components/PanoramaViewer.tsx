import { useCallback, useEffect, useRef, useState } from 'react';
import { angleBetween } from '../lib/geo';
import { PanoramaRenderer } from '../lib/panoramaRenderer';
import { imagery, type Panorama, type PanoramaLink } from '../providers/imagery';
import { faceRoad } from '../providers/imagery/links';
import { Compass, turnCompass } from './Compass';

interface Props {
  panoramaId: string;
  heading: number;
  canMove: boolean;
  canPan: boolean;
  onReady: () => void;
  /** The starting panorama could not be shown. */
  onUnavailable: (error: Error) => void;
}

const ARROW_ELEVATION = -24;
/** A press that moves less than this many pixels is a click, not a drag. */
const CLICK_SLOP = 6;
/** Clicks higher than this are on the sky, not on a way to go. */
const MAX_CLICK_ELEVATION = 25;

/** The link closest to a direction, unless they all lead elsewhere. */
function linkToward(links: PanoramaLink[], direction: number): PanoramaLink | undefined {
  const [best] = [...links].sort((a, b) => angleBetween(a.bearing, direction) - angleBetween(b.bearing, direction));
  return best && angleBetween(best.bearing, direction) < 70 ? best : undefined;
}

export function PanoramaViewer({ panoramaId, heading, canMove, canPan, onReady, onUnavailable }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const needle = useRef<SVGSVGElement>(null);
  const compass = useRef<HTMLDivElement>(null);
  const arrows = useRef(new Map<string, HTMLButtonElement>());
  const renderer = useRef<PanoramaRenderer>(null);
  const request = useRef<AbortController>(null);
  const linksRef = useRef<PanoramaLink[]>([]);
  const callbacks = useRef({ onReady, onUnavailable });
  /** True until the current panorama and its links are in. */
  const busy = useRef(true);
  /** Where the player asked to go while busy. */
  const wanted = useRef<number | null>(null);

  const [panorama, setPanorama] = useState<Panorama | null>(null);
  const [links, setLinks] = useState<PanoramaLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    callbacks.current = { onReady, onUnavailable };
  });

  const layoutOverlay = useCallback(() => {
    const r = renderer.current;
    if (!r) return;
    if (needle.current) needle.current.style.transform = `rotate(${-r.view.yaw}deg)`;
    if (compass.current) turnCompass(compass.current, r.view.yaw);
    for (const link of linksRef.current) {
      const button = arrows.current.get(link.id);
      if (!button) continue;
      const at = r.project(link.bearing, ARROW_ELEVATION);
      button.style.visibility = at ? 'visible' : 'hidden';
      if (at) {
        const turn = link.bearing - r.view.yaw;
        button.style.transform =
          `translate(${at.x}px, ${at.y}px) translate(-50%, -50%) perspective(300px) rotateX(52deg) rotate(${turn}deg)`;
      }
    }
  }, []);

  useEffect(() => {
    linksRef.current = links;
    layoutOverlay();
  }, [links, panorama, layoutOverlay]);

  /** Loads a panorama. Passing a yaw marks it as the start of a round. */
  const open = useCallback(async (id: string, startYaw?: number) => {
    request.current?.abort();
    const { signal } = (request.current = new AbortController());
    busy.current = true;
    wanted.current = null;
    setLoading(true);
    setNotice('');
    try {
      const next = await imagery.getPanorama(id, signal);
      await renderer.current!.show(next, startYaw === undefined ? undefined : { yaw: faceRoad(startYaw, next.roads) });
      signal.throwIfAborted();
      setPanorama(next);
      setLinks([]);
      setLoading(false);
      if (startYaw !== undefined) callbacks.current.onReady();
      if (canMove) {
        const found = await imagery.getLinks(next, signal).catch(() => []);
        if (signal.aborted) return;
        setLinks(found);
        linksRef.current = found;
        busy.current = false;
        const link = wanted.current === null ? undefined : linkToward(found, wanted.current);
        if (link) void open(link.id);
      }
    } catch (error) {
      if (signal.aborted) return;
      busy.current = false;
      setLoading(false);
      if (startYaw !== undefined) callbacks.current.onUnavailable(error as Error);
      else setNotice('That spot did not load. Try another direction.');
    }
  }, [canMove]);

  /** Steps toward a compass direction, or remembers it until the links are known. */
  const walk = useCallback((direction: number) => {
    if (!canMove) return;
    if (busy.current) {
      wanted.current = direction;
      return;
    }
    const link = linkToward(linksRef.current, direction);
    if (link) void open(link.id);
  }, [canMove, open]);

  useEffect(() => {
    try {
      renderer.current = new PanoramaRenderer(container.current!);
    } catch (error) {
      callbacks.current.onUnavailable(error as Error);
      return;
    }
    renderer.current.onFrame = layoutOverlay;
    void open(panoramaId, heading);
    return () => {
      request.current?.abort();
      renderer.current?.destroy();
      renderer.current = null;
    };
  }, [panoramaId, heading, open, layoutOverlay]);

  // Drag to look, click to walk that way, wheel or pinch to zoom.
  useEffect(() => {
    const el = container.current!;
    if (!canPan) return;
    const pointers = new Map<number, { x: number; y: number }>();
    /** Where a press began, while it can still be a click. */
    let press: { x: number; y: number } | null = null;
    const directionOf = (e: PointerEvent) => {
      const box = el.getBoundingClientRect();
      const at = renderer.current?.directionAt(e.clientX - box.left, e.clientY - box.top);
      return at && at.elevation < MAX_CLICK_ELEVATION ? at.bearing : null;
    };
    /** Lights up the arrow a click would follow. */
    const aim = (e: PointerEvent | null) => {
      const onScene = e?.pointerType === 'mouse' && !(e.target as Element).closest('button, a');
      const direction = onScene ? directionOf(e) : null;
      const link = direction === null ? undefined : linkToward(linksRef.current, direction);
      arrows.current.forEach((arrow, id) => arrow.classList.toggle('aimed', id === link?.id));
      el.classList.toggle('can-walk', Boolean(link));
    };
    const leave = () => aim(null);
    const spread = () => {
      const [a, b] = [...pointers.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    const down = (e: PointerEvent) => {
      if ((e.target as Element).closest('button, a')) return;
      el.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      press = pointers.size === 1 && e.button === 0 ? { x: e.clientX, y: e.clientY } : null;
    };
    const move = (e: PointerEvent) => {
      const last = pointers.get(e.pointerId);
      const r = renderer.current;
      if (!last) aim(e);
      if (!last || !r) return;
      if (press) {
        // Hold the view still until this is clearly a drag.
        if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < CLICK_SLOP) return;
        press = null;
        aim(null);
      }
      const before = pointers.size === 2 ? spread() : 0;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        r.setView({ fov: (r.view.fov * before) / Math.max(1, spread()) });
        return;
      }
      const degrees = r.view.fov / el.clientHeight;
      r.setView({
        yaw: r.view.yaw - ((e.clientX - last.x) * degrees) / Math.max(0.35, Math.cos((r.view.pitch * Math.PI) / 180)),
        pitch: r.view.pitch + (e.clientY - last.y) * degrees,
      });
    };
    const up = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      const direction = press && e.type === 'pointerup' ? directionOf(e) : null;
      press = null;
      if (direction !== null) walk(direction);
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = renderer.current;
      const pixels = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
      r?.setView({ fov: r.view.fov * Math.exp(pixels * 0.0012) });
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', leave);
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('pointerleave', leave);
      el.removeEventListener('wheel', wheel);
    };
  }, [canPan, walk]);

  // Keyboard: left and right turn, up and down walk, plus and minus zoom.
  useEffect(() => {
    if (!canPan) return;
    const key = (e: KeyboardEvent) => {
      const r = renderer.current;
      if (!r || (e.target as Element).closest?.('.leaflet-container, input, select, dialog')) return;
      if (e.key === 'ArrowLeft') r.setView({ yaw: r.view.yaw - 12 });
      else if (e.key === 'ArrowRight') r.setView({ yaw: r.view.yaw + 12 });
      else if (e.key === 'ArrowUp') walk(r.view.yaw);
      else if (e.key === 'ArrowDown') walk(r.view.yaw + 180);
      else if (e.key === '+' || e.key === '=') r.setView({ fov: r.view.fov * 0.85 });
      else if (e.key === '-') r.setView({ fov: r.view.fov / 0.85 });
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [canPan, walk]);

  const zoom = (factor: number) => {
    const r = renderer.current;
    r?.setView({ fov: r.view.fov * factor });
  };

  return (
    <div ref={container} className={`panorama ${canPan ? 'can-pan' : ''}`} aria-label="Street-level panorama" role="application">
      {!loading && links.map((link) => (
        <button
          key={link.id}
          ref={(el) => {
            if (el) arrows.current.set(link.id, el);
            else arrows.current.delete(link.id);
            if (el) layoutOverlay();
          }}
          className="step-arrow"
          aria-label={`Move ${Math.round(link.distance)} metres`}
          onClick={() => void open(link.id)}
        >
          <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 6 44 34 24 26 4 34Z" /></svg>
        </button>
      ))}

      {panorama && <Compass ref={compass} />}

      <div className="view-controls">
        <button
          className="round-btn"
          disabled={!canPan}
          onClick={() => renderer.current?.setView({ yaw: 0 })}
          aria-label={canPan ? 'Compass: face north' : 'Compass'}
          title={canPan ? 'Face north' : 'Compass'}
        >
          <svg ref={needle} viewBox="0 0 24 24" aria-hidden="true">
            <path className="north" d="M12 2 16 12H8Z" /><path className="south" d="M12 22 8 12h8Z" />
          </svg>
        </button>
        {canPan && (
          <>
            <button className="round-btn" onClick={() => zoom(0.8)} aria-label="Zoom in" title="Zoom in">+</button>
            <button className="round-btn" onClick={() => zoom(1.25)} aria-label="Zoom out" title="Zoom out">&minus;</button>
          </>
        )}
        {canMove && panorama && panorama.id !== panoramaId && (
          <button className="round-btn" onClick={() => void open(panoramaId)} aria-label="Return to start" title="Return to start">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path className="line" d="M9 5 4 10l5 5M4 10h10a5 5 0 0 1 0 10h-3" /></svg>
          </button>
        )}
      </div>

      {loading && <div className={panorama ? 'loader small' : 'loader'} role="status"><i /><span>Loading panorama</span></div>}
      {notice && <p className="notice" role="alert">{notice}</p>}
      {panorama && (
        <p className="credit">
          &copy; {panorama.attribution.author}, {panorama.attribution.license}, via {imagery.name}
        </p>
      )}
    </div>
  );
}
