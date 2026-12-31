/* Walls with real openings, floors, ceilings, frames and everything in a home that is made to fit. The outside goes
   into the pieces of the town, the inside is drawn only when a child is near. */
import { noise } from '../engine/maths';
import { SCAN } from '../engine/textures';
import { PART } from '../move/shapes';
import { Geo, hex, MAT, type Rgb, type V3 } from '../town/geo';
import { TRIM } from '../town/trim';
import { type Box3, DEEP, FITTED, HIGH, OUT, toTown, type Wall, WALLS, WIDE } from './plan';

const X = WIDE / 2,
  Z = DEEP / 2,
  WHITE: Rgb = [0.86, 0.86, 0.84],
  T = (r: keyof typeof TRIM) => MAT.trim + TRIM[r];
type At = { x: number; y: number; z: number; turn: number };

/** draws in the numbers of the plan; `h` puts the home into the town, without it the plan stays as it is */
class Pen {
  constructor(
    readonly g: Geo,
    private readonly h?: At,
  ) {}
  at(x: number, y: number, z: number): V3 {
    if (!this.h) return [x, y, z];
    const [a, b] = toTown(this.h, x, z);
    return [a, y + this.h.y, b];
  }
  box(at: V3, size: V3, mat: number, c: Rgb, o: Parameters<Geo['box']>[4] = {}): void {
    this.g.box(this.at(...at), size, mat, c, { ...o, turn: (o.turn ?? 0) + (this.h?.turn ?? 0) });
  }
  /** one side of a wall, with its holes left out */
  face(
    w: Wall,
    side: 1 | -1,
    mat: number,
    c: Rgb,
    o: { from?: number; to?: number; y0?: number; y1?: number; out?: number; a?: number } = {},
  ): void {
    const long = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]),
      dx = (w.b[0] - w.a[0]) / long,
      dz = (w.b[1] - w.a[1]) / long,
      off = (w.thick / 2 + (o.out ?? 0)) * side,
      lo = o.from ?? 0,
      hi = o.to ?? long,
      y0 = o.y0 ?? 0,
      y1 = o.y1 ?? HIGH,
      P = (t: number, y: number): V3 => this.at(w.a[0] + dx * t - dz * off, y, w.a[1] + dz * t + dx * off),
      rect = (a: number, b: number, c0: number, c1: number): void => {
        const t0 = Math.max(a, lo),
          t1 = Math.min(b, hi),
          q0 = Math.max(c0, y0),
          q1 = Math.min(c1, y1);
        if (t1 - t0 < 0.002 || q1 - q0 < 0.002) return;
        const [s, e] = side > 0 ? [t0, t1] : [t1, t0],
          u = (t: number) => (side > 0 ? t : long - t);
        this.g.quad(
          [P(s, q0), P(e, q0), P(e, q1), P(s, q1)],
          [
            [u(s), q0],
            [u(e), q0],
            [u(e), q1],
            [u(s), q1],
          ],
          mat,
          c,
          o.a ?? 1,
        );
      };
    let at = 0;
    for (const h of [...w.holes].sort((a, b) => a.at - b.at)) {
      const a = h.at - h.w / 2,
        b = h.at + h.w / 2;
      rect(at, a, y0, y1);
      rect(a, b, y0, h.y0);
      rect(a, b, h.y1, y1);
      at = b;
    }
    rect(at, long, y0, y1);
  }
  /** the four sides of every hole, as deep as the wall */
  reveals(w: Wall, c: Rgb, part: readonly [number, number] = [-1, 1]): void {
    const long = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]),
      dx = (w.b[0] - w.a[0]) / long,
      dz = (w.b[1] - w.a[1]) / long,
      P = (t: number, y: number, k: number): V3 =>
        this.at(w.a[0] + dx * t - (dz * k * w.thick) / 2, y, w.a[1] + dz * t + (dx * k * w.thick) / 2),
      uv = (l: number, d: number) =>
        [
          [0, 0],
          [l, 0],
          [l, d],
          [0, d],
        ] as const,
      [i, o] = part;
    for (const h of w.holes) {
      const a = h.at - h.w / 2,
        b = h.at + h.w / 2,
        d = (w.thick * (o - i)) / 2;
      if (h.y0 > 0) this.g.quad([P(a, h.y0, o), P(b, h.y0, o), P(b, h.y0, i), P(a, h.y0, i)], uv(h.w, d), MAT.paint, c);
      this.g.quad([P(a, h.y1, i), P(b, h.y1, i), P(b, h.y1, o), P(a, h.y1, o)], uv(h.w, d), MAT.paint, c);
      this.g.quad([P(a, h.y0, o), P(a, h.y0, i), P(a, h.y1, i), P(a, h.y1, o)], uv(d, h.y1 - h.y0), MAT.paint, c);
      this.g.quad([P(b, h.y0, i), P(b, h.y0, o), P(b, h.y1, o), P(b, h.y1, i)], uv(d, h.y1 - h.y0), MAT.paint, c);
    }
  }
  /** frames of the windows, a sill, and a frame around every door */
  frames(w: Wall, c: Rgb, inside: boolean): void {
    const long = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]),
      dx = (w.b[0] - w.a[0]) / long,
      dz = (w.b[1] - w.a[1]) / long,
      turn = Math.atan2(-dz, dx),
      bar = (t: number, y: number, off: number, wide: number, high: number, deep: number): void =>
        this.box([w.a[0] + dx * t - dz * off, y, w.a[1] + dz * t + dx * off], [wide, high, deep], MAT.paint, c, { turn });
    for (const h of w.holes) {
      if (h.kind === 'window') {
        if (inside) continue;
        const n = h.w > 1.8 ? 3 : h.w > 1.1 ? 2 : 1,
          high = h.y1 - h.y0;
        for (let i = 0; i <= n; i++) {
          const edge = i === 0 ? 0.025 : i === n ? -0.025 : 0;
          bar(h.at - h.w / 2 + (h.w * i) / n + edge, h.y0, 0, 0.05, high, 0.07);
        }
        bar(h.at, h.y0, 0, h.w, 0.05, 0.07);
        bar(h.at, h.y1 - 0.05, 0, h.w, 0.05, 0.07);
        bar(h.at, h.y0 - 0.04, w.thick / 2 + 0.03, h.w + 0.16, 0.05, 0.12);
        bar(h.at, h.y0 - 0.03, -w.thick / 2 - 0.05, h.w + 0.1, 0.035, 0.16);
      } else if (h.kind === 'door' || inside)
        for (const s of inside && w.outer ? [-1] : w.outer ? [1] : [1, -1]) {
          const k = (w.thick / 2 + 0.008) * s;
          for (const e of [-1, 1]) bar(h.at + (h.w / 2 + 0.035) * e, 0, k, 0.07, h.y1 + 0.07, 0.03);
          bar(h.at, h.y1, k, h.w, 0.07, 0.03);
        }
    }
  }
  plane(x0: number, z0: number, x1: number, z1: number, y: number, mat: number, c: Rgb, down = false): void {
    const p: [V3, V3, V3, V3] = down
      ? [this.at(x0, y, z0), this.at(x1, y, z0), this.at(x1, y, z1), this.at(x0, y, z1)]
      : [this.at(x0, y, z1), this.at(x1, y, z1), this.at(x1, y, z0), this.at(x0, y, z0)];
    this.g.quad(
      p,
      down
        ? [
            [x0, z0],
            [x1, z0],
            [x1, z1],
            [x0, z1],
          ]
        : [
            [x0, -z1],
            [x1, -z1],
            [x1, -z0],
            [x0, -z0],
          ],
      mat,
      c,
    );
  }
}

