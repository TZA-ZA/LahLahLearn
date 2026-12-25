/* Three things a child's body does when everything is too much: hands over the ears, rocking, and hitting the own head.
   Pure logic on the body points of Safety watch. Lengths are measured in the width of the child's shoulders. */
import type { Dot } from '../watch/body';

export interface BodySigns {
  ears: boolean;
  rocking: boolean;
  hitting: boolean;
  /** 0 to 1 */
  amount: number;
}
const NOTHING: BodySigns = { ears: false, rocking: false, hitting: false, amount: 0 };
const seen = (d: Dot | undefined): d is Dot => !!d && (d.visibility ?? 1) > 0.5;

export class Overload {
  private covered = 0;
  private lastT = 0;
  private sway: { t: number; x: number; y: number }[] = [];
  private near: { t: number; d: number }[][] = [[], []];
  private hits: number[] = [];

  step(t: number, dots: Dot[] | null, aspect: number): BodySigns {
    const dt = Math.min(0.5, Math.max(0, (t - this.lastT) / 1000));
    this.lastT = t;
    const L = dots?.[11],
      R = dots?.[12],
      nose = dots?.[0];
    if (!dots || !seen(L) || !seen(R) || !seen(nose)) {
      this.covered = 0;
      this.sway = [];
      return NOTHING;
    }
    const wide = Math.hypot((L.x - R.x) * aspect, L.y - R.y) || 0.1,
      far = (a: Dot, b: Dot): number => Math.hypot((a.x - b.x) * aspect, a.y - b.y) / wide,
      // hands: the middle of the wrist and the first fingers
      hand = (w: number, i: number, p: number): Dot | null => {
        const v = [dots[w], dots[i], dots[p]].filter(seen);
        return v.length ? { x: v.reduce((n, d) => n + d.x, 0) / v.length, y: v.reduce((n, d) => n + d.y, 0) / v.length } : null;
      },
      left = hand(15, 19, 17),
      right = hand(16, 20, 18),
      ear = (side: 7 | 8): Dot =>
        seen(dots[side]) ? dots[side]! : { x: nose.x + ((side === 7 ? 1 : -1) * 0.34 * wide) / aspect, y: nose.y };

    // both hands on the ears for a while
    const on = !!left && !!right && far(left, ear(7)) < 0.42 && far(right, ear(8)) < 0.42;
    this.covered = on ? this.covered + dt : Math.max(0, this.covered - dt * 2);
    const ears = this.covered > 2.2;

    // rocking: the head goes back and forth again and again, evenly, for at least six seconds
    this.sway.push({ t, x: (nose.x * aspect) / wide, y: nose.y / wide });
    while (this.sway.length && t - this.sway[0]!.t > 9000) this.sway.shift();
    const rocking = this.rocks();

    // hitting: a hand goes quickly to the head, three times in five seconds
    [left, right].forEach((h, i) => {
      const list = this.near[i]!;
      if (!h) {
        list.length = 0;
        return;
      }
      const d = Math.min(far(h, nose), far(h, ear(7)), far(h, ear(8)));
      list.push({ t, d });
      while (list.length && t - list[0]!.t > 420) list.shift();
      const from = Math.max(...list.map(x => x.d));
      if (d < 0.38 && from > 1.02 && (!this.hits.length || t - this.hits[this.hits.length - 1]! > 240)) {
        this.hits.push(t);
        list.length = 0;
      }
    });
    this.hits = this.hits.filter(x => t - x < 5000);
    const hitting = this.hits.length >= 3;
    return { ears, rocking, hitting, amount: Math.max(hitting ? 1 : 0, ears ? 0.92 : 0, rocking ? 0.62 : 0) };
  }

  private rocks(): boolean {
    const s = this.sway;
    if (s.length < 24 || s[s.length - 1]!.t - s[0]!.t < 6000) return false;
    // whichever direction moves more
    const spread = (k: 'x' | 'y'): number => Math.max(...s.map(p => p[k])) - Math.min(...s.map(p => p[k])),
      k = spread('x') >= spread('y') ? 'x' : 'y',
      size = spread(k);
    if (size < 0.28 || size > 1.6) return false;
    const mid = s.reduce((n, p) => n + p[k], 0) / s.length,
      turns: number[] = [];
    let side = 0;
    for (const p of s) {
      const v = p[k] - mid,
        now = v > size * 0.16 ? 1 : v < -size * 0.16 ? -1 : 0;
      if (now && now !== side) {
        if (side) turns.push(p.t);
        side = now;
      }
    }
    if (turns.length < 7) return false;
    const gaps = turns.slice(1).map((x, i) => x - turns[i]!),
      mean = gaps.reduce((a, b) => a + b, 0) / gaps.length,
      off = Math.sqrt(gaps.reduce((n, g) => n + (g - mean) ** 2, 0) / gaps.length) / mean;
    // a dance to music can look the same, so nobody asks on the dance pages (see watcher.ts), and rocking alone only leads to a question
    return mean > 260 && mean < 1400 && off < 0.24;
  }
}
