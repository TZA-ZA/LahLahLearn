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

/* A real breath is not a wave. The air comes in quickly and then slower, there is a short moment when it is full, it falls out
   fast at first and then trickles, and the body rests before the next one. The pictures of the friends were filmed on these curves. */
const soft = (x: number): number => x * x * (3 - 2 * x),
  share = (x: number): number => Math.min(1, Math.max(0, x));
/** how full, for a share `u` of the way in */
export const filling = (u: number): number => soft(share(u / 0.92) ** 0.8);
/** how full, for a share `u` of the way out */
export const emptying = (u: number): number => 1 - soft(share(u / 0.86) ** 0.72);

export interface Now {
  /** which breath, from 0. Equal to the number of breaths when it is over */
  i: number;
  part: 'in' | 'out';
  /** how much of this part is done, 0 to 1 */
  u: number;
  /** 0 is out, 1 is in */
  b: number;
  over: boolean;
}
export function at(seconds: number, list: Breath[]): Now {
  let t = Math.max(0, seconds);
  for (let i = 0; i < list.length; i++) {
    const x = list[i]!;
    if (t < x.in) return { i, part: 'in', u: t / x.in, b: filling(t / x.in), over: false };
    t -= x.in;
    if (t < x.out) return { i, part: 'out', u: t / x.out, b: emptying(t / x.out), over: false };
    t -= x.out;
  }
  return { i: list.length, part: 'out', u: 1, b: 0, over: true };
}
/** between the exercises the friend simply goes on breathing */
const REST: Breath = { in: 3.2, out: 4.6 };
export const resting = (seconds: number): Now => at(seconds % (REST.in + REST.out), [REST]);
