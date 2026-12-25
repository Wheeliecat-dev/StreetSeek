import type { LatLng } from '../types/game';
import { LANGUAGE, t } from './language';
import { rpc } from './supabase';

/**
 * Google Street View, the source for signed-in players. Google requires its own
 * viewer, so this does not fit the ImageryProvider interface.
 *
 * Google bills every StreetViewPanorama that is created, not the places it
 * shows. One viewer is therefore kept for the whole visit and moved between rounds.
 */
const KEY = import.meta.env.VITE_STREET_VIEW_KEY;
const SEARCH_RADIUS = 100;
const TIMEOUT = 12_000;

let refused = false;
/** The server's yes to one viewer, kept until that viewer exists. */
let claimed = false;
/** Solo games had their share for today. Duels may still ask. */
let soloSpent = false;
let lastClaim = Promise.resolve(true);
let library: Promise<google.maps.StreetViewLibrary> | undefined;
let viewer: { element: HTMLDivElement; panorama: google.maps.StreetViewPanorama } | undefined;
const refusalListeners = new Set<() => void>();

declare global {
  interface Window {
    /** Google calls this when it rejects the key. */
    gm_authFailure?: () => void;
    streetViewLoaded?: () => void;
  }
}

/** False without a key, once Google refuses, and for solo games once their share is used up. */
export const streetViewAvailable = (duelId?: string): boolean =>
  Boolean(KEY) && !refused && (Boolean(viewer) || claimed || Boolean(duelId) || !soloSpent);

function refuse(): void {
  refused = true;
  refusalListeners.forEach((listener) => listener());
}

export function onStreetViewRefused(listener: () => void): () => void {
  refusalListeners.add(listener);
  return () => void refusalListeners.delete(listener);
}

function load(): Promise<google.maps.StreetViewLibrary> {
  library ??= new Promise<void>((resolve, reject) => {
    window.gm_authFailure = refuse;
    window.streetViewLoaded = resolve;
    const script = document.createElement('script');
    const query = new URLSearchParams({ key: KEY!, v: 'quarterly', loading: 'async', language: LANGUAGE, callback: 'streetViewLoaded' });
    script.src = `https://maps.googleapis.com/maps/api/js?${query}`;
    script.onerror = () => {
      script.remove();
      library = undefined;
      reject(new Error('Google Street View did not load'));
    };
    document.head.append(script);
  }).then(() => google.maps.importLibrary('streetView') as Promise<google.maps.StreetViewLibrary>);
  return library;
}

/**
 * Finds the street picture nearest to a place. These lookups are not billed.
 * Only Google's own drives: visitors' single photos lead nowhere.
 */
async function find(at: LatLng): Promise<google.maps.StreetViewPanoramaData> {
  const { StreetViewService } = await load();
  try {
    const { data } = await new StreetViewService().getPanorama({
      location: at, radius: SEARCH_RADIUS, preference: 'nearest', sources: ['google', 'outdoor'],
    });
    return data;
  } catch (error) {
    const { code } = error as { code?: string };
    if (code === 'OVER_QUERY_LIMIT' || code === 'REQUEST_DENIED') refuse();
    throw error;
  }
}

export interface StreetViewStart {
  pano: string;
  /** Bearings of the ways to go. */
  roads: number[];
}

export async function findStreetView(at: LatLng): Promise<StreetViewStart> {
  let timer = 0;
  const late = new Promise<never>((_, reject) => {
    timer = window.setTimeout(() => reject(new Error('Google Street View took too long')), TIMEOUT);
  });
  try {
    const data = await Promise.race([find(at), late]);
    if (!data.location?.pano) throw new Error(t('No Street View here'));
    return {
      pano: data.location.pano,
      roads: (data.links ?? []).flatMap((link) => link?.heading ?? []),
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Over the daily quota Google still reports success, but darkens the picture and
 * lays an error box over it. The page itself is the only place where that shows.
 */
function watchForQuota(element: HTMLElement): void {
  const observer = new MutationObserver(() => {
    if (!element.querySelector('.dismissButton') && !element.textContent?.includes('For development purposes only')) return;
    observer.disconnect();
    refuse();
  });
  observer.observe(element, { childList: true, subtree: true });
  setTimeout(() => observer.disconnect(), TIMEOUT);
}

/**
 * Asks the server for one of today's viewers, unless this visit already has one.
 * If the server cannot answer, the game goes on: Google's own quota prevents charges.
 */
export function claimStreetView(duelId?: string): Promise<boolean> {
  // One after the other, so a street that is reopened quickly does not claim twice.
  lastClaim = lastClaim.then(() => claim(duelId));
  return lastClaim;
}

async function claim(duelId?: string): Promise<boolean> {
  if (viewer || claimed) return true;
  if (!duelId && soloSpent) return false;
  const allowed = await rpc<boolean>('claim_street_view', { p_duel: duelId ?? null }).catch(() => true);
  if (allowed) claimed = true;
  else if (!duelId) soloSpent = true;
  return allowed;
}

/** Puts the one viewer into a container. Call only after findStreetView and claimStreetView succeeded. */
export function mountStreetView(container: HTMLElement, options: google.maps.StreetViewPanoramaOptions): google.maps.StreetViewPanorama {
  if (viewer) {
    container.prepend(viewer.element);
    viewer.panorama.setOptions(options);
  } else {
    const element = document.createElement('div');
    element.className = 'street-view';
    container.prepend(element);
    watchForQuota(element);
    claimed = false;
    viewer = { element, panorama: new google.maps.StreetViewPanorama(element, options) };
  }
  return viewer.panorama;
}

/** Takes the viewer off the page but keeps it, so the next round costs nothing. */
export function unmountStreetView(container: HTMLElement): void {
  if (viewer?.element.parentElement === container) viewer.element.remove();
}
