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
  /** hair, a scarf and a school bag */
  readonly hairX = new Spring(10, 0.22);
  readonly hairZ = new Spring(10, 0.22);
  drop = 0;
  rag: Ragdoll | null = null;
  /** true until the first picture */
  fresh = true;
  private turn = 0;
  private spin = 0;
  private speed = 0;
  private key = '';
  private readonly was = new Map<number, M3>();
  private readonly off = new Map<number, P3>();
  private lastRoot: P3 = [0, 0, 0];
  private rootOff: P3 = [0, 0, 0];
  private changed = false;
  private fade = 0;

  /** speed of turning and of getting faster, both smooth */
  motion(turn: number, speed: number, dt: number): { spin: number; push: number } {
    if (this.fresh) {
      this.turn = turn;
      this.speed = speed;
    }
    const s = clamp(way(this.turn, turn) / Math.max(dt, 1e-3), -8, 8),
      push = clamp((speed - this.speed) / Math.max(dt, 1e-3), -14, 14);
    this.turn = turn;
    this.speed = speed;
    this.spin = damp(this.spin, s, 14, dt);
    return { spin: this.spin, push };
  }
  /** Inertialization: when a new movement begins, the difference to the last picture is kept and fades away, so nothing
      jumps and nothing has to be mixed. `key` names the movement. */
  begin(key: string, dt: number): void {
    this.changed = !this.fresh && key !== this.key;
    this.key = key;
    if (this.changed) this.fade = 0;
    this.fade += dt;
  }
  private left(): number {
    // fast in the beginning, soft at the end, over after a third of a second
    const t = clamp(this.fade / 0.36);
    return (1 - t) ** 3 * (1 + 3 * t);
  }
  soft(bone: number, r: M3): M3 {
    const last = this.was.get(bone);
    let out = r;
    if (this.changed && last) this.off.set(bone, between3(r, last));
    const o = this.off.get(bone);
    if (o) {
      const k = this.changed ? 1 : this.left();
      if (k < 1e-3) this.off.delete(bone);
      else out = mul(byAxis([o[0] * k, o[1] * k, o[2] * k]), r);
    }
    this.was.set(bone, out);
    return out;
  }
  softRoot(p: P3): P3 {
    if (this.changed) {
      const d: P3 = [this.lastRoot[0] - p[0], this.lastRoot[1] - p[1], this.lastRoot[2] - p[2]];
      // a jump across the town is no movement
      this.rootOff = Math.hypot(...d) < 2.6 ? d : [0, 0, 0];
    }
    const k = this.changed ? 1 : this.left(),
      o: P3 = [p[0] + this.rootOff[0] * k, p[1] + this.rootOff[1] * k, p[2] + this.rootOff[2] * k];
    this.lastRoot = o;
    return o;
  }
  /** the last turn of a bone, for the ragdoll to begin with */
  forget(): void {
    this.fresh = true;
    this.was.clear();
    this.off.clear();
    for (const f of this.feet) f.how = 'other';
    this.rootOff = [0, 0, 0];
    this.drop = 0;
  }
  /** lets the difference from now on count from this bone */
  seen(bone: number, r: M3): void {
    this.was.set(bone, r);
  }
  seenRoot(p: P3): void {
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
