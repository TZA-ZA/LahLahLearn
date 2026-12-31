/* Many copies of one thing: trees, lamps, benches, and the furniture of a home. For every picture only the copies
   that can be seen are handed to the graphics chip, near ones with all their parts and far ones in a simple shape.
   Shadows get a list of their own, because a tree behind the camera still throws its shadow into the picture. */
import {
  type BufferGeometry,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  type Matrix4,
  Mesh,
  type RawShaderMaterial,
  Sphere,
  Vector3,
} from 'three-now';
import { REACH, SHADOW_LAYER } from './shadows';
import type { Stage } from './stage';

export interface Copy {
  x: number;
  y: number;
  z: number;
  /** how far the thing reaches from its place */
  r: number;
  /** four numbers for every name in `rows` */
  data: readonly number[];
}
export interface HerdPlan {
  /** names of the four-number rows that every copy brings along */
  rows: readonly string[];
  /** shapes from fine to simple, and up to which distance each is used */
  shapes: readonly { geo: BufferGeometry; until: number; main?: RawShaderMaterial }[];
  main: RawShaderMaterial;
  shade: RawShaderMaterial | null;
  /** the most copies at once */
  max: number;
  /** two shapes are both drawn in this part of the distance, so one can fade into the other */
  soft?: number;
  attributes?: readonly string[];
  /** surfaces with holes come after everything that has none, so the graphics chip can skip what is hidden */
  holes?: boolean;
}

/** left, right, bottom and top of what the camera sees, as planes */
export class View {
  private readonly p = new Float32Array(16);
  from(vp: Matrix4): this {
    const m = vp.elements;
    [
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
    ].forEach(([row, s], i) => {
      const a = m[3]! + s! * m[row!]!,
        b = m[7]! + s! * m[4 + row!]!,
        c = m[11]! + s! * m[8 + row!]!,
        d = m[15]! + s! * m[12 + row!]!,
        l = Math.hypot(a, b, c) || 1;
      this.p.set([a / l, b / l, c / l, d / l], i * 4);
    });
    return this;
  }
  /** set while the eye is in a home: what lies behind its walls is not seen. The home itself is this ball. */
  behind: { sees(lo: ArrayLike<number>, hi: ArrayLike<number>): boolean; x: number; z: number; r: number } | null = null;
  /** is any part of this ball in the picture? */
  ball(x: number, y: number, z: number, r: number): boolean {
    const p = this.p,
      b = this.behind;
    for (let i = 0; i < 16; i += 4) if (p[i]! * x + p[i + 1]! * y + p[i + 2]! * z + p[i + 3]! < -r) return false;
    return !b || Math.hypot(x - b.x, z - b.z) < b.r || b.sees([x - r, y - r, z - r], [x + r, y + r, z + r]);
  }
}

const CELL = 48,
  /** the list of what is near is made anew after so many metres */
  STEP = 6;

