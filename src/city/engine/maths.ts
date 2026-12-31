/* Small sums used everywhere in the city. Everything that looks random comes from a number, so the city is the same on
   every device and every day. */

export const clamp = (x: number, a = 0, b = 1): number => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number): number => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** goes towards a value at the same speed on slow and fast devices */
export const damp = (a: number, b: number, rate: number, dt: number): number => lerp(b, a, Math.exp(-rate * dt));
export const TAU = Math.PI * 2;
/** the short way round from one direction to another */
export const turn = (from: number, to: number): number => {
  const d = (to - from) % TAU;
  return d > Math.PI ? d - TAU : d < -Math.PI ? d + TAU : d;
};

export type Rng = () => number;
export function rng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const pick = <T>(r: Rng, list: readonly T[]): T => list[Math.min(list.length - 1, Math.floor(r() * list.length))]!;
export const between = (r: Rng, a: number, b: number): number => a + r() * (b - a);
/** two random numbers with a bell shape */
export function bell(r: Rng): [number, number] {
  const m = Math.sqrt(-2 * Math.log(Math.max(1e-9, r()))),
    a = TAU * r();
  return [m * Math.cos(a), m * Math.sin(a)];
}

const hash = (x: number, y: number): number => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** soft noise between -1 and 1 */
export function noise(x: number, y: number): number {
  const xi = Math.floor(x),
    yi = Math.floor(y),
    fx = x - xi,
    fy = y - yi,
    u = fx * fx * fx * (fx * (fx * 6 - 15) + 10),
    v = fy * fy * fy * (fy * (fy * 6 - 15) + 10),
    g = (ix: number, iy: number, dx: number, dy: number) => {
      const a = hash(ix, iy) * TAU;
      return Math.cos(a) * dx + Math.sin(a) * dy;
    };
  return (
    1.5 *
    lerp(
      lerp(g(xi, yi, fx, fy), g(xi + 1, yi, fx - 1, fy), u),
      lerp(g(xi, yi + 1, fx, fy - 1), g(xi + 1, yi + 1, fx - 1, fy - 1), u),
      v,
    )
  );
}
/** hills: many noises on top of each other, every one finer than the last */
export function fbm(x: number, y: number, octaves: number): number {
  let s = 0,
    a = 0.5;
  for (let i = 0; i < octaves; i++, a *= 0.5) {
    s += a * noise(x, y);
    [x, y] = [x * 1.6 + y * 1.2 + 13.7, y * 1.6 - x * 1.2 + 7.1];
  }
  return s;
}
/** Mountains with sharp ridges: every layer is folded, and the finer ones only grow where the ridge already is
    (a ridged multifractal). 0 to about 1. */
export function ridged(x: number, y: number, octaves: number): number {
  let s = 0,
    a = 0.55,
    w = 1;
  for (let i = 0; i < octaves; i++, a *= 0.48) {
    let n = 1 - Math.abs(noise(x, y));
    n = n * n * w;
    s += a * n;
    w = clamp(n * 1.7);
    [x, y] = [x * 1.6 + y * 1.2 + 5.3, y * 1.6 - x * 1.2 + 11.9];
  }
  return s;
}
