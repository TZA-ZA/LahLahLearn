/* Puts walls, roofs and streets together into few large pieces. Numbers are kept small on purpose (mesh quantization):
   a corner takes 20 bytes instead of 52, so a whole town fits into the memory of a phone. */
import {
  BufferAttribute,
  BufferGeometry,
  Int16BufferAttribute,
  Int8BufferAttribute,
  Sphere,
  Uint8BufferAttribute,
  Vector3,
} from 'three-now';

export type V3 = readonly [number, number, number];
export type V2 = readonly [number, number];
export type Rgb = readonly [number, number, number];
/** what a surface is made of: 0 to 17 are the scans, the rest is drawn by the shader (see look.ts) */
export const MAT = {
  road: 20,
  zebra: 21,
  glass: 22,
  paint: 23,
  metal: 24,
  lamp: 25,
  sign: 26,
  cloth: 27,
  leaf: 28,
  chrome: 29,
  /** the front of a house: 30 + its style */
  front: 30,
  /** inside a home: wooden floor, tiles on the floor and on the wall, painted wall */
  parquet: 44,
  floorTile: 45,
  tile: 46,
  wall: 47,
  /** a strip of the trim sheet: 48 + its row */
  trim: 48,
} as const;
/** centimetres in a corner, so a piece may be up to 650 metres long */
export const UNIT = 0.01;
export const hex = (c: number): Rgb => {
  const f = (x: number) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
  return [f(((c >> 16) & 255) / 255), f(((c >> 8) & 255) / 255), f((c & 255) / 255)];
};

