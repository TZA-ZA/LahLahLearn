/* The child on foot: walks where the stick points, runs, jumps, climbs kerbs, swims, and never goes through a wall or
   under a car. Small scenes (picking something up, opening a door) move the child exactly to the right place first. */
import { clamp, damp, lerp, smooth, turn as way } from '../engine/maths';
import { CARS } from '../move/shapes';
import type { Traffic } from '../move/traffic';
import type { Ground, World } from '../move/world';
import type { Body } from '../people/body';
import { type Move, type P3, type Rig, still, walkOn } from '../people/pose';
import { Ragdoll } from '../people/ragdoll';
import type { Wish } from './input';
import { Rides } from './rides';

/** weight that pulls down, and how much less of it there is at the top of a jump */
const G = 13.5,
  HANG = 0.52,
  JUMP = 4.35;
interface Scene {
  x: number;
  z: number;
  turn: number;
  /** what the right hand reaches for, and whether it lies on the ground */
  reach: P3 | null;
  low: boolean;
  touch: () => void;
  end: () => void;
  /** the hands go on working for so many seconds, in small circles */
  hold?: number;
  rub?: number;
  /** the left hand helps */
  both?: boolean;
  /** the hand goes to the own mouth or ear */
  face?: boolean;
  /** called again and again while the hands work */
  busy?: (dt: number) => void;
}
export class Me {
  readonly m: Move = still(0.3);
  what: Ground = 'walk';
  /** steps since the last picture, for the sound */
  stepped = false;
  landed = 0;
  splash = 0;
  body: Body | null = null;
  private up = 0;
  private flying = false;
  private ready = 0;
  private half = 0;
  private dip = 0;
  private dipV = 0;
  private straight = 0;
  private scene: (Scene & { t: number; walk: number; x0: number; z0: number; turn0: number; done: boolean }) | null = null;
  get busy(): boolean {
    return !!this.scene || !!this.body?.rag;
  }
  place(x: number, y: number, z: number, turn: number, keep = false): void {
    Object.assign(this.m, {
      x,
      y,
      z,
      turn,
      speed: 0,
      sit: 0,
      jump: 0,
      vy: 0,
      crouch: 0,
      arms: 0,
      swim: 0,
      tilt: null,
      left: null,
      right: null,
      barL: null,
      barR: null,
    });
    this.up = this.ready = this.dip = this.dipV = 0;
    this.flying = false;
    this.scene = null;
    if (!keep) this.body?.forget();
  }
  /** Motion warping: walks to the exact spot in just the right number of steps, then the hand does its work. */
  play(s: Scene): void {
    const m = this.m,
      d = Math.hypot(s.x - m.x, s.z - m.z);
    this.scene = { ...s, t: 0, walk: clamp(d / 1.7, 0.18, 1.3), x0: m.x, z0: m.z, turn0: m.turn, done: false };
  }
  /** a soft tumble, then up again */
  tumble(rig: Rig, joints: readonly P3[], vx: number, vy: number, vz: number, lie = 0.7): void {
    if (this.body && !this.body.rag) this.body.rag = new Ragdoll(rig.joints, rig.high, joints, [vx, vy, vz], lie);
  }

