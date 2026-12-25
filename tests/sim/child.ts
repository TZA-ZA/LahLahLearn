/* A made-up child for testing Safety watch: a body with bones, moved through poses and seen by a pretend camera.
   It gives the same 33 points as the real body model, with shaky points and hidden limbs. */
import type { BodyFrame, Dot } from '../../src/features/watch/body';

type V = [number, number, number];
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a: V, b: V): V => add(a, b, -1);
const len = (a: V): number => Math.hypot(...a);
const unit = (a: V): V => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mixV = (a: V, b: V, u: number): V => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];

/** Numbers that look random but are the same every run. */
export function dice(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Metres; y is up; the camera looks along -z from z > 0. */
export interface Shape {
  hips: V;
  /** from the hips to the shoulders, and from the shoulders to the head */
  back: V;
  neck: V;
  /** to the child's left */
  side: V;
  thigh: [V, V];
  shin: [V, V];
  upper: [V, V];
  fore: [V, V];
}
const D: V = [0, -1, 0];
export const stand = (x = 0, z = 0): Shape => ({
  hips: [x, 0.5, z],
  back: [0, 1, 0],
  neck: [0, 1, 0],
  side: [1, 0, 0],
  thigh: [D, D],
  shin: [D, D],
  upper: [
    [0.18, -1, 0.05],
    [-0.18, -1, 0.05],
  ],
  fore: [
    [0.05, -1, 0.25],
    [-0.05, -1, 0.25],
  ],
});
export const chair = (x = 0, z = 0): Shape => ({
  ...stand(x, z),
  hips: [x, 0.33, z],
  thigh: [
    [0.15, -0.05, 1],
    [-0.15, -0.05, 1],
  ],
  fore: [
    [-0.2, 0, 1],
    [0.2, 0, 1],
  ],
});
export const floor = (x = 0, z = 0): Shape => ({
  ...stand(x, z),
  hips: [x, 0.08, z],
  thigh: [
    [0.8, 0.12, 0.6],
    [-0.8, 0.12, 0.6],
  ],
  shin: [
    [-0.9, -0.1, 0.3],
    [0.9, -0.1, 0.3],
  ],
  fore: [
    [-0.2, 0.1, 1],
    [0.2, 0.1, 1],
  ],
});
/** Lying with the head towards `dir`; on the back, or on the tummy. */
export const lie = (x: number, z: number, dir: V, tummy = false): Shape => {
  const b = unit(dir),
    side = unit(cross([0, tummy ? -1 : 1, 0], b)),
    f = tummy ? -1 : 1,
    down: V = [-b[0], 0.02, -b[2]];
  return {
    hips: [x, 0.09, z],
    back: b,
    neck: add(b, [0, 0.12 * f, 0]),
    side,
    thigh: [add(down, side, 0.2), add(down, side, -0.25)],
    shin: [add(down, side, 0.05), add(down, side, -0.4)],
    upper: [add(side, b, -0.4), add(add([0, 0, 0], side, -1), b, -0.7)],
    fore: [add(side, b, 0.6), add([0, 0, 0], b, -1)],
  };
};
export const bend = (x = 0, z = 0): Shape => ({
  ...stand(x, z),
  back: [0.1, -0.1, 1],
  neck: [0, -0.6, 0.7],
  upper: [D, D],
  fore: [D, D],
});
const parts = ['thigh', 'shin', 'upper', 'fore'] as const;
export function between(a: Shape, b: Shape, u: number): Shape {
  const o = {
    hips: mixV(a.hips, b.hips, u),
    back: unit(mixV(a.back, b.back, u)),
    neck: unit(mixV(a.neck, b.neck, u)),
    side: unit(mixV(a.side, b.side, u)),
  } as Shape;
  for (const k of parts) o[k] = [unit(mixV(unit(a[k][0]), unit(b[k][0]), u)), unit(mixV(unit(a[k][1]), unit(b[k][1]), u))];
  return o;
}

export interface Camera {
  /** height above the floor, distance, tilt down in degrees */
  high: number;
  far: number;
  tilt: number;
  aspect: number;
  /** children are 0.9 to 1.35 m */
  tall: number;
  shake: number;
  /** height of a table that hides everything below it, 0 for none */
  table: number;
  /** degrees from top to bottom */
  fov: number;
}
/** The 33 points of the body in metres, in the room. */
export function joints(s: Shape, tall: number): { w: V[]; hip: V } {
  const k = tall / 1.1;
  const T = 0.3 * k,
    W = 0.13 * k,
    H = 0.08 * k,
    up = unit(s.back),
    side = unit(s.side),
    hip: V = [s.hips[0], s.hips[1] * k, s.hips[2]],
    neck = add(hip, up, T),
    head = add(neck, unit(s.neck), 0.17 * k),
    front = unit(cross(side, unit(s.neck)));
  const w: V[] = Array.from({ length: 33 }, () => head);
  const face = (i: number, sx: number, uy: number, fz: number) => {
    w[i] = add(add(add(head, side, sx * k), unit(s.neck), uy * k), front, fz * k);
  };
  face(0, 0, 0, 0.1);
  [1, 2, 3].forEach((i, q) => face(i, 0.02 + q * 0.012, 0.03, 0.08));
  [4, 5, 6].forEach((i, q) => face(i, -0.02 - q * 0.012, 0.03, 0.08));
  face(7, 0.075, 0, 0);
  face(8, -0.075, 0, 0);
  face(9, 0.025, -0.04, 0.085);
  face(10, -0.025, -0.04, 0.085);
  for (const [q, m] of [
    [0, 1],
    [1, -1],
  ] as const) {
    const sh = add(neck, side, W * m),
      hp = add(hip, side, H * m),
      el = add(sh, unit(s.upper[q]), 0.18 * k),
      wr = add(el, unit(s.fore[q]), 0.16 * k),
      kn = add(hp, unit(s.thigh[q]), 0.25 * k),
      an = add(kn, unit(s.shin[q]), 0.25 * k);
    w[11 + q] = sh;
    w[13 + q] = el;
    w[15 + q] = wr;
    [17, 19, 21].forEach((i, j) => (w[i + q] = add(add(wr, unit(s.fore[q]), 0.05 * k), side, (j - 1) * 0.02)));
    w[23 + q] = hp;
    w[25 + q] = kn;
    w[27 + q] = an;
    w[29 + q] = add(an, front, -0.03 * k);
    w[31 + q] = add(an, front, 0.09 * k);
  }
  return { w, hip };
}
export function see(s: Shape, c: Camera, t: number, r: () => number): BodyFrame {
  const n = () => (r() + r() + r() - 1.5) * c.shake * 1.6,
    { w, hip } = joints(s, c.tall);
  const a = (c.tilt * Math.PI) / 180,
    F = 0.5 / Math.tan((c.fov * Math.PI) / 360);
  const dots: Dot[] = w.map(p => {
    const y = p[1] - c.high,
      z = c.far - p[2],
      Y = y * Math.cos(a) + z * Math.sin(a),
      Z = z * Math.cos(a) - y * Math.sin(a),
      sx = 0.5 - ((p[0] / Z) * F) / c.aspect,
      sy = 0.5 - (Y / Z) * F,
      out = Z < 0.2 || sx < -0.02 || sx > 1.02 || sy < -0.02 || sy > 1.02,
      hidden = c.table > 0 && p[1] < c.table;
    return { x: sx + n() / c.aspect, y: sy + n(), z: 0, visibility: out || hidden ? 0.1 + r() * 0.2 : r() < 0.012 ? 0.3 : 0.9 };
  });
  const seen = dots.filter(d => (d.visibility ?? 0) > 0.5).length;
  if (seen < 6) return { t, dots: null, world: null, aspect: c.aspect };
  // metres around the hips, y down, as the model gives them; it only sees through its own camera, so a tilt stays in
  const world: Dot[] = w.map((p, i) => {
    const q = sub(p, hip),
      Y = q[1] * Math.cos(a) - q[2] * Math.sin(a),
      Z = -q[2] * Math.cos(a) - q[1] * Math.sin(a),
      e = () => (r() + r() - 1) * 0.045;
    return { x: -q[0] + e(), y: -Y + e(), z: Z + e() * 1.8, visibility: dots[i]!.visibility! };
  });
  return { t, dots, world, aspect: c.aspect };
}

export type Step = [seconds: number, to: Shape | ((u: number, t: number) => Shape), how?: 'even' | 'soft' | 'fall'];
/** Plays a list of poses: the body at each moment. */
export function* moves(start: Shape, steps: Step[], r: () => number, rate?: number): Generator<{ t: number; shape: Shape }> {
  let t = 1000,
    from = start;
  const hz = rate ?? 8 + r() * 6;
  for (const [sec, to, how = 'soft'] of steps) {
    const n = Math.max(1, Math.round(sec * hz));
    let last = from;
    for (let i = 1; i <= n; i++) {
      const u = i / n,
        e = how === 'fall' ? u ** 1.9 : how === 'soft' ? u * u * (3 - 2 * u) : u;
      last = typeof to === 'function' ? to(u, u * sec) : between(from, to, e);
      t += 1000 / hz + (r() - 0.5) * 30;
      yield { t, shape: last };
    }
    from = last;
  }
}
/** The same as camera frames. */
export function* film(start: Shape, steps: Step[], c: Camera, r: () => number, rate?: number): Generator<BodyFrame> {
  for (const m of moves(start, steps, r, rate)) yield see(m.shape, c, m.t, r);
}
