import { useSyncExternalStore } from 'react';
import { LANDINGS } from './landing';

const BASE = import.meta.env.BASE_URL;

const subscribe = (notify: () => void) => {
  const changed = () => {
    const { hash, pathname } = window.location;
    // Leaving a page like /flag-quiz for another screen also leaves its address.
    if (hash && pathname !== BASE) window.history.replaceState(window.history.state, '', BASE + hash);
    notify();
  };
  window.addEventListener('hashchange', changed);
  // Going back to /flag-quiz changes the whole address, which is not a hash change.
  window.addEventListener('popstate', changed);
  return () => {
    window.removeEventListener('hashchange', changed);
    window.removeEventListener('popstate', changed);
  };
};

const current = (): string => {
  const { hash, pathname } = window.location;
  if (hash) return hash;
  const path = pathname.slice(BASE.length).replace(/\/$/, '');
  return LANDINGS.find((l) => l.path === path)?.route ?? '';
};

/** Path after the hash, split on slashes: "#/u/ann" gives ["u", "ann"]. "/flag-quiz" gives ["flags"]. */
export function useRoute(): string[] {
  const hash = useSyncExternalStore(subscribe, current);
  return hash.replace(/^#?\/?/, '').split('/').map(decodeURIComponent);
}