/** The walls as the street sees them. @param only the front, for a home inside a larger house */
export function outside(base: Geo, near: Geo, h: At, paint: Rgb, high: number, only = false): void {
  const b = new Pen(base, h),
    d = new Pen(near, h);
  for (const w of only ? WALLS.slice(0, 1) : WALLS.filter(q => q.outer)) {
    b.face(w, 1, SCAN.plaster, paint, { y0: -0.2, y1: high });
    b.reveals(w, WHITE);
    d.frames(w, WHITE, false);
  }
  if (only) return;
  // nobody looks in from above
  b.plane(-X, -Z, X, Z, high, SCAN.concrete, [0.6, 0.6, 0.58]);
}

const LIVE: Rgb = hex(0xf1eadc),
  WARM: Rgb = hex(0xc9d6cf),
  STUDY: Rgb = hex(0xf3e6c4),
  BED: Rgb = hex(0xcfdde8),
  TILE: Rgb = [0.84, 0.87, 0.87],
  OAK: Rgb = [1, 0.96, 0.9];

/** everything inside that does not move, in the numbers of the plan */
export function inside(): Geo {
  const g = new Geo(),
    p = new Pen(g),
    [front, right, back, left, mid, bedW, bathW] = WALLS as [Wall, Wall, Wall, Wall, Wall, Wall, Wall],
    paint = MAT.wall,
    wall = (w: Wall, s: 1 | -1, c: Rgb, from: number, to: number, mat: number = paint) => {
      p.face(w, s, mat, c, { from, to });
      // the board along the floor
      if (mat === paint) p.face(w, s, MAT.paint, WHITE, { from, to, y0: 0, y1: 0.09, out: 0.012 });
    };
  wall(front, -1, LIVE, 0, X + 0.96);
  wall(front, -1, BED, X + 0.96, WIDE);
  wall(right, -1, BED, 0, Z - 0.54);
  wall(right, -1, STUDY, Z - 0.54, Z + 1.94);
  wall(right, -1, TILE, Z + 1.94, DEEP, MAT.tile);
  wall(back, -1, TILE, 0, X - 0.96, MAT.tile);
  wall(back, -1, LIVE, X - 0.96, WIDE);
  p.face(back, -1, MAT.tile, [0.9, 0.9, 0.86], { from: X - 0.96, to: X + 4.75, y0: 0.88, y1: 1.5, out: 0.006 });
  wall(left, -1, WARM, 0, DEEP);
  const s = Z - OUT;
  wall(mid, 1, LIVE, 0, DEEP - OUT * 2);
  wall(mid, -1, TILE, 0, s - 1.94, MAT.tile);
  wall(mid, -1, STUDY, s - 1.94, s + 0.54);
  wall(mid, -1, BED, s + 0.54, DEEP - OUT * 2);
  wall(bedW, 1, BED, 0, 9);
  wall(bedW, -1, STUDY, 0, 9);
  wall(bathW, 1, STUDY, 0, 9);
  wall(bathW, -1, TILE, 0, 9, MAT.tile);
  p.reveals(mid, WHITE);
  for (const w of [front, mid]) p.frames(w, WHITE, true);
  p.plane(-X, -2.75, 0.96, Z, 0, MAT.parquet, OAK);
  p.plane(-X, -Z, 0.96, -2.75, 0, MAT.floorTile, [0.78, 0.76, 0.71]);
  p.plane(0.96, -1.94, X, Z, 0, MAT.parquet, OAK);
  p.plane(0.96, -Z, X, -1.94, 0, MAT.floorTile, [0.62, 0.68, 0.7]);
  p.plane(-X, -Z, X, Z, HIGH, paint, [0.88, 0.88, 0.87], true);
  for (const f of FITTED) fitted(p, f);
  return g;
}
const FRONT: Rgb = hex(0xe9ebe6);
function fitted(p: Pen, f: Box3): void {
  const [x, y, z] = f.at,
    [w, h, d] = f.is;
  if (f.what === 'cupboard') {
    p.box([x, y, z], [w, h, d], MAT.paint, [0.5, 0.52, 0.5]);
    const n = Math.max(1, Math.round(w / 0.5));
    for (let i = 0; i < n; i++) {
      const c = x - w / 2 + (w * (i + 0.5)) / n;
      p.box([c, y + 0.004, z + d / 2 + 0.009], [w / n - 0.006, h - 0.008, 0.018], MAT.paint, FRONT);
      p.box(
        [c + (i % 2 ? -1 : 1) * (w / n / 2 - 0.05), y > 1 ? y + 0.04 : y + h - 0.2, z + d / 2 + 0.03],
        [0.012, 0.15, 0.022],
        MAT.metal,
        [0.5, 0.5, 0.5],
      );
    }
    return;
  }
  const look: Record<Exclude<Box3['what'], 'cupboard'>, readonly [number, Rgb]> = {
      stone: [SCAN.granite, [1.7, 1.7, 1.72]],
      white: [MAT.paint, WHITE],
      wood: [T('planks'), [1.2, 1.1, 1]],
      dark: [MAT.paint, [0.018, 0.019, 0.02]],
      cloth: [MAT.cloth, [0.8, 0.8, 0.8]],
      mirror: [MAT.chrome, WHITE],
      metal: [MAT.metal, [0.62, 0.63, 0.64]],
      screen: [MAT.glass, WHITE],
      glow: [MAT.lamp, [1, 0.8, 0.55]],
    },
    [mat, c] = look[f.what];
  p.box([x, y, z], [w, h, d], mat, f.tint ?? c, { row: mat === T('planks'), turn: f.turn });
}

