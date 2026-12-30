/**
 * For the main button of a result screen, as its ref. The button is ready for the Enter key,
 * but on a phone it lies below the fold, and the screen has to open at the top.
 */
export const focusAtTop = (button: HTMLButtonElement | null) => {
  if (!button) return;
  window.scrollTo(0, 0);
  button.focus({ preventScroll: true });
};
