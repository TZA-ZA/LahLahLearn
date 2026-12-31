/* A car that behaves like one: the engine pushes as hard as its power allows, tyres hold only so much, weight moves
   forward when it brakes and outward in a bend. */
import { clamp, damp, lerp } from '../engine/maths';
import type { CarPlan } from './shapes';
import type { World } from './world';

const G = 9.81;
export interface Pedals {
  /** -1 (back) to 1 */
  go: number;
  /** 0 to 1 */
  brake: number;
  /** -1 (left) to 1 */
  steer: number;
  hand: boolean;
}
export class Car {
  x = 0;
  y = 4;
  z = 0;
  /** 0 looks to the south (+z), turns to the left when it grows */
  turn = 0;
  /** forwards and sideways, metres a second */
  v = 0;
  side = 0;
  spin = 0;
  steer = 0;
  gear = 1;
  /** turns of the engine, 0 to 1 */
  rev = 0.12;
  roll = 0;
  pitch = 0;
  heave = 0;
  wheel = 0;
  braking = false;
  slip = 0;
  /** true for a moment after touching a wall */
  bump = 0;
  private slope = 0;
  private lean = 0;
  private rollV = 0;
  private pitchV = 0;
  private bodyRoll = 0;
  private bodyPitch = 0;
  private left = 0;
  constructor(readonly plan: CarPlan) {}
  get kmh(): number {
    return Math.abs(this.v) * 3.6;
  }
  place(x: number, z: number, turn: number, world: World): void {
    this.x = x;
    this.z = z;
    this.turn = turn;
    this.v = this.side = this.spin = 0;
    this.y = world.floor(x, z).y;
  }