  private act(dt: number, floor: (x: number, z: number) => number, high: number): void {
    const s = this.scene!,
      m = this.m,
      hand = s.low ? 0.42 : 0.3,
      rest = s.low ? 0.5 : 0.28,
      long = s.hold ?? 0;
    s.t += dt;
    const a = clamp(s.t / s.walk),
      e = smooth(0, 1, a),
      x = lerp(s.x0, s.x, e),
      z = lerp(s.z0, s.z, e),
      far = Math.hypot(s.x - s.x0, s.z - s.z0),
      dir = far > 0.25 ? Math.atan2(s.x - s.x0, s.z - s.z0) : s.turn;
    m.speed = dt > 0 ? Math.hypot(x - m.x, z - m.z) / dt : 0;
    m.x = x;
    m.z = z;
    m.y = damp(m.y, floor(x, z), 18, dt);
    // looks where it walks, then turns to the thing
    const goal = far > 0.25 ? dir + way(dir, s.turn) * smooth(0.55, 1, a) : s.turn;
    m.turn += way(m.turn, goal) * (1 - Math.exp(-dt * 13));
    const t = s.t - s.walk;
    if (t < 0) return;
    m.speed = 0;
    const k = t < hand ? smooth(0, hand, t) : 1 - smooth(hand + long + 0.08, hand + long + 0.08 + rest, t);
    m.crouch = s.low ? k : 0;
    m.nod = s.low ? 0.5 * k : 0;
    const goal2: P3 | null = s.face
      ? [
          m.x + Math.sin(m.turn) * 0.15 * high - Math.cos(m.turn) * 0.03,
          m.y + high * 0.845,
          m.z + Math.cos(m.turn) * 0.15 * high + Math.sin(m.turn) * 0.03,
        ]
      : s.reach;
    if (goal2 && k > 0.02) {
      const sn = Math.sin(m.turn),
        cs = Math.cos(m.turn),
        // hands that rub or wipe go round and round
        w = t > hand && t < hand + long ? (s.rub ?? 0) * smooth(0, 0.25, t - hand) : 0,
        cx = Math.cos(s.t * 9) * w,
        cy = Math.sin(s.t * 9) * w,
        // from beside the hip to the thing and back
        h: P3 = [m.x - cs * 0.2 * high + sn * 0.1 * high, m.y + high * (0.52 - 0.2 * m.crouch), m.z + sn * 0.2 * high + cs * 0.1 * high];
      m.right = [
        lerp(h[0], goal2[0] + cs * (cx - (s.both ? 0.035 : 0)), k),
        lerp(h[1], goal2[1] + cy * 0.7, k) + Math.sin(k * Math.PI) * 0.04,
        lerp(h[2], goal2[2] - sn * (cx - (s.both ? 0.035 : 0)), k),
      ];
      if (s.both) {
        const l: P3 = [m.x + cs * 0.2 * high + sn * 0.1 * high, h[1], m.z - sn * 0.2 * high + cs * 0.1 * high];
        m.left = [
          lerp(l[0], goal2[0] + cs * (0.035 - cx), k),
          lerp(l[1], goal2[1] - cy * 0.7, k) + Math.sin(k * Math.PI) * 0.04,
          lerp(l[2], goal2[2] - sn * (0.035 - cx), k),
        ];
        m.grip = 0.25;
      }
    }
    if (t >= hand && !s.done) {
      s.done = true;
      s.touch();
    }
    if (t >= hand && t < hand + long) s.busy?.(dt);
    if (t > hand + long + 0.08 + rest) {
      this.scene = null;
      m.crouch = m.nod = 0;
      m.right = m.left = null;
      s.end();
    }
  }

