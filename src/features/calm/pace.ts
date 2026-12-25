/* How fast the friend breathes. It begins near the child's own speed and gets slower breath by breath. No holding: young
   children, and children who are scared, feel worse when they hold their breath. Breathing out is always the longer part. */
export interface Breath {
  in: number;
  out: number;
}
export const BREATHS = 5;
/** Breath number `i` of `n` in seconds. `rate` is the child's own breathing in breaths a minute, when a helper heard it. */
export function breathOf(i: number, rate: number | null = null, n = BREATHS): Breath {
  const start = rate ? Math.min(7, Math.max(4.4, (60 / rate) * 1.7)) : 5.8,
    end = 9.2,
    u = n > 1 ? Math.min(1, i / (n - 1)) : 1,
    all = start + (end - start) * u;
  return { in: all * 0.42, out: all * 0.58 };
}
/** squeeze and let go */
export const HUGS = 4;
export const hugOf = (): Breath => ({ in: 4.5, out: 4 });

const ease = (x: number): number => 0.5 - Math.cos(Math.PI * Math.min(1, Math.max(0, x))) / 2;
export interface Now {
  /** which breath, from 0. Equal to the number of breaths when it is over */
  i: number;
  part: 'in' | 'out';
  /** 0 is out, 1 is in */
  b: number;
  over: boolean;
}
export function at(seconds: number, list: Breath[]): Now {
  let t = Math.max(0, seconds);
  for (let i = 0; i < list.length; i++) {
    const x = list[i]!;
    if (t < x.in) return { i, part: 'in', b: ease(t / x.in), over: false };
    t -= x.in;
    if (t < x.out) return { i, part: 'out', b: 1 - ease(t / x.out), over: false };
    t -= x.out;
  }
  return { i: list.length, part: 'out', b: 0, over: true };
}