export class Herd {
  private readonly cells = new Map<string, Copy[]>();
  private readonly far: number;
  private readonly last = new Vector3(1e9, 0, 0);
  private near: { c: Copy; d: number }[] = [];
  private readonly levels: { mesh: Mesh; g: InstancedBufferGeometry; buf: InstancedBufferAttribute[]; until: number; n: number }[];
  private readonly dark: { mesh: Mesh; g: InstancedBufferGeometry; buf: InstancedBufferAttribute[]; count: number[] } | null = null;
  constructor(
    stage: Stage,
    private readonly plan: HerdPlan,
    copies: readonly Copy[],
  ) {
    this.far = Math.max(...plan.shapes.map(s => s.until));
    this.put(copies);
    const names = plan.attributes ?? ['aPos', 'aNor', 'aUv', 'aCol'],
      make = (geo: BufferGeometry, mat: RawShaderMaterial) => {
        const g = new InstancedBufferGeometry();
        for (const a of names) g.setAttribute(a, geo.getAttribute(a));
        g.setIndex(geo.index);
        const buf = plan.rows.map(n => {
          const b = new InstancedBufferAttribute(new Float32Array(plan.max * 4), 4);
          g.setAttribute(n, b);
          return b;
        });
        g.boundingSphere = new Sphere(new Vector3(), 1e6);
        g.instanceCount = 0;
        const mesh = new Mesh(g, mat);
        mesh.frustumCulled = false;
        mesh.visible = false;
        return { mesh, g, buf };
      };
    this.levels = plan.shapes.map(s => {
      const m = make(s.geo, s.main ?? plan.main);
      if (plan.holes) m.mesh.renderOrder = 1;
      stage.add(m.mesh, null);
      return { ...m, until: s.until, n: 0 };
    });
    if (plan.shade) {
      const m = make(plan.shapes[plan.shapes.length - 1]!.geo, plan.shade);
      stage.add(m.mesh, null);
      m.mesh.layers.set(SHADOW_LAYER);
      this.dark = { ...m, count: REACH.map(() => 0) };
      stage.aims.push(i => {
        if (i < 0) return;
        const d = this.dark!;
        d.g.instanceCount = d.count[i]!;
        d.mesh.visible = d.count[i]! > 0;
      });
    }
  }
  /** puts copies in their places, in place of all that were there */
  put(copies: readonly Copy[]): void {
    this.cells.clear();
    for (const c of copies) {
      const k = `${Math.floor(c.x / CELL)},${Math.floor(c.z / CELL)}`,
        l = this.cells.get(k);
      if (l) l.push(c);
      else this.cells.set(k, [c]);
    }
    this.last.set(1e9, 0, 0);
  }
  get seen(): number {
    return this.levels.reduce((n, l) => n + l.n, 0);
  }
  private static write(buf: readonly InstancedBufferAttribute[], c: Copy, k: number): void {
    for (let i = 0; i < buf.length; i++) {
      const a = buf[i]!.array as Float32Array;
      for (let j = 0; j < 4; j++) a[k * 4 + j] = c.data[i * 4 + j]!;
    }
  }
  private static send(buf: readonly InstancedBufferAttribute[], n: number): void {
    for (const b of buf) {
      b.clearUpdateRanges();
      b.addUpdateRange(0, n * 4);
      b.needsUpdate = true;
    }
  }
  private around(eye: Vector3): void {
    this.last.copy(eye);
    const R = this.far + STEP,
      n = Math.ceil(R / CELL),
      X = Math.floor(eye.x / CELL),
      Z = Math.floor(eye.z / CELL);
    this.near = [];
    for (let j = -n; j <= n; j++)
      for (let i = -n; i <= n; i++)
        for (const c of this.cells.get(`${X + i},${Z + j}`) ?? []) {
          const d = Math.hypot(c.x - eye.x, c.y - eye.y, c.z - eye.z);
          if (d < R + c.r) this.near.push({ c, d });
        }
    this.near.sort((a, b) => a.d - b.d);
    const s = this.dark;
    if (!s) return;
    const all = this.near.slice(0, this.plan.max);
    all.forEach(({ c }, i) => Herd.write(s.buf, c, i));
    // a low sun throws long shadows, so a cascade asks for things from outside of it too
    REACH.forEach((r, i) => {
      s.count[i] = i === 3 ? 0 : all.findIndex(({ c, d }) => d > r * 1.6 + c.r * 7 + STEP);
      if (s.count[i]! < 0) s.count[i] = all.length;
    });
    Herd.send(s.buf, all.length);
  }
  update(eye: Vector3, view: View): void {
    if (this.last.distanceToSquared(eye) > STEP * STEP) this.around(eye);
    const L = this.levels,
      soft = this.plan.soft ?? 0;
    for (const l of L) l.n = 0;
    for (const { c } of this.near) {
      const d = Math.hypot(c.x - eye.x, c.y - eye.y, c.z - eye.z);
      if (d > this.far + c.r || !view.ball(c.x, c.y, c.z, c.r)) continue;
      let from = 0;
      for (const l of L) {
        if (d >= from * (1 - soft) && (d < l.until || l === L[L.length - 1]) && l.n < this.plan.max) Herd.write(l.buf, c, l.n++);
        from = l.until;
      }
    }
    for (const l of L) {
      l.g.instanceCount = l.n;
      l.mesh.visible = l.n > 0;
      if (l.n) Herd.send(l.buf, l.n);
    }
  }
}
