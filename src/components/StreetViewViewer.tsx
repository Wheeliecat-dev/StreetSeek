import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { positionOf } from '../lib/data';
import { angleBetween } from '../lib/geo';
import { t } from '../lib/language';
import { claimStreetView, findStreetView, mountStreetView, onStreetViewRefused, unmountStreetView } from '../lib/streetView';
import { imagery } from '../providers/imagery';
import { faceRoad } from '../providers/imagery/links';
import { Compass, turnCompass } from './Compass';
import { ViewControls } from './ViewControls';

interface Props {
  /** The game's street. Google's nearest picture to it is shown. */
  panoramaId: string;
  /** Set in duels, which have first call on Google's daily supply. */
  duelId?: string;
  heading: number;
  canMove: boolean;
  canPan: boolean;
  onReady: () => void;
  /** Google has no picture here or refuses to show one, or today's share is used up. */
  onUnavailable: () => void;
}

const MAX_ZOOM = 4;
const SHOW_TIMEOUT = 8000;
/** Google's refusal follows shortly after the picture, so the round waits for it. */
const REFUSAL_MS = 300;

/** Resolves once the viewer has a picture, and rejects when it reports a problem. */
function shown(panorama: google.maps.StreetViewPanorama, pano: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const settle = (result: () => void) => {
      clearTimeout(timer);
      listener.remove();
      result();
    };
    const timer = setTimeout(() => settle(() => reject(new Error('Street View did not open'))), SHOW_TIMEOUT);
    const listener = panorama.addListener('status_changed', () => {
      const status = panorama.getStatus();
      if (status === 'OK') settle(resolve);
      else if (status) settle(() => reject(new Error(`Street View: ${status}`)));
    });
    panorama.setPano(pano);
  });
}

/** Stops links that open the spot in Google Maps. The style sheet stops the mouse, this the keyboard. */
function blockMapLinks(e: MouseEvent) {
  if (!(e.target as Element).closest('.street-view a[href*="/maps/@"]')) return;
  e.preventDefault();
  e.stopPropagation();
}

/** Google's own viewer with the game's compass, buttons and keys around it. */
export function StreetViewViewer({ panoramaId, duelId, heading, canMove, canPan, onReady, onUnavailable }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const needle = useRef<SVGSVGElement>(null);
  const compass = useRef<HTMLDivElement>(null);
  const view = useRef<google.maps.StreetViewPanorama>(null);
  const start = useRef('');
  const callbacks = useRef({ onReady, onUnavailable });
  const canPanRef = useRef(canPan);
  const [loading, setLoading] = useState(true);
  const [away, setAway] = useState(false);

  useEffect(() => {
    callbacks.current = { onReady, onUnavailable };
  });

  // In a duel the view unlocks after the countdown, which must not reload the street.
  useEffect(() => {
    canPanRef.current = canPan;
    view.current?.setOptions({ scrollwheel: canPan });
  }, [canPan]);

  useEffect(() => {
    const el = container.current!;
    const listeners: google.maps.MapsEventListener[] = [];
    const request = new AbortController();
    let gone = false;
    const fail = () => {
      if (gone) return;
      gone = true;
      callbacks.current.onUnavailable();
    };
    const stopListening = onStreetViewRefused(fail);

    const open = async () => {
      const position = positionOf(panoramaId) ?? (await imagery.getPanorama(panoramaId, request.signal)).position;
      const { pano, roads } = await findStreetView(position);
      if (gone) return;
      if (!(await claimStreetView(duelId))) return fail();
      if (gone) return;
      const pov = { heading: faceRoad(heading, roads), pitch: 0 };
      const panorama = mountStreetView(el, {
        disableDefaultUI: true,
        // The address and street names would give the answer away.
        addressControl: false,
        showRoadLabels: false,
        linksControl: canMove,
        clickToGo: canMove,
        scrollwheel: canPanRef.current,
        disableDoubleClickZoom: true,
        motionTracking: false,
        pov,
        zoom: 0,
        visible: true,
      });
      await shown(panorama, pano);
      await new Promise((resolve) => setTimeout(resolve, REFUSAL_MS));
      if (gone) return;
      view.current = panorama;
      start.current = pano;
      panorama.setPov(pov);
      listeners.push(
        panorama.addListener('pano_changed', () => setAway(panorama.getPano() !== pano)),
      );
      setLoading(false);
      callbacks.current.onReady();
    };
    open().catch(fail);

    return () => {
      gone = true;
      request.abort();
      stopListening();
      listeners.forEach((listener) => listener.remove());
      view.current = null;
      unmountStreetView(el);
    };
  }, [panoramaId, duelId, heading, canMove]);

  // Starts once the compass is on the page, so it shows the first bearing too.
  useEffect(() => {
    const panorama = view.current;
    if (loading || !panorama) return;
    const turn = () => {
      const yaw = ((panorama.getPov().heading % 360) + 360) % 360;
      if (needle.current) needle.current.style.transform = `rotate(${-yaw}deg)`;
      if (compass.current) turnCompass(compass.current, yaw);
    };
    const listener = panorama.addListener('pov_changed', turn);
    turn();
    return () => listener.remove();
  }, [loading]);

  const zoom = (by: number) => {
    const panorama = view.current;
    panorama?.setZoom(Math.min(MAX_ZOOM, Math.max(0, panorama.getZoom() + by)));
  };
  const turnTo = (to: (yaw: number) => number) => {
    const panorama = view.current;
    if (!panorama) return;
    const pov = panorama.getPov();
    panorama.setPov({ ...pov, heading: to(pov.heading) });
  };

  // The same keys as the other viewer. Capturing keeps Google's own keys out of it.
  useEffect(() => {
    const walk = (offset: number) => {
      const panorama = view.current;
      if (!panorama || !canMove) return;
      const direction = panorama.getPov().heading + offset;
      const [best] = (panorama.getLinks() ?? [])
        .flatMap((link) => (link?.pano && link.heading != null ? { pano: link.pano, off: angleBetween(link.heading, direction) } : []))
        .sort((a, b) => a.off - b.off);
      if (best && best.off < 70) panorama.setPano(best.pano);
    };
    const key = (e: KeyboardEvent) => {
      const target = e.target as Element;
      if (target.closest?.('.leaflet-container, input, select, dialog')) return;
      const action = {
        ArrowLeft: () => turnTo((yaw) => yaw - 12),
        ArrowRight: () => turnTo((yaw) => yaw + 12),
        ArrowUp: () => walk(0),
        ArrowDown: () => walk(180),
        '+': () => zoom(0.5),
        '=': () => zoom(0.5),
        '-': () => zoom(-0.5),
      }[e.key];
      const inside = target.closest?.('.street-view');
      if (inside && e.key !== 'Tab' && !target.closest('a, button')) e.stopPropagation();
      if (!action) return;
      e.preventDefault();
      e.stopPropagation();
      if (canPan) action();
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [canMove, canPan]);

  return (
    <div ref={container} className="panorama google" onClickCapture={blockMapLinks} aria-label={t('Street-level panorama')} role="application">
      {/* Holds the view still, but leaves Google's credits at the bottom clickable. */}
      {!canPan && <div className="view-lock" />}
      {!loading && <Compass ref={compass} />}
      <ViewControls
        needle={needle}
        canPan={canPan}
        onNorth={() => turnTo(() => 0)}
        onZoomIn={() => zoom(0.5)}
        onZoomOut={() => zoom(-0.5)}
        onReturn={canMove && away ? () => view.current?.setPano(start.current) : undefined}
      />
      {loading && <div className="loader" role="status"><i /><span>{t('Loading panorama')}</span></div>}
    </div>
  );
}
