/* Turns of bones: as three rows of numbers for drawing, as four numbers for mixing. */
export type P3 = [number, number, number];
/** a turn as three rows */
export type M3 = [number, number, number, number, number, number, number, number, number];
export type Q = [x: number, y: number, z: number, w: number];
export const ONE: M3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
type V = readonly number[];
export const mul = (a: M3, b: M3): M3 => {
  const o = [] as unknown as M3;
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3]! * b[c]! + a[r * 3 + 1]! * b[c + 3]! + a[r * 3 + 2]! * b[c + 6]!;
  return o;
};
export const go = (m: M3, v: V): P3 => [
  m[0] * v[0]! + m[1] * v[1]! + m[2] * v[2]!,
  m[3] * v[0]! + m[4] * v[1]! + m[5] * v[2]!,
  m[6] * v[0]! + m[7] * v[1]! + m[8] * v[2]!,
];
export const rx = (a: number): M3 => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)];
export const ry = (a: number): M3 => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)];
export const rz = (a: number): M3 => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1];
export const add = (a: V, b: V, k = 1): P3 => [a[0]! + b[0]! * k, a[1]! + b[1]! * k, a[2]! + b[2]! * k],
  sub = (a: V, b: V): P3 => add(a, b, -1),
  dot = (a: V, b: V): number => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!,
  len = (a: V): number => Math.sqrt(dot(a, a)),
  unit = (a: V): P3 => {
    const l = len(a) || 1;
    return [a[0]! / l, a[1]! / l, a[2]! / l];
  },
  cr = (a: V, b: V): P3 => [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!];

/** the turn that brings direction a (with its side p) to direction b (with its side q) */
export function aim(a: P3, p: P3, b: P3, q: P3): M3 {
  const A = unit(a),
    B = unit(b),
    Ap = unit(
      sub(
        p,
        A.map(x => x * dot(p, A)),
      ),
    ),
    Bq = unit(
      sub(
        q,
        B.map(x => x * dot(q, B)),
      ),
    ),
    Ac = cr(A, Ap),
    Bc = cr(B, Bq),
    o = [] as unknown as M3;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = B[r]! * A[c]! + Bq[r]! * Ap[c]! + Bc[r]! * Ac[c]!;
  return o;
}
/** where the knee has to be, so that a leg of two bones reaches from a to b */
export function knee(a: P3, b: P3, l1: number, l2: number, pole: P3): { mid: P3; end: P3 } {
  const d = sub(b, a),
    L = Math.max(1e-4, Math.min(len(d), (l1 + l2) * 0.9995)),
    n = unit(d),
    x = (l1 * l1 - l2 * l2 + L * L) / (2 * L),
    h = Math.sqrt(Math.max(0, l1 * l1 - x * x)),
    p = unit(
      sub(
        pole,
        n.map(q => q * dot(pole, n)),
      ),
    );
  return { mid: add(add(a, n, x), p, h), end: add(a, n, L) };
}

export function quat(m: M3): Q {
  const t = m[0] + m[4] + m[8];
  if (t > 0) {
    const s = Math.sqrt(t + 1) * 2;
    return [(m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s, s / 4];
  }
  if (m[0] > m[4] && m[0] > m[8]) {
    const s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2;
    return [s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s, (m[7] - m[5]) / s];
  }
  if (m[4] > m[8]) {
    const s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2;
    return [(m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s, (m[2] - m[6]) / s];
  }
  const s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2;
  return [(m[2] + m[6]) / s, (m[5] + m[7]) / s, s / 4, (m[3] - m[1]) / s];
}
export const rows = ([x, y, z, w]: Q): M3 => [
  1 - 2 * (y * y + z * z),
  2 * (x * y - z * w),
  2 * (x * z + y * w),
  2 * (x * y + z * w),
  1 - 2 * (x * x + z * z),
  2 * (y * z - x * w),
  2 * (x * z - y * w),
  2 * (y * z + x * w),
  1 - 2 * (x * x + y * y),
];
/** what is still missing from one turn to another, as an axis whose length is the angle */
export function between3(from: M3, to: M3): P3 {
  const t = [from[0], from[3], from[6], from[1], from[4], from[7], from[2], from[5], from[8]] as M3,
    q = quat(mul(to, t)),
    s = q[3] < 0 ? -1 : 1,
    v = Math.hypot(q[0], q[1], q[2]),
    a = 2 * Math.atan2(v, q[3] * s),
    k = v > 1e-6 ? (a / v) * s : 2 * s;
  return [q[0] * k, q[1] * k, q[2] * k];
}
export function byAxis(v: V): M3 {
  const a = len(v);
  if (a < 1e-6) return [...ONE];
  const s = Math.sin(a / 2) / a;
  return rows([v[0]! * s, v[1]! * s, v[2]! * s, Math.cos(a / 2)]);
}
