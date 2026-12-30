import { useEffect, useRef, useSyncExternalStore } from 'react';
import { jumpHome } from './route';

/*
 * The Back button would leave the page and lose the game that is being played. While a game
 * runs, the history holds a second entry with the same address. Back then only goes from
 * the second entry to the first, and the page can ask whether the player wants to leave.
 */

interface Guard { leave: () => void; text?: string }

const isSpare = () => Boolean((window.history.state as { spare?: boolean } | null)?.spare);

let guard: Guard | null = null;
let asking = false;
/** The entry that is on screen, to see where a step in the history came from. */
let spare = isSpare();
let address = window.location.href;
/** Chrome's Back button skips an entry on which the player did nothing before the next one was added. */
let touched = false;

const listeners = new Set<() => void>();
const ask = (now: boolean) => {
  if (asking === now) return;
  asking = now;
  listeners.forEach((notify) => notify());
};

const arm = () => {
  if (!guard || asking || !touched) return;
  // A game before this one can have left its entry behind.
  if (!isSpare()) window.history.pushState({ spare: true }, '');
  spare = true;
  address = window.location.href;
};

const touch = () => {
  touched = true;
  arm();
};
window.addEventListener('click', touch, true);
window.addEventListener('pointerup', touch, true);
window.addEventListener('keydown', touch, true);

window.addEventListener('popstate', () => {
  const back = spare && !isSpare() && window.location.href === address;
  spare = isSpare();
  address = window.location.href;
  if (!back) {
    touched = false;
    ask(false);
  } else if (guard) ask(true);
  // The game is over, so this press was meant for the page before it.
  else window.history.back();
});

/** For a button that ends the game. */
export const askToLeave = () => { if (guard) ask(true); };

/** The player goes on with the game. */
export const stay = () => {
  ask(false);
  arm();
};

export const leave = () => {
  const left = guard;
  guard = null;
  ask(false);
  left?.leave();
};

/** Goes to the page before the game, or home if the visit started at the game. */
const goBack = () => {
  // The entry of the guard still counts.
  if (window.history.length > 2) window.history.back();
  else jumpHome();
};

/** Makes the Back button ask first, as long as a game is being played. */
export function useBackGuard(playing: boolean, onLeave: () => void = goBack, text?: string): void {
  const latest = useRef(onLeave);
  useEffect(() => { latest.current = onLeave; });
  useEffect(() => {
    if (!playing) return;
    const mine: Guard = { leave: () => latest.current(), text };
    guard = mine;
    arm();
    return () => {
      if (guard !== mine) return;
      guard = null;
      ask(false);
    };
  }, [playing, text]);
}

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => { listeners.delete(notify); };
};

/** The question to show, or null. */
export const useQuestion = (): Guard | null => useSyncExternalStore(subscribe, () => (asking ? guard : null));