  update(
    dt: number,
    w: Wish,
    yaw: number,
    world: World,
    traffic: Traffic,
    rides: Rides,
    sea: (x: number, z: number) => number,
    high: number,
    hold: boolean,
  ): void {
    const m = this.m;
    this.stepped = false;
    this.landed = 0;
    m.sit = 0;
    m.tilt = m.left = m.right = m.barL = m.barR = null;
    m.grip = 0.7;
    if (this.scene) {
      this.act(dt, (x, z) => world.floor(x, z, m.y + 0.4).y, high);
      walkOn(m, dt, high);
      this.foot();
      return;
    }
    const rag = this.body?.rag;
    if (rag) hold = true;
    const big = hold ? 0 : Math.min(1, Math.hypot(w.x, w.y)),
      deep = world.floor(m.x, m.z, m.y + 0.4),
      water = sea(m.x, m.z),
      swims = deep.y < water - high * 0.62 && m.y < water + 0.4 && deep.what !== 'wood',
      soft = deep.what === 'sand' ? 0.8 : 1;
    // whoever walks on for a while gets a little faster by itself
    this.straight = big > 0.8 ? this.straight + dt : 0;
    const want = big * (swims ? 1.7 : w.run ? 5.6 : lerp(1.9, 3.1, smooth(1.6, 3.4, this.straight))) * soft;
    if (big > 0.08) {
      // the stick points as the child sees it: up is away from the camera
      const goal = yaw + Math.atan2(-w.x, w.y),
        d = way(m.turn, goal);
      m.turn += clamp(d, -1, 1) * (1 - Math.exp(-dt * (swims ? 4 : this.flying ? 2.5 : 10)));
      m.speed = damp(m.speed, want * clamp(1.25 - Math.abs(d) * 0.5), swims ? 3 : this.flying ? 1 : 6, dt);
      if (Math.abs(d) > 0.9) this.straight = 0;
    } else m.speed = damp(m.speed, 0, swims ? 2 : this.flying ? 0.6 : 9, dt);
    if (Math.abs(m.speed) < 0.03) m.speed = 0;
    if (rag) {
      // the place of the child goes with the body that rolls
      m.speed = 0;
      m.x = damp(m.x, rag.p[0]![0], 6 * (1 - rag.muscle), dt);
      m.z = damp(m.z, rag.p[0]![2], 6 * (1 - rag.muscle), dt);
      m.crouch = 1 - smooth(0.35, 0.95, rag.muscle);
      m.arms = -m.crouch;
      if (rag.done) m.crouch = m.arms = 0;
    }
    const p = { x: m.x + Math.sin(m.turn) * m.speed * dt, z: m.z + Math.cos(m.turn) * m.speed * dt };
    world.push(p, 0.34, m.y, m.y + high * 0.95);
    for (const c of [...rides.cars, ...traffic.cars]) {
      if (Math.abs(c.x - p.x) > 8 || Math.abs(c.z - p.z) > 8) continue;
      const q = CARS[c.kind]!;
      Rides.out(p, 0.3, c, q.long, q.wide);
    }
    for (const r of rides.all)
      if (r.what !== 'boat' && Math.abs(r.body.y - m.y) < 3)
        Rides.out(p, 0.3, r.body, rides.size(r)[0], r.what === 'car' ? rides.size(r)[1] : 1.1);
    let f = world.floor(p.x, p.z, m.y + 0.4);
    // a step that is too high
    if (f.y > m.y + 0.62 && f.what !== 'wood' && !swims) {
      p.x = m.x;
      p.z = m.z;
      m.speed *= 0.5;
      f = world.floor(p.x, p.z, m.y + 0.4);
    }
    m.x = clamp(p.x, -3600, 3600);
    m.z = clamp(p.z, -3600, 3600);
    this.what = f.what;
    if (swims) {
      m.swim = damp(m.swim, m.speed > 0.4 ? 1 : 0, 4, dt);
      m.y = damp(m.y, water - high * (0.78 - 0.62 * m.swim), 5, dt);
      m.jump = m.vy = m.crouch = m.arms = this.up = this.ready = 0;
      this.flying = false;
      this.what = 'water';
      this.splash = 0.4 + m.speed * 0.3;
    } else {
      m.swim = damp(m.swim, 0, 8, dt);
      if (m.swim < 0.02) m.swim = 0;
      this.splash = f.y < water ? 0.3 + m.speed * 0.25 : 0;
      this.air(dt, w.jump && !hold, f.y, world, rag !== null && rag !== undefined);
    }
    walkOn(m, dt, high);
    this.foot();
  }
  private air(dt: number, jump: boolean, floor: number, world: World, rag: boolean): void {
    const m = this.m;
    if (this.flying) {
      // Hang time: near the top the child floats a little
      const g = G * lerp(HANG, 1, smooth(0.5, 2.2, Math.abs(this.up)));
      this.up -= g * dt;
      m.y += this.up * dt;
      m.vy = this.up;
      m.jump = damp(m.jump, 1, 26, dt);
      m.crouch = damp(m.crouch, 0, 16, dt);
      m.arms = damp(m.arms, -0.2, 10, dt);
      if (m.y <= floor && this.up <= 0) {
        m.y = floor;
        this.flying = false;
        this.landed = -this.up;
        // Landing recovery: knees give way and push up again
        this.dipV = clamp(-this.up * 1.9, 3, 14);
        m.jump = 0;
        m.vy = this.up = 0;
        m.speed *= this.landed > 5 ? 0.45 : 0.8;
      }
      return;
    }
    m.jump = m.vy = 0;
    if (!rag) {
      if (jump && !this.ready) this.ready = 1e-3;
      if (this.ready) {
        // Anticipation: down first, arms back, then up
        this.ready += dt;
        const k = smooth(0, 0.12, this.ready);
        m.crouch = Math.max(this.dip, 0.62 * k);
        m.arms = k;
        if (this.ready > 0.15) {
          this.ready = 0;
          this.up = JUMP;
          this.flying = true;
          this.dip = this.dipV = 0;
          return;
        }
      } else {
        this.dipV += (-this.dip * 95 - this.dipV * 15) * dt;
        this.dip += this.dipV * dt;
        m.crouch = clamp(this.dip);
        m.arms = -clamp(this.dip * 1.5);
      }
    }
    if (m.y > floor + 0.4) {
      this.flying = true;
      this.up = 0;
    } else m.y = damp(m.y, floor, 18, dt);
    void world;
  }
  private foot(): void {
    const h = Math.floor(this.m.step * 2);
    if (h !== this.half && this.m.speed > 0.6 && !this.flying && this.what !== 'water') this.stepped = true;
    this.half = h;
  }
}
