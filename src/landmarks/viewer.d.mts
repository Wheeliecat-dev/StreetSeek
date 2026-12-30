import type { Model } from './models.mjs';

export interface Viewer {
  /** Draws a model from the ground up, seen from `yaw` degrees. */
  show(model: Model, yaw: number): void;
  destroy(): void;
}
/** Throws when the browser has no WebGL 2. */
export function createViewer(canvas: HTMLCanvasElement): Viewer;
