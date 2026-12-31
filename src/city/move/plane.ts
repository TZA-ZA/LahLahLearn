/* An aeroplane that flies because of air over its wings: too slow and it sinks, faster and it lifts. It helps a child
   along: it levels itself when nobody steers, stays away from houses and hills, and never crashes. */
import { clamp, damp, lerp } from '../engine/maths';
import type { World } from './world';

const G = 9.81,
  MASS = 1050,
  WING = 15.2,
  AIR = 1.2;
export interface Yoke {
  /** -1 nose down to 1 nose up */
  pull: number;
  /** -1 left to 1 right */
  bank: number;
  /** engine, 0 to 1 */
  power: number;
  brake: boolean;
}
export class Plane {
  x = 0;
  y = 4;
  z = 0;
  turn = 0;
  pitch = 0;
  roll = 0;
  /** speed through the air, and up */
  v = 0;
  climb = 0;
  power = 0;
  prop = 0;
  onGround = true;
  /** the wings lose the air */
  stall = 0;
  /** the helper is flying: near a hill, a house or the edge of the map */
  helped = 0;
  touch = 0;
  private path = 0;
  get kmh(): number {
    return this.v * 3.6;
  }
  place(x: number, z: number, turn: number, world: World): void {
    Object.assign(this, { x, z, turn, v: 0, climb: 0, pitch: 0.0, roll: 0, power: 0, path: 0, onGround: true, helped: 0 });
    this.y = world.floor(x, z).y;
  }
  update(dt: number, i: Yoke, world: World): void {
    dt = Math.min(dt, 0.05);
    this.power = damp(this.power, i.power, 2.5, dt);
    this.prop += (6 + this.power * 60) * dt;
    this.touch = Math.max(0, this.touch - dt);
    const q = 0.5 * AIR * this.v * this.v * WING,
      hold = clamp(this.v / 26);
    let pull = i.pull,
      bank = i.bank;
    const floor = Math.max(world.floor(this.x, this.z, this.y).y, 0),
      high = this.y - floor;
    if (!this.onGround) {
      // looks ahead for hills and houses
      const sn = Math.sin(this.turn),
        cs = Math.cos(this.turn);
      let need = 0;
      for (const t of [1.5, 3, 5, 7.5, 10]) {
        const ax = this.x + sn * this.v * t,
          az = this.z + cs * this.v * t,
          top = Math.max(
            world.land.at(ax, az),
            ...world
              .near(ax, az)
              .filter(s => ax > s.x0 - 14 && ax < s.x1 + 14 && az > s.z0 - 14 && az < s.z1 + 14)
              .map(s => s.y1),
            0,
          );
        if (top > 9) need = Math.max(need, (top + 22 - (this.y + this.climb * t * 0.6)) / 26);
      }
      if (need > 0) {
        this.helped = 1.2;
        pull = Math.max(pull, clamp(need));
        this.power = Math.max(this.power, 0.9);
        // a mountain is too high to climb over: turn to the lower side
        if (need > 1.5) {
          const l = world.land.at(this.x + Math.sin(this.turn + 0.7) * this.v * 6, this.z + Math.cos(this.turn + 0.7) * this.v * 6),
            r = world.land.at(this.x + Math.sin(this.turn - 0.7) * this.v * 6, this.z + Math.cos(this.turn - 0.7) * this.v * 6);
          bank = l < r ? -1 : 1;
        }
      }
      const edge = Math.max(Math.abs(this.x), Math.abs(this.z)) - 3300;
      if (edge > 0) {
        const home = Math.atan2(-this.x, -this.z),
          d = Math.atan2(Math.sin(home - this.turn), Math.cos(home - this.turn));
        if (Math.abs(d) > 0.6) {
          bank = -Math.sign(d) * 0.8;
          this.helped = 1.2;
        }
      }
      if (this.y > 880) pull = Math.min(pull, -0.25);
    }
    this.helped = Math.max(0, this.helped - dt);
    // turning around the long axis; without steering the wings come level again
    const wantR = this.onGround ? 0 : bank * 0.95;
    this.roll = damp(this.roll, wantR, bank ? 1.9 : 1.3, dt * (0.3 + 0.7 * hold));
    const trim = this.onGround ? 0 : 0.045,
      wantP = trim + pull * (pull > 0 ? 0.34 : 0.3) - this.stall * 0.3;
    this.pitch = damp(this.pitch, this.onGround ? clamp(wantP, 0, 0.2) * clamp((this.v - 17) / 8) : wantP, 1.7, dt * (0.25 + 0.75 * hold));
    // angle between wing and air
    const alpha = this.pitch - this.path + 0.05,
      cl = clamp(0.32 + 4.9 * alpha, -0.7, 1.55) * (this.onGround ? clamp((this.v - 12) / 14) : 1);
    this.stall = damp(this.stall, !this.onGround && this.v < 21 ? clamp((21 - this.v) / 5) : 0, 3, dt);
    const lift = (q * cl) / MASS,
      drag = (q * (0.032 + 0.055 * cl * cl) + (this.onGround ? MASS * G * (i.brake ? 0.42 : 0.025) : 0)) / MASS,
      thrust = (this.power * Math.min(4300, 126000 / Math.max(this.v, 12))) / MASS;
    this.v = Math.max(0, this.v + (thrust - drag - G * Math.sin(this.path)) * dt);
    if (this.onGround) {
      this.path = 0;
      this.climb = 0;
      this.turn -= bank * clamp(this.v / 3) * lerp(0.75, 0.12, clamp(this.v / 30)) * dt;
      this.y = damp(this.y, world.floor(this.x, this.z, this.y).y, 12, dt);
      if (lift * Math.cos(this.roll) > G * 1.02 && this.v > 23) this.onGround = false;
      const p = { x: this.x, z: this.z };
      if (world.push(p, 3.2, this.y, this.y + 2)) {
        this.x = p.x;
        this.z = p.z;
        this.v *= Math.exp(-5 * dt);
      }
    } else {
      this.path += ((lift * Math.cos(this.roll) - G * Math.cos(this.path)) / Math.max(this.v, 12)) * dt;
      this.path = clamp(this.path, -0.42, 0.42);
      this.turn -= ((lift * Math.sin(this.roll)) / Math.max(this.v, 14)) * dt;
      this.climb = this.v * Math.sin(this.path);
      this.y += this.climb * dt;
      if (high < 0.05 && this.climb <= 0.2) {
        const g = world.floor(this.x, this.z, this.y);
        if (g.what === 'water' || world.land.steep(this.x, this.z, 12) > 0.02) {
          // the sea and a slope are no place to land: it stays just above them
          this.y = g.y + 1.2;
          this.path = Math.max(this.path, g.what === 'water' ? 0.05 : 0.22);
          this.v = Math.max(this.v, 27);
          this.power = 1;
          this.helped = 1.2;
        } else {
          this.onGround = true;
          this.touch = 0.6;
          this.y = g.y;
          this.roll = 0;
        }
      }
    }
    const f = this.v * Math.cos(this.path);
    this.x += Math.sin(this.turn) * f * dt;
    this.z += Math.cos(this.turn) * f * dt;
  }
}
