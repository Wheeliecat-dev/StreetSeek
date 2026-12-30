import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { LANDINGS } from './landing';
import { localPage } from './localPages';

const BASE = import.meta.env.BASE_URL;

const read = (): string => {
  const { hash, pathname } = window.location;
  if (hash) return hash;
  const address = pathname.slice(BASE.length).replace(/\/$/, '');
  const path = localPage(address)?.path ?? address;
  return LANDINGS.find((l) => l.path === path)?.route ?? '';
};
const split = (hash: string): string[] => hash.replace(/^#?\/?/, '').split('/').map(decodeURIComponent);

/** What is on screen. During a slide this is behind the address for a moment. */
let shown = read();
/** The slide that is running, and whether it still has to switch screens. */
let sliding: ViewTransition | null = null;
let waiting = false;
const listeners = new Set<() => void>();
const show = () => {
  waiting = false;
  shown = read();
  listeners.forEach((notify) => notify());
};

/** These lie to the right of the home screen, so they and home push each other aside. */
const BESIDE = ['daily', 'duel', 'ranked'];
/** A match that is being played has an address below #/duel, but is no neighbour of home. */
const isBeside = ([page, id]: string[]) => BESIDE.includes(page) && !(page === 'duel' && id);

function slideTo(from: string[], to: string[]): 'left' | 'right' | null {
  if (from[0] === '' && isBeside(to)) return 'left';
  if (isBeside(from) && to[0] === '') return 'right';
  return null;
}

const changed = () => {
  const { hash, pathname } = window.location;
  // Leaving a page like /flag-quiz for another screen also leaves its address.
  if (hash && pathname !== BASE) window.history.replaceState(window.history.state, '', BASE + hash);
  // One click causes both events. The slide shows whatever the address is by then.
  if (waiting) return;
  const slide = slideTo(split(shown), split(read()));
  // Older browsers simply switch.
  if (!slide || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return show();
  const { dataset } = document.documentElement;
  dataset.slide = slide;
  waiting = true;
  const transition = sliding = document.startViewTransition(() => {
    flushSync(show);
    // On a phone the menu can be scrolled down.
    if (slide === 'left') window.scrollTo(0, 0);
  });
  // Rejects when the browser skips the animation. The screen has changed all the same.
  transition.ready.catch(() => {});
  void transition.finished.finally(() => {
    if (sliding !== transition) return;
    sliding = null;
    delete dataset.slide;
  });
};

/** Goes home at once, in the same step as other changes to the screen. */
export const jumpHome = () => {
  // A game that started at home is there already.
  if (split(read())[0] !== '') window.history.pushState(null, '', `${BASE}#/`);
  show();
  window.scrollTo(0, 0);
};

/** Whether a slide is bringing the current screen in. */
export const isSliding = (): boolean => 'slide' in document.documentElement.dataset;

const subscribe = (notify: () => void) => {
  if (!listeners.size) {
    shown = read();
    window.addEventListener('hashchange', changed);
    // Going back to /flag-quiz changes the whole address, which is not a hash change.
    window.addEventListener('popstate', changed);
  }
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
    if (listeners.size) return;
    window.removeEventListener('hashchange', changed);
    window.removeEventListener('popstate', changed);
  };
};

/** Path after the hash, split on slashes: "#/u/ann" gives ["u", "ann"]. "/flag-quiz" gives ["flags"]. */
export function useRoute(): string[] {
  return split(useSyncExternalStore(subscribe, () => shown));
}
