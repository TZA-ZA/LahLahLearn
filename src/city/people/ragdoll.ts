/* A body that really falls: heavy points held together by bones, with muscles that pull each point back to where the
   pose wants it (active ragdoll). Weak muscles let it tumble softly; then they get strong again and the child stands up.
   Nobody is ever hurt in the city. */
import { clamp } from '../engine/maths';
import { add, aim, dot, len, type M3, type P3, sub, unit } from './turns';

/** the sixteen joints, and the top of the head */
const TOP = 16;
const BONES: readonly (readonly [number, number, number])[] = [
  // pairs that keep their distance, and how strictly
  [0, 1, 1],
  [1, 2, 1],
  [2, 3, 1],
  [3, TOP, 1],
  [2, 4, 1],
  [2, 7, 1],
  [3, 4, 1],
  [3, 7, 1],
  [4, 7, 1],
  [4, 5, 1],
  [5, 6, 1],
  [7, 8, 1],
  [8, 9, 1],
  [0, 10, 1],
  [0, 13, 1],
  [10, 13, 1],
  [1, 10, 1],
  [1, 13, 1],
  [10, 11, 1],
  [11, 12, 1],
  [13, 14, 1],
  [14, 15, 1],
  // a back bends, but not like a rope
  [0, 2, 0.6],
  [1, 3, 0.5],
  [4, 10, 0.25],
  [7, 13, 0.25],
  [4, 13, 0.2],
  [7, 10, 0.2],
  [TOP, 4, 0.25],
  [TOP, 7, 0.25],
];
const HEAVY = [3, 2, 3, 1.5, 1, 0.6, 0.4, 1, 0.6, 0.4, 1.4, 0.9, 0.6, 1.4, 0.9, 0.6, 1.2],
  THICK = [0.1, 0.09, 0.1, 0.075, 0.05, 0.035, 0.03, 0.05, 0.035, 0.03, 0.07, 0.045, 0.045, 0.07, 0.045, 0.045, 0.06];

export class Ragdoll {
  readonly p: P3[] = [];
  private readonly old: P3[] = [];
  private readonly rest: number[];
  /** 0 = asleep, 1 = as strong as the pose */
  muscle = 0.06;
  t = 0;
  done = false;
  constructor(
    private readonly J: readonly P3[],
    private readonly high: number,
    start: readonly P3[],
    speed: P3,
    private readonly lie = 0.75,
  ) {
    const r = [...J, this.top(J)];
    this.rest = BONES.map(([a, b]) => len(sub(r[a]!, r[b]!)));
    start.forEach((q, i) => {
      this.p.push([...q]);
      // the upper part keeps more of the speed: it tips over
      const k = 0.55 + 0.6 * (r[i]![1] / high);
      this.old.push(add(q, speed, -k / 120));
    });
  }
  private top(J: readonly P3[]): P3 {
    return [J[3]![0], this.high * 0.985, J[3]![2]];
  }
  /** @param goal where the pose has every joint, with the top of the head at the end */
  update(dt: number, goal: readonly P3[], floor: (x: number, z: number, y: number) => number): void {
    this.t += dt;
    // lies for a moment, then the muscles come back
    this.muscle = clamp(this.t < this.lie ? 0.05 : 0.05 + ((this.t - this.lie) / 1.05) ** 1.6);
    if (this.t > this.lie + 1.15) this.done = true;
    const n = Math.max(1, Math.round(Math.min(dt, 0.05) * 120)),
      { p, old, rest, high } = this,
      pull = 420 * this.muscle ** 2 * (this.muscle > 0.5 ? 2.4 : 1);
    for (let s = 0; s < n; s++) {
      const h = 1 / 120;
      for (let i = 0; i < p.length; i++) {
        const a = p[i]!,
          b = old[i]!,
          g = goal[i]!,
          slow = 1 - 0.012 - this.muscle * 0.1;
        for (let c = 0; c < 3; c++) {
          const v = (a[c]! - b[c]!) * slow;
          b[c] = a[c]!;
          a[c] =
            a[c]! + clamp(v, -0.12, 0.12) + ((c === 1 ? -9.81 * (1 - this.muscle) : 0) + clamp((g[c]! - a[c]!) * pull, -90, 90)) * h * h;
        }
      }
      for (let it = 0; it < 8; it++) {
        BONES.forEach(([i, j, k], q) => {
          const a = p[i]!,
            b = p[j]!,
            d = sub(b, a),
            l = len(d) || 1e-6,
            f = ((l - rest[q]!) / l) * k,
            wa = 1 / HEAVY[i]!,
            wb = 1 / HEAVY[j]!,
            sum = wa + wb;
          for (let c = 0; c < 3; c++) {
            a[c] = a[c]! + (d[c]! * f * wa) / sum;
            b[c] = b[c]! - (d[c]! * f * wb) / sum;
          }
        });
        for (let i = 0; i < p.length; i++) {
          const a = p[i]!,
            y = floor(a[0], a[2], a[1] + 0.3) + THICK[i]! * high;
          if (a[1] < y) {
            a[1] = y;
            // the ground holds on
            const b = old[i]!;
            b[0] += (a[0] - b[0]) * 0.32;
            b[2] += (a[2] - b[2]) * 0.32;
            b[1] = Math.min(b[1], y);
          }
        }
      }
    }
  }
  /** the turns of the bones that belong to the points */
  turns(): M3[] {
    const { p, J } = this,
      r = (a: number, b: number): P3 => sub(J[b]!, J[a]!),
      d = (a: number, b: number): P3 => sub(p[b]!, p[a]!),
      X: P3 = [1, 0, 0],
      hip = d(13, 10),
      sh = d(7, 4),
      mid = unit(add(unit(hip), unit(sh))),
      out = Array.from({ length: 16 }) as M3[];
    out[0] = aim(r(0, 1), X, d(0, 1), hip);
    out[1] = aim(r(1, 2), X, d(1, 2), mid);
    out[2] = aim(r(2, 3), X, d(2, 3), sh);
    out[3] = aim(sub(this.top(J), J[3]!), X, sub(p[TOP]!, p[3]!), sh);
    const front = go3(out[2], [0, 0, 1]),
      ahead = go3(out[0], [0, 0, 1]);
    for (const [a, b, c, knees] of [
      [4, 5, 6, false],
      [7, 8, 9, false],
      [10, 11, 12, true],
      [13, 14, 15, true],
    ] as const) {
      const bend = sub(p[b]!, add(p[a]!, sub(p[c]!, p[a]!), 0.5)),
        way = knees ? ahead : ([-front[0], -front[1], -front[2]] as P3),
        pole: P3 = len(bend) > 0.02 * this.high && dot(bend, way) > 0 ? bend : way,
        side: P3 = knees ? [0, 0, 1] : [0, 0, -1];
      out[a] = aim(r(a, b), side, d(a, b), pole);
      out[b] = aim(r(b, c), side, d(b, c), pole);
      out[c] = out[b];
    }
    return out;
  }
}
const go3 = (m: M3, v: P3): P3 => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];