/** the glass of all windows */
export function glass(): Geo {
  const g = new Geo(),
    p = new Pen(g);
  for (const w of WALLS)
    for (const h of w.holes) {
      if (h.kind !== 'window') continue;
      const long = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]),
        dx = (w.b[0] - w.a[0]) / long,
        dz = (w.b[1] - w.a[1]) / long,
        P = (t: number, y: number): V3 => p.at(w.a[0] + dx * t, y, w.a[1] + dz * t),
        a = h.at - h.w / 2,
        b = h.at + h.w / 2;
      g.quad(
        [P(a, h.y0), P(b, h.y0), P(b, h.y1), P(a, h.y1)],
        [
          [a, h.y0],
          [b, h.y0],
          [b, h.y1],
          [a, h.y1],
        ],
        MAT.glass,
        [1, 1, 1],
      );
    }
  return g;
}

/** a door with two sunk fields and a handle; its hinge is the zero point */
export function doorLeaf(w: number, front: boolean): Geo {
  const g = new Geo([0, 0, 0], true),
    K = 10,
    v = (x: number, y: number, z: number): V3 => [x * K, y * K, z * K],
    c: Rgb = [1, 1, 1],
    h = 2.08,
    t = 0.042,
    f = 0.11;
  g.box(v(w / 2, 0.02, 0), v(w - 0.02, h, t * 0.55), PART.tinted, [0.86, 0.86, 0.86]);
  for (const x of [f / 2 + 0.01, w - f / 2 - 0.01]) g.box(v(x, 0.02, 0), v(f, h, t), PART.tinted, c);
  for (const [y, k] of [
    [0.02, 0.2],
    [0.92, 0.14],
    [h - 0.1, 0.12],
  ] as const)
    g.box(v(w / 2, y, 0), v(w - f * 2 - 0.02, k, t), PART.tinted, c);
  for (const s of [-1, 1]) {
    g.box(v(w - 0.07, 0.96, (s * t) / 2 + s * 0.006), v(0.035, 0.16, 0.012), PART.metal, [0.55, 0.55, 0.55]);
    g.pole(v(w - 0.07, 1.04, (s * t) / 2), v(w - 0.07, 1.04, (s * t) / 2 + s * 0.045), 0.09, 0.09, PART.metal, [0.6, 0.6, 0.6], 8);
    g.pole(
      v(w - 0.065, 1.04, (s * t) / 2 + s * 0.045),
      v(w - 0.19, 1.04, (s * t) / 2 + s * 0.045),
      0.095,
      0.08,
      PART.metal,
      [0.6, 0.6, 0.6],
      8,
      true,
    );
  }
  if (front) g.box(v(w / 2, 1.42, 0), v(0.3, 0.42, t * 0.62), PART.glass, c);
  return g;
}

