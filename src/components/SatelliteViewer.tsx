import { useEffect, useRef, useState } from 'react';
import { t } from '../lib/language';
import { satelliteUrl } from '../lib/pictures';

interface Props {
  placeId: string;
  onReady: () => void;
  onUnavailable: (reason: Error) => void;
}

/** How far the player can zoom in on the picture that just fills the screen. */
const MAX_ZOOM = 4;
const STEP = 1.4;
const PAN = 80;

interface View {
  /** 1 fills the screen. */
  zoom: number;
  /** Screen pixels between the middle of the picture and the middle of the screen. */
  x: number;
  y: number;
}
const START: View = { zoom: 1, x: 0, y: 0 };

/** A square satellite picture to drag and zoom, never beyond its edges. North is up. */
export function SatelliteViewer({ placeId, onReady, onUnavailable }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const view = useRef(START);
  const [loading, setLoading] = useState(true);
  const settled = useRef(false);

  /** Moves to a view, as far as the edges allow. */
  const go = (next: View) => {
    const { clientWidth: w, clientHeight: h } = container.current!;
    const zoom = Math.min(MAX_ZOOM, Math.max(1, next.zoom));
    const side = Math.max(w, h) * zoom;
    const within = (value: number, room: number) => Math.min(room, Math.max(-room, value));
    view.current = { zoom, x: within(next.x, (side - w) / 2), y: within(next.y, (side - h) / 2) };
    const { style } = image.current!;
    style.width = style.height = `${side}px`;
    style.transform = `translate(-50%, -50%) translate(${view.current.x}px, ${view.current.y}px)`;
  };
  /** Zooms while the point under the pointer stays where it is. */
  const zoomBy = (factor: number, clientX?: number, clientY?: number) => {
    const box = container.current!.getBoundingClientRect();
    const px = clientX === undefined ? 0 : clientX - box.left - box.width / 2;
    const py = clientY === undefined ? 0 : clientY - box.top - box.height / 2;
    const { zoom, x, y } = view.current;
    const change = Math.min(MAX_ZOOM, Math.max(1, zoom * factor)) / zoom;
    go({ zoom: zoom * change, x: px - (px - x) * change, y: py - (py - y) * change });
  };

  useEffect(() => {
    const el = container.current!;
    const pointers = new Map<number, { x: number; y: number }>();
    const middle = () => {
      const all = [...pointers.values()];
      return { x: all.reduce((n, p) => n + p.x, 0) / all.length, y: all.reduce((n, p) => n + p.y, 0) / all.length };
    };
    const spread = () => {
      const [a, b] = [...pointers.values()];
      return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
    };
    const down = (e: PointerEvent) => {
      if ((e.target as Element).closest('button')) return;
      el.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    };
    const move = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return;
      const from = middle();
      const before = pointers.size === 2 ? spread() : 0;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const to = middle();
      go({ ...view.current, x: view.current.x + to.x - from.x, y: view.current.y + to.y - from.y });
      if (pointers.size === 2) zoomBy(spread() / before, to.x, to.y);
    };
    const up = (e: PointerEvent) => void pointers.delete(e.pointerId);
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomBy(Math.exp((e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY) * -0.0015), e.clientX, e.clientY);
    };
    const key = (e: KeyboardEvent) => {
      if ((e.target as Element).closest?.('.leaflet-container, input, select, dialog')) return;
      const { x, y } = view.current;
      if (e.key === 'ArrowLeft') go({ ...view.current, x: x + PAN });
      else if (e.key === 'ArrowRight') go({ ...view.current, x: x - PAN });
      else if (e.key === 'ArrowUp') go({ ...view.current, y: y + PAN });
      else if (e.key === 'ArrowDown') go({ ...view.current, y: y - PAN });
      else if (e.key === '+' || e.key === '=') zoomBy(STEP);
      else if (e.key === '-') zoomBy(1 / STEP);
      else return;
      e.preventDefault();
    };
    const observer = new ResizeObserver(() => go(view.current));
    observer.observe(el);
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('keydown', key);
    return () => {
      observer.disconnect();
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('wheel', wheel);
      window.removeEventListener('keydown', key);
    };
  }, []);

  const settle = (then: () => void) => {
    if (settled.current) return;
    settled.current = true;
    then();
  };

  return (
    <div ref={container} className="panorama can-pan satellite" role="application" aria-label={t('Satellite picture')}>
      <img
        ref={image}
        src={satelliteUrl(placeId)}
        alt=""
        draggable={false}
        onLoad={() => settle(() => { setLoading(false); onReady(); })}
        onError={() => settle(() => onUnavailable(new Error(t('The satellite picture did not load'))))}
      />
      <div className="view-controls">
        <button className="round-btn" onClick={() => zoomBy(STEP)} aria-label={t('Zoom in')} title={t('Zoom in')}>+</button>
        <button className="round-btn" onClick={() => zoomBy(1 / STEP)} aria-label={t('Zoom out')} title={t('Zoom out')}>&minus;</button>
      </div>
      {loading && <div className="loader" role="status"><i /><span>{t('Loading satellite picture')}</span></div>}
      <p className="credit">{t('Contains modified Copernicus Sentinel data 2022–2026. Picture is about 10 km across')}</p>
    </div>
  );
}
