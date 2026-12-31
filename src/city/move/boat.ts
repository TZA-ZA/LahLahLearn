/* A boat that floats: five places of its hull feel how high the water is, and lift it where the wave is higher
   (buoyancy). The motor pushes at the stern, the water holds it sideways, and wind fills the sail. */
import { clamp, damp, turn as way } from '../engine/maths';
import type { BoatPlan } from './shapes';
import type { World } from './world';

export interface Helm {
  go: number;
  steer: number;
}
export class Boat {
  x = 0;
  y = 0;
  z = 0;
  turn = 0;
  v = 0;
  side = 0;
  spin = 0;
  pitch = 0;
  roll = 0;
  rise = 0;
  rudder = 0;
  /** how well the wind fills the sail: 0 to 1, and on which side the boom hangs */
  wind = 0;
  boom = 0;
  /** touched the ground or a wall */
  bump = 0;
  private pv = 0;
  private rv = 0;
  constructor(readonly plan: BoatPlan) {}
  get kmh(): number {
    return Math.abs(this.v) * 3.6;
  }
  place(x: number, z: number, turn: number): void {
    this.x = x;
    this.z = z;
    this.turn = turn;
    this.v = this.side = this.spin = this.y = this.rise = 0;
  }
  /** @param sea height of the water at a place
      @param air where the wind blows to (angle) and how strong it is (0 to 1) */
  update(dt: number, h: Helm, world: World, sea: (x: number, z: number) => number, air: { to: number; strong: number }): void {
    dt = Math.min(dt, 0.05);
    const c = this.plan,
      sn = Math.sin(this.turn),
      cs = Math.cos(this.turn),
      s = Math.abs(this.v),
      top = c.top / 3.6;
    this.rudder = damp(this.rudder, -h.steer, 5, dt);
    let push = (h.go > 0 ? h.go : h.go * 0.35) * (c.power * 1000) * 0.62;
    push /= Math.max(s, 3);
    if (c.sail) {
      // the wind comes from behind or from the side; straight against it no boat can sail
      const from = Math.abs(way(this.turn, air.to)),
        angle = Math.PI - from,
        good = clamp((angle - 0.65) / 0.7) * (0.72 + 0.28 * Math.sin(clamp((angle - 0.65) / 2.5) * Math.PI));
      this.wind = damp(this.wind, good * air.strong, 1.4, dt);
      const lee = Math.sign(way(this.turn, air.to)) || 1;
      this.boom = damp(this.boom, lee * clamp(angle * 0.48, 0.12, 1.35), 2.2, dt);
      push += this.wind * 2300 * clamp(h.go + 0.3, 0.12, 1);
    }
    const drag = (push > 0 ? (c.power * 1000 * 0.62) / top + (c.sail ? 1500 : 0) : 900) / (top * top);
    this.v += ((push - drag * s * this.v - 60 * this.v) / c.mass) * dt;
    this.side = damp(this.side, -this.v * this.spin * 0.28, 1.9, dt);
    const bite = clamp(s / 3) * (1 - 0.45 * clamp(s / 24));
    this.spin = damp(this.spin, this.rudder * bite * (c.sail ? 0.55 : 0.95) * Math.sign(this.v || 1), 1.8, dt);
    this.turn += this.spin * dt;
    const nx = this.x + (sn * this.v + cs * this.side) * dt,
      nz = this.z + (cs * this.v - sn * this.side) * dt,
      q = { x: nx, z: nz };
    this.bump = Math.max(0, this.bump - dt);
    // shallow water stops the boat softly
    const ahead = c.long * 0.42 * Math.sign(this.v || 1),
      deep = Math.min(world.land.at(nx + sn * ahead, nz + cs * ahead), 9),
      pier = world.floor(nx + sn * ahead, nz + cs * ahead, 3).what === 'wood' || world.floor(nx, nz, 3).what === 'wood';
    if (deep > -0.75 || pier) {
      if (s > 1.5) this.bump = 0.6;
      this.v *= Math.exp(-6 * dt);
      const back = deep > -0.35 || pier ? 1.4 : 0;
      q.x = this.x - sn * Math.sign(this.v || 1) * back * dt;
      q.z = this.z - cs * Math.sign(this.v || 1) * back * dt;
    }
    this.x = clamp(q.x, -3700, 3700);
    this.z = clamp(q.z, -900, 3700);
    // floating
    const L = c.long * 0.4,
      W = c.wide * 0.38,
      at = (f: number, r: number) => sea(this.x + sn * f + cs * r, this.z + cs * f - sn * r),
      bow = at(L, 0),
      stern = at(-L, 0),
      left = at(0, W),
      right = at(0, -W),
      mid = (at(0, 0) + bow + stern + left + right) / 5,
      k = 13 / Math.sqrt(c.mass / 700),
      plane = clamp(this.v / (top * 0.62)),
      under = mid + (c.sail ? 0 : plane * 0.16) - this.y;
    this.rise += (under * k * 2.6 - this.rise * 2.9) * dt;
    this.y += this.rise * dt;
    // at speed the bow comes up, then settles
    const lift = c.sail ? 0.012 : 0.085 * Math.sin(clamp(this.v / (top * 0.8)) * Math.PI) + 0.028 * plane,
      wantP = Math.atan2(bow - stern, 2 * L) + lift,
      wantR =
        Math.atan2(left - right, 2 * W) * 0.8 +
        this.spin * this.v * (c.sail ? 0.01 : -0.028) -
        (c.sail ? Math.sign(this.boom) * this.wind * 0.2 * Math.sin(Math.min(Math.abs(this.boom) + 0.5, 1.5)) : 0);
    this.pv += ((wantP - this.pitch) * k - this.pv * 3.2) * dt;
    this.rv += ((wantR - this.roll) * k * 1.3 - this.rv * 2.6) * dt;
    this.pitch += this.pv * dt;
    this.roll += this.rv * dt;
  }
}