export class Geo {
  private p: number[] = [];
  private n: number[] = [];
  private u: number[] = [];
  private c: number[] = [];
  private ix: number[] = [];
  /** @param o the middle of this piece; corners are stored as seen from here */
  constructor(
    readonly o: V3 = [0, 0, 0],
    /** shiny round things need finer directions, or their mirror image shows steps */
    private readonly fine = false,
  ) {}
  get corners(): number {
    return this.p.length / 4;
  }
  /** does any of its surfaces belong to these? */
  has(mats: ReadonlySet<number>): boolean {
    return this.p.some((m, i) => i % 4 === 3 && mats.has(m));
  }
  get faces(): number {
    return this.ix.length / 3;
  }
  get empty(): boolean {
    return !this.ix.length;
  }
  v(p: V3, n: V3, u: V2, mat: number, c: Rgb, a = 1, ao = 1): number {
    const q = (x: number) => Math.max(-32767, Math.min(32767, Math.round(x / UNIT)));
    this.p.push(q(p[0] - this.o[0]), q(p[1] - this.o[1]), q(p[2] - this.o[2]), mat);
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    const k = this.fine ? 32767 : 127;
    this.n.push(...n.map(x => Math.round((x / l) * k)), Math.round(ao * k));
    this.u.push(q(u[0]), q(u[1]));
    // square roots keep the dark colours fine
    this.c.push(...c.map(x => Math.round(Math.sqrt(Math.min(1, Math.max(0, x))) * 255)), Math.round(a * 255));
    return this.corners - 1;
  }
  tri(a: number, b: number, c: number): void {
    this.ix.push(a, b, c);
  }
  /** four corners against the clock, seen from the front */
  quad(
    p: readonly [V3, V3, V3, V3],
    u: readonly [V2, V2, V2, V2],
    mat: number,
    c: Rgb,
    a = 1,
    ao: number | readonly number[] = 1,
    n?: V3,
  ): void {
    const e = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]],
      f = [p[3][0] - p[0][0], p[3][1] - p[0][1], p[3][2] - p[0][2]],
      m: V3 = n ?? [e[1]! * f[2]! - e[2]! * f[1]!, e[2]! * f[0]! - e[0]! * f[2]!, e[0]! * f[1]! - e[1]! * f[0]!],
      k = p.map((q, i) => this.v(q, m, u[i]!, mat, c, a, typeof ao === 'number' ? ao : ao[i]!));
    this.ix.push(k[0]!, k[1]!, k[2]!, k[0]!, k[2]!, k[3]!);
  }
  /** a flat piece of ground, its picture lies on the map of the world */
  floor(x0: number, z0: number, x1: number, z1: number, y: number, mat: number, c: Rgb = [1, 1, 1], a = 1): void {
    this.quad(
      [
        [x0, y, z1],
        [x1, y, z1],
        [x1, y, z0],
        [x0, y, z0],
      ],
      [
        [x0 - this.o[0], this.o[2] - z1],
        [x1 - this.o[0], this.o[2] - z1],
        [x1 - this.o[0], this.o[2] - z0],
        [x0 - this.o[0], this.o[2] - z0],
      ],
      mat,
      c,
      a,
    );
  }
  /** an upright wall from a to b; its front looks to the right of the way from a to b, turned to the left */
  wall(
    a: V2,
    b: V2,
    y0: number,
    y1: number,
    mat: number,
    c: Rgb,
    o: { u?: number; v?: number; v0?: number; seed?: number; ao0?: number } = {},
  ): void {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      u = o.u ?? l,
      v0 = o.v0 ?? 0,
      v1 = v0 + (o.v ?? y1 - y0);
    this.quad(
      [
        [a[0], y0, a[1]],
        [b[0], y0, b[1]],
        [b[0], y1, b[1]],
        [a[0], y1, a[1]],
      ],
      [
        [0, v0],
        [u, v0],
        [u, v1],
        [0, v1],
      ],
      mat,
      c,
      o.seed ?? 1,
      [o.ao0 ?? 1, o.ao0 ?? 1, 1, 1],
    );
  }
  /** a box standing on its foot, turned around the up axis */
  box(
    at: V3,
    size: V3,
    mat: number,
    c: Rgb,
    o: { turn?: number; top?: number; topColor?: Rgb; noBottom?: boolean; noTop?: boolean; row?: boolean; a?: number } = {},
  ): void {
    const [w, h, d] = size,
      s = Math.sin(o.turn ?? 0),
      k = Math.cos(o.turn ?? 0),
      P = (x: number, y: number, z: number): V3 => [at[0] + x * k + z * s, at[1] + y, at[2] - x * s + z * k],
      X = w / 2,
      Z = d / 2,
      side = (ax: number, az: number, bx: number, bz: number) => {
        const l = Math.hypot(bx - ax, bz - az),
          // on the trim sheet a side takes the whole height of its strip
          v = o.row ? 1 : h;
        this.quad(
          [P(ax, 0, az), P(bx, 0, bz), P(bx, h, bz), P(ax, h, az)],
          [
            [0, 0],
            [l, 0],
            [l, v],
            [0, v],
          ],
          mat,
          c,
          o.a ?? 1,
        );
      };
    side(-X, Z, X, Z);
    side(X, Z, X, -Z);
    side(X, -Z, -X, -Z);
    side(-X, -Z, -X, Z);
    const cap = (y: number, up: boolean) =>
      this.quad(
        up ? [P(-X, y, Z), P(X, y, Z), P(X, y, -Z), P(-X, y, -Z)] : [P(-X, y, -Z), P(X, y, -Z), P(X, y, Z), P(-X, y, Z)],
        [
          [0, 0],
          [w, 0],
          [w, o.row ? 1 : d],
          [0, o.row ? 1 : d],
        ],
        o.top ?? mat,
        o.topColor ?? c,
        o.a ?? 1,
      );
    if (!o.noTop) cap(h, true);
    if (!o.noBottom) cap(0, false);
  }
  /** a round post or pipe between two points; r1 is its width at the end */
  pole(a: V3, b: V3, r0: number, r1: number, mat: number, c: Rgb, sides = 8, cap = false): void {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      l = Math.hypot(d[0]!, d[1]!, d[2]!) || 1,
      D = d.map(x => x / l) as unknown as V3,
      up: V3 = Math.abs(D[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0],
      X = norm(cross(up, D)),
      Y = cross(D, X),
      at = (i: number, end: boolean): [V3, V3] => {
        const g = (i / sides) * Math.PI * 2,
          n: V3 = [
            X[0] * Math.cos(g) + Y[0] * Math.sin(g),
            X[1] * Math.cos(g) + Y[1] * Math.sin(g),
            X[2] * Math.cos(g) + Y[2] * Math.sin(g),
          ],
          p = end ? b : a,
          r = end ? r1 : r0;
        return [[p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r], n];
      },
      first = this.corners;
    for (let i = 0; i <= sides; i++)
      for (const e of [false, true]) {
        const [p, n] = at(i, e);
        this.v(p, n, [(i / sides) * 6.28 * Math.max(r0, 0.08), e ? l : 0], mat, c);
      }
    for (let i = 0; i < sides; i++) {
      const k = first + i * 2;
      this.ix.push(k, k + 2, k + 3, k, k + 3, k + 1);
    }
    if (cap) {
      const m = this.v(b, D, [0, 0], mat, c),
        ring = Array.from({ length: sides + 1 }, (_, i) => this.v(at(i, true)[0], D, [0, 0], mat, c));
      for (let i = 0; i < sides; i++) this.ix.push(m, ring[i]!, ring[i + 1]!);
    }
  }
  /** a smooth surface from a table of points (rows of the same length) */
  sheet(
    rows: readonly (readonly V3[])[],
    mat: number | ((i: number, j: number) => number),
    c: Rgb,
    o: { u?: number; v?: number; loop?: boolean; ao?: (i: number, j: number) => number; flip?: boolean } = {},
  ): void {
    const H = rows.length,
      W = rows[0]!.length,
      g = (j: number, i: number): V3 =>
        rows[Math.max(0, Math.min(H - 1, j))]![o.loop ? (i + (W - 1)) % (W - 1) : Math.max(0, Math.min(W - 1, i))]!,
      first = this.corners;
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const n = cross(sub(g(j, i + 1), g(j, i - 1)), sub(g(j + 1, i), g(j - 1, i))),
          s = o.flip ? -1 : 1;
        this.v(
          rows[j]![i]!,
          [n[0] * s, n[1] * s, n[2] * s],
          [(i / (W - 1)) * (o.u ?? 1), (j / (H - 1)) * (o.v ?? 1)],
          typeof mat === 'number' ? mat : mat(i, j),
          c,
          1,
          o.ao?.(i, j) ?? 1,
        );
      }
    for (let j = 0; j + 1 < H; j++)
      for (let i = 0; i + 1 < W; i++) {
        const k = first + j * W + i;
        if (o.flip) this.ix.push(k, k + W, k + 1, k + 1, k + W, k + W + 1);
        else this.ix.push(k, k + 1, k + W, k + 1, k + W + 1, k + W);
      }
  }
  /** takes over another piece; false when it lies too far away for the small numbers in here */
  take(b: Geo, want?: (mat: number) => boolean): boolean {
    if (b.fine !== this.fine) return false;
    const d = [0, 1, 2].map(k => Math.round((b.o[k]! - this.o[k]!) / UNIT));
    for (let i = 0; i < b.p.length; i += 4) for (let k = 0; k < 3; k++) if (Math.abs(b.p[i + k]! + d[k]!) > 32767) return false;
    const at = new Map<number, number>();
    for (const i of b.ix) {
      if (want && !want(b.p[i * 4 + 3]!)) continue;
      let k = at.get(i);
      if (k === undefined) {
        k = this.corners;
        at.set(i, k);
        this.p.push(b.p[i * 4]! + d[0]!, b.p[i * 4 + 1]! + d[1]!, b.p[i * 4 + 2]! + d[2]!, b.p[i * 4 + 3]!);
        for (let j = 0; j < 4; j++) {
          this.n.push(b.n[i * 4 + j]!);
          this.c.push(b.c[i * 4 + j]!);
        }
        this.u.push(b.u[i * 2]!, b.u[i * 2 + 1]!);
      }
      this.ix.push(k);
    }
    return true;
  }
  /** @param rule sorts the faces into groups, so that every group can be drawn by a rule of its own */
  build(rule?: (mat: number) => number): BufferGeometry {
    const g = new BufferGeometry(),
      count = this.corners;
    if (rule) {
      const sets: number[][] = [];
      for (let i = 0; i < this.ix.length; i += 3)
        (sets[rule(this.p[this.ix[i]! * 4 + 3]!)] ??= []).push(this.ix[i]!, this.ix[i + 1]!, this.ix[i + 2]!);
      let at = 0;
      sets.forEach((s, i) => {
        g.addGroup(at, s.length, i);
        at += s.length;
      });
      this.ix = sets.flat();
    }
    g.setAttribute('aPos', new Int16BufferAttribute(new Int16Array(this.p), 4));
    g.setAttribute(
      'aNor',
      this.fine ? new Int16BufferAttribute(new Int16Array(this.n), 4, true) : new Int8BufferAttribute(new Int8Array(this.n), 4, true),
    );
    g.setAttribute('aUv', new Int16BufferAttribute(new Int16Array(this.u), 2));
    g.setAttribute('aCol', new Uint8BufferAttribute(new Uint8Array(this.c), 4, true));
    g.setIndex(new BufferAttribute(count > 65535 ? new Uint32Array(this.ix) : new Uint16Array(this.ix), 1));
    const lo = [1e9, 1e9, 1e9],
      hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < count; i++)
      for (let k = 0; k < 3; k++) {
        const x = this.p[i * 4 + k]! * UNIT + this.o[k]!;
        lo[k] = Math.min(lo[k]!, x);
        hi[k] = Math.max(hi[k]!, x);
      }
    const a = new Vector3(...(lo as [number, number, number])),
      b = new Vector3(...(hi as [number, number, number]));
    g.boundingSphere = new Sphere(
      a
        .clone()
        .add(b)
        .multiplyScalar(0.5)
        .sub(new Vector3(...this.o)),
      a.distanceTo(b) / 2,
    );
    g.userData = { lo, hi };
    this.p = this.n = this.u = this.c = this.ix = [];
    return g;
  }
}
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a: V3): V3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
