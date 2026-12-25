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
  const room: boolean[] = [];
  let free = 0;
  for (let i = 0; i < w * h; i++) {
    const x = ((i % w) + 0.5) / w,
      y = (Math.floor(i / w) + 0.5) / h,
      on = !skip || Math.abs(x - skip.x) >= skip.w / 2 + 0.06 || Math.abs(y - skip.y) >= skip.h / 2 + 0.06;
    room.push(on);
    if (on) free++;
  }
  // the child fills the picture: there is no room left to judge by
  if (free < w * h * 0.22) return false;
  // a lamp or the camera's own brightness changes everything by the same amount, that is not moving
  let light = 0;
  for (let i = 0; i < w * h; i++) if (room[i]) light += (now[i]! - before[i]!) / free;
  /** how badly the two pictures fit when one is pushed by dx, dy */
  const misfit = (dx: number, dy: number): number => {
    let sum = 0,
      n = 0;
    for (let y = Math.max(0, -dy); y < Math.min(h, h - dy); y++)
      for (let x = Math.max(0, -dx); x < Math.min(w, w - dx); x++) {
        const i = y * w + x,
          j = (y + dy) * w + x + dx;
        if (!room[i] || !room[j]) continue;
        sum += Math.min(60, Math.abs(now[i]! - before[j]! - light));
        n++;
      }
    return n > free * 0.3 ? sum / n : 99;
  };
  const still = misfit(0, 0);
  if (still < 5) return false;
  let best = still;
  for (let dy = -8; dy <= 8; dy += 1)
    for (let dx = -9; dx <= 9; dx += 1) if (Math.abs(dx) + Math.abs(dy) > 1) best = Math.min(best, misfit(dx, dy));
  // pushed back into place, the room fits again; or nothing fits any more
  return best < still * 0.6 || still > 26;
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

  look(video: CanvasImageSource, t: number, child: Area | null): { light: number; bumped: boolean; stir: number } {
    if (!this.pen) return { light: 128, bumped: false, stir: 0 };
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
    // about half a second ago, or the picture before this one on a slow device
    const old = this.past.find(p => t - p.t <= 420) ?? this.past[this.past.length - 1];
    this.past.push({ t, grey });
    while (this.past.length > 1 && t - this.past[0]!.t > 420) this.past.shift();
    const stir = old ? grey.reduce((k, v, i) => k + (Math.abs(v - old.grey[i]!) > 9 ? 1 : 0), 0) / grey.length : 0;
    return { light: n ? sum / n : 128, bumped: !!old && jumped(old.grey, grey, child), stir };
  }
}
