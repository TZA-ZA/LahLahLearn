/* The dog of the family and the pigeons in the park. Their legs are moved by the graphics chip; where they go is
   decided here. */
import { Matrix4, Vector3 } from 'three-now';
import type { Things } from '../home/things';
import type { Stage } from '../engine/stage';
import { clamp, damp, rng, turn as way } from '../engine/maths';
import { Many } from '../move/look';
import type { World } from '../move/world';

/** Is it drawn? Not when it is far away, and not when it stands right in front of the camera: there it would only be a
    large brown shape that hides the child. */
export const shown = (b: { x: number; y: number; z: number }, eye: { x: number; y: number; z: number }): boolean => {
  const d = Math.hypot(b.x - eye.x, b.z - eye.z);
  return d < 120 && Math.hypot(d, b.y + 0.4 - eye.y) > 1.6;
};
export interface Beast {
  x: number;
  y: number;
  z: number;
  turn: number;
  v: number;
  /** where in the step */
  step: number;
  /** head down to the ground */
  peck: number;
  goal: { x: number; z: number } | null;
  wait: number;
}
const beast = (x: number, z: number, turn: number): Beast => ({ x, y: 4, z, turn, v: 0, step: 0, peck: 0, goal: null, wait: 1 });
type At = { x: number; y: number; z: number };

export class Animals {
  readonly dog: Beast;
  readonly birds: Beast[];
  private readonly dogs: Many;
  private readonly flock: Many;
  private readonly m = new Matrix4();
  private readonly tip = new Matrix4();
  private readonly was = new Map<Beast, Matrix4>();
  private readonly r = rng(97);
  constructor(
    stage: Stage,
    things: Things,
    private readonly world: World,
    /** garden of the dog, and the square of the pigeons: middle and how far they go */
    private readonly garden: { x: number; z: number; r: number },
    private readonly square: { x: number; z: number; r: number },
    count: number,
  ) {
    const look = things.looks.loose,
      mk = (t: 'dog' | 'pigeon', n: number, r: number) =>
        new Many(
          stage,
          [things.geometry([{ t, x: 0, y: 0, z: 0 }]), things.geometry([{ t, x: 0, y: 0, z: 0 }], true)],
          look.main,
          look.shade,
          n,
          r,
        );
    this.dogs = mk('dog', 1, 0.8);
    this.flock = mk('pigeon', count, 0.3);
    this.dog = beast(garden.x + 1.5, garden.z, 0.4);
    this.birds = Array.from({ length: count }, () => {
      const a = this.r() * 6.28,
        d = 1.8 + this.r() * (square.r - 1.8);
      return beast(square.x + Math.sin(a) * d, square.z + Math.cos(a) * d, this.r() * 6.28);
    });
  }
  private go(b: Beast, dt: number, speed: number, size: number): void {
    const g = b.goal;
    let want = 0;
    if (g) {
      const d = Math.hypot(g.x - b.x, g.z - b.z);
      if (d < 0.25) b.goal = null;
      else {
        const a = way(b.turn, Math.atan2(g.x - b.x, g.z - b.z));
        b.turn += clamp(a, -1, 1) * (1 - Math.exp(-dt * 7));
        want = speed * clamp(1.2 - Math.abs(a) * 0.8) * clamp(d / 0.6);
      }
    }
    b.v = damp(b.v, want, 7, dt);
    const p = { x: b.x + Math.sin(b.turn) * b.v * dt, z: b.z + Math.cos(b.turn) * b.v * dt },
      f = this.world.floor(p.x, p.z, b.y + 0.5);
    if (this.world.push(p, size, f.y, f.y + size * 2)) b.wait = Math.min(b.wait, 0.4);
    b.x = p.x;
    b.z = p.z;
    b.y = damp(b.y, this.world.floor(b.x, b.z, b.y + 0.5).y, 14, dt);
  }
  /** @param me the child; `free` = it is outside and on its feet */
  update(dt: number, me: At, free: boolean): void {
    const { dog: d, garden, square, r } = this;
    if (Math.hypot(me.x - garden.x, me.z - garden.z) < 130) {
      const far = Math.hypot(me.x - d.x, me.z - d.z),
        home = Math.hypot(me.x - garden.x, me.z - garden.z);
      if (free && far < 11 && home < garden.r + 9) {
        // comes along, and stays a step away
        if (far > 1.7) d.goal = { x: me.x + ((d.x - me.x) / far) * 1.3, z: me.z + ((d.z - me.z) / far) * 1.3 };
        else {
          d.goal = null;
          d.turn += way(d.turn, Math.atan2(me.x - d.x, me.z - d.z)) * (1 - Math.exp(-dt * 4));
        }
        this.go(d, dt, far > 4 ? 4.2 : 2, 0.3);
      } else {
        if (!d.goal && (d.wait -= dt) < 0) {
          d.wait = 1.5 + r() * 5;
          const a = r() * 6.28,
            q = r() * garden.r;
          d.goal = { x: garden.x + Math.sin(a) * q, z: garden.z + Math.cos(a) * q * 0.45 };
        }
        this.go(d, dt, 1.2, 0.3);
      }
      d.step += d.v * dt * 6.5;
    }
    if (Math.hypot(me.x - square.x, me.z - square.z) < 110)
      for (const b of this.birds) {
        const dx = b.x - me.x,
          dz = b.z - me.z,
          far = Math.hypot(dx, dz) || 1,
          shy = free && far < 2.3;
        if (shy) {
          b.goal = { x: b.x + (dx / far) * 3 + (r() - 0.5), z: b.z + (dz / far) * 3 + (r() - 0.5) };
          b.peck = damp(b.peck, 0, 12, dt);
        } else if (!b.goal) {
          b.wait -= dt;
          // picks up crumbs while it stands
          b.peck = Math.max(0, Math.sin(b.wait * 7)) * (Math.sin(b.wait * 1.3 + b.x) > -0.2 ? 1 : 0);
          if (b.wait < 0) {
            b.wait = 1 + r() * 4;
            b.peck = 0;
            const a = r() * 6.28,
              q = 1.7 + r() * (square.r - 1.7);
            b.goal = { x: square.x + Math.sin(a) * q, z: square.z + Math.cos(a) * q };
          }
        }
        this.go(b, dt, shy ? 2.6 : 0.45, 0.12);
        b.step += b.v * dt * 26;
      }
  }
  draw(eye: Vector3): void {
    this.dogs.begin();
    this.flock.begin();
    const put = (many: Many, b: Beast, legs: number, swing: number, nod: number): void => {
      if (!shown(b, eye)) return;
      this.m.makeRotationY(b.turn);
      if (nod) this.m.multiply(this.tip.makeRotationX(nod));
      this.m.setPosition(b.x, b.y, b.z);
      const was = this.was.get(b) ?? this.m.clone();
      many.put(this.m, was, [1, 1, 1], [b.step, swing, legs, 0]);
      this.was.set(b, was.copy(this.m));
    };
    put(this.dogs, this.dog, 0.36, Math.min(0.13, this.dog.v * 0.06), 0);
    for (const b of this.birds) put(this.flock, b, 0.09, Math.min(0.03, b.v * 0.05), b.peck * 0.85);
  }
}
