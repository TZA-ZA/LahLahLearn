/* What a body remembers from one picture to the next. Real bodies are never only a pose: arms and hair come late,
   a foot that stands stays where it is, and a change from one movement to another takes a moment. */
import { clamp, damp, turn as way } from '../engine/maths';
import type { Ragdoll } from './ragdoll';
import { between3, byAxis, type M3, mul, type P3 } from './turns';

/** something that is pulled to its goal and swings a little past it */
export class Spring {
  x = 0;
  v = 0;
  constructor(
    private readonly w: number,
    private readonly z: number,
  ) {}
  to(goal: number, dt: number): number {
    // small steps keep stiff springs steady when pictures come slowly
    const n = Math.max(1, Math.ceil((dt * this.w) / 0.5)),
      h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += ((goal - this.x) * this.w * this.w - 2 * this.z * this.w * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  set(x: number): void {
    this.x = x;
    this.v = 0;
  }
}
export interface Foot {
  /** how it moves now */
  how: 'stand' | 'swing' | 'air' | 'other';
  /** the place on the ground where it is locked */
  x: number;
  z: number;
  turn: number;
  /** a small step while standing: 0 = none, up to 1 */
  step: number;
  from: P3;
  last: P3;
  off: P3;
}
const foot = (): Foot => ({ how: 'other', x: 0, z: 0, turn: 0, step: 0, from: [0, 0, 0], last: [0, 0, 0], off: [0, 0, 0] });

/** how long the old movement can still be felt after a change, in seconds */
const FADE = 0.36;

export class Body {
  readonly feet: [Foot, Foot] = [foot(), foot()];
  /** lean forward and to the side */
  readonly ahead = new Spring(9, 0.75);
  readonly aside = new Spring(9, 0.75);
  /** knees, hips, back and arms of a jump follow each other */
  readonly low = new Spring(24, 0.62);
  readonly back = new Spring(17, 0.6);
  readonly arms = new Spring(13, 0.5);
  readonly swing = [new Spring(26, 0.5), new Spring(26, 0.5)] as const;
  readonly fore = [new Spring(18, 0.42), new Spring(18, 0.42)] as const;
  readonly hand = [new Spring(15, 0.38), new Spring(15, 0.38)] as const;
  readonly twist = new Spring(13, 0.6);
  readonly wave = [new Spring(12, 0.8), new Spring(9, 0.7), new Spring(8, 0.6)] as const;
  readonly grip = [new Spring(16, 0.9), new Spring(16, 0.9)] as const;
  /** hair, a scarf and a school bag */
  readonly hairX = new Spring(10, 0.22);
  readonly hairZ = new Spring(10, 0.22);
  drop = 0;
  /** how far the back bends to reach something with the hands */
  lean = 0;
  rag: Ragdoll | null = null;
  /** true until the first picture */
  fresh = true;
  private turn = 0;
  private spin = 0;
  private speed = 0;
  private key = '';
  private readonly was = new Map<number, M3>();
  /** how fast each bone turned from the last picture to this one */
  private readonly fast = new Map<number, P3>();
  /** at the last change: how far off each bone was, and how fast it went away from the new pose */
  private readonly off = new Map<number, readonly [P3, P3]>();
  private lastRoot: P3 = [0, 0, 0];
  private rootFast: P3 = [0, 0, 0];
  private rootOff: readonly [P3, P3] = [
    [0, 0, 0],
    [0, 0, 0],
  ];
  /** the new pose at the change, before anything was added */
  private readonly raw = new Map<number, M3>();
  private rawRoot: P3 = [0, 0, 0];
  private dt = 1 / 60;
  private changed = false;
  private second = false;
  private fade = 1;

  /** speed of turning and of getting faster, both smooth */
  motion(turn: number, speed: number, dt: number): { spin: number; push: number } {
    if (this.fresh) {
      this.turn = turn;
      this.speed = speed;
    }
    this.dt = Math.max(dt, 1e-3);
    const s = clamp(way(this.turn, turn) / Math.max(dt, 1e-3), -8, 8),
      push = clamp((speed - this.speed) / Math.max(dt, 1e-3), -14, 14);
    this.turn = turn;
    this.speed = speed;
    this.spin = damp(this.spin, s, 14, dt);
    return { spin: this.spin, push };
  }
  /** Inertialization: when a new movement begins, the body keeps the difference to the last picture and also the speed
      it had, and both fade away: nothing jumps, nothing stops dead, and no two poses have to be mixed. In the first
      picture everything goes on as it did; in the second one the speed of the new movement is known too, and the fading
      begins. `key` names the movement. */
  begin(key: string, dt: number): void {
    this.changed = !this.fresh && key !== this.key;
    this.key = key;
    this.second = !this.changed && this.fade === 0;
    this.fade = this.changed ? 0 : this.fade + dt;
  }
  /** what is left of the difference and of the speed: a curve that begins with exactly that speed and ends at rest */
  private left([d, v]: readonly [P3, P3]): P3 {
    const t = clamp(this.fade / FADE),
      a = (1 - t) ** 3 * (1 + 3 * t),
      b = (1 - t) ** 3 * this.fade;
    return [d[0] * a + v[0] * b, d[1] * a + v[1] * b, d[2] * a + v[2] * b];
  }
  soft(bone: number, r: M3): M3 {
    const last = this.was.get(bone),
      v = this.fast.get(bone);
    if (this.changed && last && v) {
      const k = this.dt * Math.min(1, 0.4 / (Math.hypot(...v) * this.dt || 1)),
        on = mul(byAxis([v[0] * k, v[1] * k, v[2] * k]), last);
      this.raw.set(bone, r);
      this.off.delete(bone);
      this.seen(bone, on);
      return on;
    }
    const raw = this.raw.get(bone);
    if (this.second && raw && last && v) {
      // the speed of the difference: where both would be a hundredth of a second later
      const h = 0.01,
        own = between3(raw, r),
        n = h / this.dt,
        d = between3(raw, last),
        d2 = between3(mul(byAxis([own[0] * n, own[1] * n, own[2] * n]), raw), mul(byAxis([v[0] * h, v[1] * h, v[2] * h]), last)),
        w = [0, 1, 2].map(i => (d2[i]! - d[i]!) / h) as P3;
      this.off.set(bone, [d, Math.hypot(...w) < 40 ? w : [0, 0, 0]]);
    }
    let out = r;
    const o = this.off.get(bone);
    if (o) {
      if (this.fade >= FADE) this.off.delete(bone);
      else out = mul(byAxis(this.left(o)), r);
    }
    this.seen(bone, out);
    return out;
  }
  softRoot(p: P3): P3 {
    const { dt, rootFast: v, lastRoot: last } = this;
    if (this.changed) {
      const on = [0, 1, 2].map(i => last[i]! + v[i]! * dt) as P3,
        far = Math.hypot(on[0] - p[0], on[1] - p[1], on[2] - p[2]) > 2.6;
      this.rawRoot = p;
      this.rootOff = [
        [0, 0, 0],
        [0, 0, 0],
      ];
      // a jump across the town is no movement
      this.seenRoot(far ? p : on);
      return far ? p : on;
    }
    if (this.second)
      this.rootOff = [
        [0, 1, 2].map(i => last[i]! - this.rawRoot[i]!) as P3,
        [0, 1, 2].map(i => clamp(v[i]! - (p[i]! - this.rawRoot[i]!) / dt, -3, 3)) as P3,
      ];
    const k = this.left(this.rootOff),
      o: P3 = [p[0] + k[0], p[1] + k[1], p[2] + k[2]];
    this.seenRoot(o);
    return o;
  }
  /** the last turn of a bone, for the ragdoll to begin with */
  forget(): void {
    this.fresh = true;
    this.was.clear();
    this.fast.clear();
    this.off.clear();
    this.raw.clear();
    this.fade = 1;
    for (const f of this.feet) f.how = 'other';
    this.rootFast = [0, 0, 0];
    this.rootOff = [
      [0, 0, 0],
      [0, 0, 0],
    ];
    this.drop = 0;
  }
  /** lets the difference from now on count from this bone */
  seen(bone: number, r: M3): void {
    const last = this.was.get(bone);
    if (last) {
      const v = between3(last, r);
      this.fast.set(bone, [v[0] / this.dt, v[1] / this.dt, v[2] / this.dt]);
    }
    this.was.set(bone, r);
  }
  seenRoot(p: P3): void {
    this.rootFast = this.fresh ? [0, 0, 0] : ([0, 1, 2].map(i => (p[i]! - this.lastRoot[i]!) / this.dt) as P3);
    this.lastRoot = p;
  }
  /** Foot locking: gives the place of a foot and hides the change between standing and swinging. */
  place(f: Foot, how: Foot['how'], p: P3, dt: number): P3 {
    if (f.how !== how) {
      const d: P3 = [f.last[0] - p[0], f.last[1] - p[1], f.last[2] - p[2]];
      f.off = this.fresh || Math.hypot(...d) > 1.4 ? [0, 0, 0] : d;
      f.how = how;
    } else {
      const k = Math.exp(-11 * dt);
      f.off = [f.off[0] * k, f.off[1] * k, f.off[2] * k];
    }
    f.last = [p[0] + f.off[0], p[1] + f.off[1], p[2] + f.off[2]];
    return f.last;
  }
}
