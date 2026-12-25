/* The sheet a child paints on: pens, a rainbow pen, filling, stickers, a rubber and undo. */
export type Tool = 'pen' | 'rainbow' | 'fill' | 'stamp' | 'erase';
type P = readonly [number, number];
const KEEP = 12;

const picture = (src: string): Promise<HTMLImageElement> =>
  new Promise((yes, no) => {
    const i = new Image();
    i.onload = () => yes(i);
    i.onerror = no;
    i.src = src;
  });

/**
 * Colours every pixel that hangs together with the start and looks like it. A drawn line stops the colour; the soft edge of
 * the line is coloured too, so no white rim is left.
 */
export function flood(px: Uint32Array, w: number, h: number, x: number, y: number, to: number, line?: Uint8Array): number {
  const start = y * w + x,
    from = px[start]!;
  if (from === to || (line && line[start]! > 110)) return 0;
  const near = (v: number): boolean =>
    Math.abs((v & 255) - (from & 255)) < 40 &&
    Math.abs(((v >> 8) & 255) - ((from >> 8) & 255)) < 40 &&
    Math.abs(((v >> 16) & 255) - ((from >> 16) & 255)) < 40;
  const done = new Uint8Array(w * h),
    todo = [start];
  let n = 0;
  const free = (i: number): boolean => !done[i] && near(px[i]!) && !(line && line[i]! > 110);
  while (todo.length) {
    let i = todo.pop()!;
    if (!free(i)) continue;
    const row = i - (i % w);
    while (i > row && free(i - 1)) i--;
    let up = false,
      down = false;
    for (; i < row + w && free(i); i++) {
      done[i] = 1;
      n++;
      if (row) {
        const a = free(i - w);
        if (a && !up) todo.push(i - w);
        up = a;
      }
      if (row < (h - 1) * w) {
        const b = free(i + w);
        if (b && !down) todo.push(i + w);
        down = b;
      }
    }
  }
  // two steps outwards under the soft edge
  for (let step = 0; step < 2; step++)
    for (let i = 0; i < done.length; i++) {
      if (done[i]) continue;
      const cx = i % w;
      const by =
        (cx > 0 && done[i - 1] === step + 1) ||
        (cx < w - 1 && done[i + 1] === step + 1) ||
        done[i - w] === step + 1 ||
        done[i + w] === step + 1;
      if (by) done[i] = step + 2;
    }
  for (let i = 0; i < done.length; i++) if (done[i]) px[i] = to;
  return n;
}

export class Paper {
  readonly w: number;
  readonly h: number;
  tool: Tool = 'pen';
  colour = '#e8483f';
  size = 1;
  mirror = false;
  stamp: HTMLImageElement | null = null;
  /** something has been drawn since it was last kept */
  fresh = false;
  private c: CanvasRenderingContext2D;
  private line?: Uint8Array;
  private art?: HTMLCanvasElement;
  private past: ImageData[] = [];
  private last: P | null = null;
  private mid: P | null = null;
  private hue = 0;