/** a soft blanket over the bed: neat, or as it lies in the morning */
export function blanket(neat: boolean): Geo {
  const g = new Geo([0, 0, 0], true),
    K = 10,
    rows = 26,
    cols = 22,
    out: V3[][] = [];
  for (let j = 0; j <= rows; j++) {
    const line: V3[] = [];
    for (let i = 0; i <= cols; i++) {
      const u = i / cols - 0.5,
        v = j / rows,
        wide = neat ? 1.5 : 1.42,
        s = u * wide,
        // over the edge it hangs down
        edge = 0.585,
        x0 = Math.abs(s) > edge ? Math.sign(s) * (edge + 0.03 + Math.min(0.02, (Math.abs(s) - edge) * 0.2)) : s,
        drop = Math.max(0, Math.abs(s) - edge),
        w = neat ? 0.006 : 0.045,
        fold = (noise(s * 5 + 3, v * 7 + 1) - 0.5) * w * 2 + (noise(s * 13, v * 17 + 9) - 0.5) * w * 0.7;
      let x = x0,
        z = neat ? 0.62 + v * 1.42 : 1.02 + v * 1.02,
        y = 0.525 - drop + fold;
      if (!neat) {
        // thrown back on one side
        const k = Math.max(0, 0.6 - v) * Math.max(0, s + 0.5);
        x -= k * 0.55;
        y += k * 0.34 + Math.sin(v * 9 + s * 6) * 0.02;
        z += k * 0.5;
      } else if (v < 0.12) y += 0.02 * Math.sin((v / 0.12) * Math.PI);
      line.push([x * K, y * K, z * K]);
    }
    out.push(line);
  }
  g.sheet(out, PART.cloth, hex(0x5b8fb9), { flip: true });
  return g;
}
export function pillow(): Geo {
  const g = new Geo([0, 0, 0], true),
    K = 10,
    n = 14,
    side = (s: number): V3[][] =>
      Array.from({ length: n + 1 }, (_, j) =>
        Array.from({ length: n + 1 }, (_, i) => {
          const u = (i / n) * 2 - 1,
            v = (j / n) * 2 - 1,
            fat = Math.max(0, (1 - u ** 4) * (1 - v ** 4)) ** 0.55,
            pinch = 1 - 0.07 * (1 - Math.abs(u * v));
          return [u * 0.31 * pinch * K, (0.07 + s * 0.07 * fat) * K, v * 0.2 * pinch * K] as const;
        }),
      );
  g.sheet(side(1), PART.cloth, [0.86, 0.86, 0.84], { flip: true });
  g.sheet(side(-1), PART.cloth, [0.86, 0.86, 0.84]);
  return g;
}