  update(dt: number, p: Pedals, world: World, wet = 0): void {
    this.left += Math.min(dt, 0.1);
    const H = 1 / 120;
    let n = 0;
    while (this.left >= H && n++ < 14) {
      this.left -= H;
      this.step(H, p, world, wet);
    }
    this.bump = Math.max(0, this.bump - dt);
  }
  private step(h: number, p: Pedals, world: World, wet: number): void {
    const c = this.plan,
      L = c.front - c.rear,
      a = c.front,
      b = -c.rear,
      s = Math.abs(this.v),
      ground = world.floor(this.x, this.z, this.y),
      soft = ground.what === 'grass' ? 0.62 : ground.what === 'sand' ? 0.5 : 1,
      grip = (c.box ? 0.75 : c.name === 'Sports car' ? 1.08 : 0.92) * soft * (1 - 0.28 * wet);
    // the wheels turn less when it goes fast
    const most = lerp(0.62, 0.075, clamp(s / 38) ** 0.55),
      goal = -p.steer * most;
    this.steer += clamp(goal - this.steer, -2.4 * h, 2.4 * h);
    // engine and brakes
    const forward = p.go > 0 ? p.go : 0,
      back = p.go < 0 ? -p.go : 0,
      top = c.top / 3.6;
    let F = 0,
      brake = p.brake * grip * G * c.mass * 0.95;
    this.braking = p.brake > 0.05;
    if (forward && this.v > -0.4)
      F = Math.min((c.power * 1000 * forward) / Math.max(s, 4.5), c.mass * G * 0.52 * grip) * clamp((top - s) / 3);
    if (back) {
      if (this.v > 0.6) {
        brake = Math.max(brake, back * grip * G * c.mass * 0.9);
        this.braking = true;
      } else F = -Math.min((c.power * 500 * back) / Math.max(s, 3), c.mass * 2.6) * clamp((6.5 - s) / 2);
    }
    if (forward && this.v < -0.4) {
      brake = Math.max(brake, forward * grip * G * c.mass * 0.9);
      this.braking = true;
    }
    // nobody presses anything: the engine slows the car down, and at the end it stands still
    if (!p.go && !p.brake) brake = Math.max(brake, c.mass * (s < 3 ? 2 : 0.7));
    if (p.hand) brake = Math.max(brake, grip * G * c.mass * 0.42);
    const drag =
        0.42 * c.wide * c.high * 0.8 * s * s * Math.sign(this.v) +
        c.mass * G * (0.014 + (1 - soft) * 0.13) * Math.sign(this.v) * clamp(s * 4),
      hill = -Math.sin(this.slope) * G * c.mass,
      ax = (F - drag + hill) / c.mass;
    let v = this.v + ax * h;
    const stop = (brake / c.mass) * h;
    v = Math.abs(v) <= stop ? 0 : v - Math.sign(v) * stop;
    if (!p.go && !p.brake && Math.abs(v) < 0.12 && Math.abs(this.slope) < 0.12) v = 0;
    const acc = (v - this.v) / h;
    this.v = v;
    // sideways: each axle holds the road until it slides
    if (s > 2.2) {
      const N = c.mass * G,
        Nf = (N * b) / L - (c.mass * acc * 0.5) / L,
        Nr = (N * a) / L + (c.mass * acc * 0.5) / L,
        vf = Math.max(s, 2.5),
        dir = Math.sign(this.v) || 1,
        sf = Math.atan2(this.side + this.spin * a, vf) - this.steer * dir,
        sr = Math.atan2(this.side - this.spin * b, vf),
        tyre = (al: number, load: number, mu: number) => -mu * load * Math.sin(1.45 * Math.atan(8.5 * al)),
        Ff = tyre(sf, Nf, grip),
        Fr = tyre(sr, Nr, grip * (p.hand ? 0.45 : 1.04)),
        I = c.mass * (c.long * c.long + c.wide * c.wide) * 0.085;
      this.side += ((Ff + Fr) / c.mass - this.v * this.spin) * h;
      this.spin += ((Ff * a - Fr * b) / I) * h * (dir > 0 ? 1 : 1);
      this.spin *= 1 - 0.5 * h;
      this.slip = Math.max(Math.abs(sr) - 0.12, 0) * 3 + (this.braking && s > 6 && p.brake > 0.8 ? 0.4 : 0);
    }
    const k = clamp((s - 2.2) / 2.5),
      easy = (this.v * Math.tan(this.steer)) / L;
    this.spin = lerp(easy, this.spin, k);
    this.side = lerp(easy * b, this.side, k);
    if (k < 1) this.slip *= k;
    this.turn += this.spin * h;
    const sn = Math.sin(this.turn),
      cs = Math.cos(this.turn);
    // left of the car is +x when it looks to +z
    this.x += (sn * this.v + cs * this.side) * h;
    this.z += (cs * this.v - sn * this.side) * h;
    // walls: two round ends
    for (const e of [0.32, -0.32]) {
      const q = { x: this.x + sn * c.long * e, z: this.z + cs * c.long * e },
        x0 = q.x,
        z0 = q.z;
      if (world.push(q, c.wide * 0.56, this.y, this.y + 1.2)) {
        const dx = q.x - x0,
          dz = q.z - z0,
          l = Math.hypot(dx, dz) || 1,
          into = (sn * dx + cs * dz) / l;
        this.x += dx;
        this.z += dz;
        if (this.v * into < 0) {
          if (Math.abs(this.v) > 3) this.bump = 0.4;
          this.v *= 1 - Math.abs(into) * 0.75;
          this.side *= 0.5;
        }
        this.spin += (e > 0 ? 1 : -1) * ((cs * dx - sn * dz) / l) * 0.6 * clamp(s / 6);
      }
    }
    // the four wheels stand on the ground
    const f = (along: number, across: number) =>
        world.floor(this.x + sn * along + cs * across, this.z + cs * along - sn * across, this.y).y,
      w = c.wide * 0.42,
      h1 = f(a, w),
      h2 = f(a, -w),
      h3 = f(-b, w),
      h4 = f(-b, -w),
      mid = (h1 + h2 + h3 + h4) / 4;
    this.y = damp(this.y, mid, 16, h);
    this.slope = damp(this.slope, Math.atan2((h1 + h2 - h3 - h4) / 2, L), 12, h);
    this.lean = damp(this.lean, Math.atan2((h1 + h3 - h2 - h4) / 2, w * 2), 12, h);
    // the body leans on its springs
    const lat = this.v * this.spin,
      stiff = c.box ? 60 : 90;
    this.rollV += ((lat * 0.011 * (c.high / 1.4) - this.bodyRoll) * stiff - this.rollV * 9) * h;
    this.bodyRoll += this.rollV * h;
    this.pitchV += ((acc * 0.006 - this.bodyPitch) * stiff - this.pitchV * 9) * h;
    this.bodyPitch += this.pitchV * h;
    this.roll = this.lean + clamp(this.bodyRoll, -0.12, 0.12);
    this.pitch = this.slope + clamp(this.bodyPitch, -0.07, 0.07);
    this.wheel += (this.v / c.wheel) * h;
    // gears, for the sound
    const G5 = [0, 0.16, 0.3, 0.47, 0.68, 1.02],
      at = s / top,
      g = this.gear;
    if (g < 5 && at > G5[g]! * 0.97) this.gear++;
    else if (g > 1 && at < G5[g - 1]! * 0.72) this.gear--;
    const lo = G5[this.gear - 1]! * 0.55,
      want = clamp(0.13 + 0.8 * ((at - lo) / (G5[this.gear]! - lo)) + forward * 0.07 * (1 - k), 0.12, 1);
    this.rev = damp(this.rev, want, 9, h);
  }
}