  constructor(
    private cv: HTMLCanvasElement,
    ratio: number,
    private changed: () => void,
  ) {
    const r = Math.min(1.7, Math.max(0.6, ratio));
    this.w = Math.round(Math.sqrt(900000 * r));
    this.h = Math.round(this.w / r);
    cv.width = this.w;
    cv.height = this.h;
    this.c = cv.getContext('2d', { willReadFrequently: true })!;
    this.c.lineCap = this.c.lineJoin = 'round';
    this.white();
  }
  private white(): void {
    this.c.fillStyle = '#fff';
    this.c.fillRect(0, 0, this.w, this.h);
  }
  get canUndo(): boolean {
    return this.past.length > 0;
  }
  /** The outlines of a colouring page lie on their own sheet above the paint. */
  async outlines(src: string, over: HTMLCanvasElement): Promise<void> {
    const i = await picture(src);
    over.width = this.w;
    over.height = this.h;
    const k = Math.min((this.w * 0.92) / i.naturalWidth, (this.h * 0.92) / i.naturalHeight),
      c = over.getContext('2d')!;
    c.drawImage(i, (this.w - i.naturalWidth * k) / 2, (this.h - i.naturalHeight * k) / 2, i.naturalWidth * k, i.naturalHeight * k);
    const d = c.getImageData(0, 0, this.w, this.h).data;
    this.line = new Uint8Array(this.w * this.h);
    for (let n = 0; n < this.line.length; n++) this.line[n] = d[n * 4 + 3]!;
    this.art = over;
  }
  /** Go on with a drawing that was kept. */
  async load(src: string): Promise<void> {
    const i = await picture(src),
      k = Math.min(this.w / i.naturalWidth, this.h / i.naturalHeight);
    this.c.drawImage(i, (this.w - i.naturalWidth * k) / 2, (this.h - i.naturalHeight * k) / 2, i.naturalWidth * k, i.naturalHeight * k);
  }
  private note(): void {
    this.past.push(this.c.getImageData(0, 0, this.w, this.h));
    if (this.past.length > KEEP) this.past.shift();
    this.fresh = true;
  }
  undo(): void {
    const was = this.past.pop();
    if (was) this.c.putImageData(was, 0, 0);
    this.changed();
  }
  clear(): void {
    this.note();
    this.white();
    this.changed();
  }
  private each(p: P, f: (p: P) => void): void {
    f(p);
    if (this.mirror) f([this.w - p[0], p[1]]);
  }
  down(p: P): void {
    this.note();
    if (this.tool === 'fill') {
      const img = this.c.getImageData(0, 0, this.w, this.h),
        px = new Uint32Array(img.data.buffer),
        n = parseInt(this.colour.slice(1), 16),
        to = (255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16);
      this.each(p, q => {
        flood(
          px,
          this.w,
          this.h,
          Math.min(this.w - 1, Math.max(0, q[0] | 0)),
          Math.min(this.h - 1, Math.max(0, q[1] | 0)),
          to >>> 0,
          this.line,
        );
      });
      this.c.putImageData(img, 0, 0);
    } else if (this.tool === 'stamp') {
      const s = Math.min(this.w, this.h) * [0.13, 0.2, 0.32][this.size]!,
        i = this.stamp;
      if (i) this.each(p, q => this.c.drawImage(i, q[0] - s / 2, q[1] - s / 2, s, s));
    } else {
      this.last = this.mid = p;
      this.go([p[0] + 0.01, p[1]]);
    }
    this.changed();
  }
  move(p: P): void {
    if (this.last) this.go(p);
  }
  up(): void {
    this.last = this.mid = null;
  }
  private go(p: P): void {
    const a = this.mid!,
      b = this.last!,
      m: P = [(b[0] + p[0]) / 2, (b[1] + p[1]) / 2],
      c = this.c;
    c.lineWidth = [7, 16, 34][this.size]! * (this.tool === 'erase' ? 2 : 1);
    if (this.tool === 'rainbow') {
      this.hue = (this.hue + Math.hypot(p[0] - b[0], p[1] - b[1]) * 0.45) % 360;
      c.strokeStyle = `hsl(${this.hue} 85% 58%)`;
    } else c.strokeStyle = this.tool === 'erase' ? '#fff' : this.colour;
    const stroke = (flip: boolean) => {
      const x = (q: P): number => (flip ? this.w - q[0] : q[0]);
      c.beginPath();
      c.moveTo(x(a), a[1]);
      c.quadraticCurveTo(x(b), b[1], x(m), m[1]);
      c.stroke();
    };
    stroke(false);
    if (this.mirror) stroke(true);
    this.last = p;
    this.mid = m;
  }
  /** Where a finger is, on the sheet. */
  at(e: { clientX: number; clientY: number }): P {
    const r = this.cv.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * this.w, ((e.clientY - r.top) / r.height) * this.h];
  }
  picture(most = this.w, type = 'image/png', good?: number): string {
    const k = Math.min(1, most / Math.max(this.w, this.h)),
      out = document.createElement('canvas');
    out.width = Math.round(this.w * k);
    out.height = Math.round(this.h * k);
    const c = out.getContext('2d')!;
    c.drawImage(this.cv, 0, 0, out.width, out.height);
    if (this.art) c.drawImage(this.art, 0, 0, out.width, out.height);
    return out.toDataURL(type, good);
  }
}
export { picture as loadPicture };
