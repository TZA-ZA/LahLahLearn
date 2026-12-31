/* The waves of the sea as the wind makes them (JONSWAP spectrum). Thousands of small waves, each with its own length,
   direction and speed; the graphics chip adds them all up. The strongest ones are also added up here, so that a boat
   floats on the same waves that the child sees. */
import { bell, rng, TAU } from '../engine/maths';

const G = 9.81;
/** size of the three patches of sea in metres: long waves, short waves, ripples */
export const PATCH = [420, 74, 13] as const;
/** how far the tops lean forward */
export const LEAN = 1.15;

export interface Wind {
  /** metres a second */
  speed: number;
  /** where the waves go, as an angle in x and z */
  to: number;
  /** open water in front of the wind, in metres */
  fetch: number;
}
interface Mode {
  kx: number;
  kz: number;
  w: number;
  a: number;
  p: number;
}
/** how much energy waves of one speed have */
export function jonswap(w: number, wind: Wind): number {
  const peak = 22 * Math.cbrt((G * G) / (wind.speed * wind.fetch)),
    alpha = 0.076 * ((wind.speed * wind.speed) / (wind.fetch * G)) ** 0.22,
    s = w <= peak ? 0.07 : 0.09,
    r = Math.exp(-((w - peak) ** 2) / (2 * s * s * peak * peak));
  return ((alpha * G * G) / w ** 5) * Math.exp(-1.25 * (peak / w) ** 4) * 3.3 ** r;
}

export class Spectrum {
  /** three squares next to each other: first two numbers for k, last two for the wave the other way */
  readonly data: Float32Array;
  readonly modes: Mode[] = [];
  constructor(
    readonly n: number,
    readonly wind: Wind,
    count = 44,
  ) {
    this.data = new Float32Array(n * 3 * n * 4);
    const r = rng(2027),
      cut = [0, 0.62, 3.6, 1e9],
      all: Mode[] = [];
    PATCH.forEach((L, c) => {
      const dk = TAU / L,
        h: [number, number][] = [];
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const kx = (i < n / 2 ? i : i - n) * dk,
            kz = (j < n / 2 ? j : j - n) * dk,
            k = Math.hypot(kx, kz),
            g = bell(r);
          let a = 0;
          if (k > 1e-4 && k >= cut[c]! && k < cut[c + 1]! && i !== n / 2 && j !== n / 2) {
            const w = Math.sqrt(G * k),
              // the waves travel against k (see height)
              off = Math.atan2(-kz, -kx) - wind.to,
              s = 5,
              // the share of every direction; the number makes all shares together 1
              dir = Math.cos(off / 2) ** (2 * s) * 0.6462,
              p = (jonswap(w, wind) * (0.5 * Math.sqrt(G / k)) * dir) / k;
            a = Math.sqrt((p * dk * dk) / 2);
          }
          h.push([(g[0] * a) / Math.SQRT2, (g[1] * a) / Math.SQRT2]);
        }
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const a = h[j * n + i]!,
            b = h[((n - j) % n) * n + ((n - i) % n)]!,
            at = (j * n * 3 + c * n + i) * 4;
          this.data.set([a[0], a[1], b[0], -b[1]], at);
          const m = Math.hypot(a[0], a[1]);
          if (m > 0 && c < 2) {
            const kx = (i < n / 2 ? i : i - n) * dk,
              kz = (j < n / 2 ? j : j - n) * dk;
            all.push({ kx, kz, w: Math.sqrt(G * Math.hypot(kx, kz)), a: 2 * m, p: Math.atan2(a[1], a[0]) });
          }
        }
    });
    this.modes = all.sort((a, b) => b.a - a.a).slice(0, count);
  }
  /** height of the sea at a place, without the smallest waves */
  height(x: number, z: number, t: number): number {
    let s = 0;
    for (const m of this.modes) s += m.a * Math.cos(m.kx * x + m.kz * z + m.w * t + m.p);
    return s;
  }
}
/** Near the beach and in the river the sea is quiet. */
export const quiet = (floor: number): number => {
  const t = Math.min(1, Math.max(0, (-floor - 0.4) / 15));
  return 0.1 + 0.9 * t * t * (3 - 2 * t);
};
