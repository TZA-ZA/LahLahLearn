/* A tiny grey copy of the camera picture: how light is it, and was the camera itself moved? */

const W = 32,
  H = 24;
export interface Area {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Did the whole room jump, and not only the child? `skip` is where the child is, as parts of the picture. */
export function jumped(before: ArrayLike<number>, now: ArrayLike<number>, skip: Area | null, w = W, h = H): boolean {
  const a: number[] = [],
    b: number[] = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const px = (x + 0.5) / w,
        py = (y + 0.5) / h;
      if (skip && Math.abs(px - skip.x) < skip.w / 2 + 0.06 && Math.abs(py - skip.y) < skip.h / 2 + 0.06) continue;
      a.push(before[y * w + x]!);
      b.push(now[y * w + x]!);
    }
  // the child fills the picture: there is no room left to judge by
  if (a.length < w * h * 0.22) return false;
  const mean = (v: number[]): number => v.reduce((n, x) => n + x, 0) / v.length,
    // a lamp or the camera's own brightness changes everything by the same amount, that is not moving
    shift = mean(b) - mean(a),
    changed = a.reduce((n, v, i) => n + (Math.abs(b[i]! - v - shift) > 20 ? 1 : 0), 0) / a.length;
  return changed > 0.42;
}

export class Sight {
  private canvas = document.createElement('canvas');
  private pen: CanvasRenderingContext2D | null;
  private past: { t: number; grey: Uint8Array }[] = [];

  constructor() {
    this.canvas.width = W;
    this.canvas.height = H;
    this.pen = this.canvas.getContext('2d', { willReadFrequently: true });
  }

  look(video: CanvasImageSource, t: number, child: Area | null): { light: number; bumped: boolean } {
    if (!this.pen) return { light: 128, bumped: false };
    this.pen.drawImage(video, 0, 0, W, H);
    const d = this.pen.getImageData(0, 0, W, H).data,
      grey = new Uint8Array(W * H);
    for (let i = 0; i < grey.length; i++) grey[i] = (d[i * 4]! * 3 + d[i * 4 + 1]! * 6 + d[i * 4 + 2]!) / 10;
    let sum = 0,
      n = 0;
    grey.forEach((v, i) => {
      const x = ((i % W) + 0.5) / W,
        y = (Math.floor(i / W) + 0.5) / H;
      if (child && (Math.abs(x - child.x) > child.w / 2 || Math.abs(y - child.y) > child.h / 2)) return;
      sum += v;
      n++;
    });
    const old = this.past.find(p => t - p.t <= 420);
    this.past.push({ t, grey });
    while (this.past.length && t - this.past[0]!.t > 420) this.past.shift();
    return { light: n ? sum / n : 128, bumped: !!old && jumped(old.grey, grey, child) };
  }
}
