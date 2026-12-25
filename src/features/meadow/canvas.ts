/* Small pictures drawn by the app itself, for signs, faces of blocks and the sky. */
import type * as Three from 'three';

export type T3 = typeof Three;
type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;

export function drawn(T: T3, w: number, h: number, draw: Draw): Three.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!, w, h);
  const x = new T.CanvasTexture(c);
  x.anisotropy = 4;
  return x;
}
export const FACE = 'Fredoka, "Noto Sans SC", ui-rounded, system-ui, sans-serif';

/** Words that fit into a box, as large as they can be. */
export function fitText(c: CanvasRenderingContext2D, text: string, x: number, y: number, room: number, size: number, weight = 600): void {
  let s = size;
  c.font = `${weight} ${s}px ${FACE}`;
  while (s > 10 && c.measureText(text).width > room) c.font = `${weight} ${--s}px ${FACE}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, x, y + s * 0.05);
}
