/* Cars, boats and planes that a child can use: where they stand, how one gets in and out, and how they are drawn. */
import { Matrix4, Vector3 } from 'three-now';
import { clamp, turn as way } from '../engine/maths';
import { Boat } from '../move/boat';
import { Car } from '../move/car';
import { Cloth } from '../move/cloth';
import { Plane } from '../move/plane';
import { BOATS, type BoatName, CARS, type CarName, MAST, PLANE } from '../move/shapes';
import type { Many } from '../move/look';
import { PAINTS, putWheels } from '../move/traffic';
import type { World } from '../move/world';
import type { M3, Move, P3 } from '../people/pose';
import { hex, type Rgb } from '../town/geo';
import { halfOf, PIERS, PIER_Y, ROADS } from '../town/plan';
import { helm } from './helm';
import type { CityScene } from './scene';

export type Kind = 'car' | 'boat' | 'plane';
export interface Ride {
  what: Kind;
  kind: string;
  paint: Rgb;
  /** belongs to the child; else it is borrowed for practice */
  mine: boolean;
  body: Car | Boat | Plane;
  m: Matrix4;
  was: Matrix4;
  fresh: boolean;
  sail?: Cloth;
}
export const BOAT_PAINT: Record<string, Rgb> = { dinghy: hex(0xd9822b), sail: hex(0x23527c), speed: hex(0xb3202a) };
const PRACTICE = hex(0xffc915);
/** where the borrowed ones stand */
export const START = {
  /** a new child: on the pavement near the school */
  foot: { x: -336, z: -190.3, turn: Math.PI / 2 },
  car: { x: -276, z: -206.8, turn: Math.PI / 2 },
  boat: { x: 665.4, z: 392, turn: 0 },
  plane: { x: -985, z: 70, turn: -Math.PI / 2 },
} as const;
const BERTH: Record<string, { x: number; z: number; turn: number }> = {
  dinghy: { x: 610.6, z: 392, turn: 0 },
  sail: { x: 601, z: 388, turn: 0 },
  speed: { x: 557, z: 390, turn: 0 },
};
const UP = new Vector3(0, 1, 0);
const A = new Matrix4(),
  B = new Matrix4();

export function kerbNear(x: number, z: number, max = 26): { x: number; z: number; turn: number } | null {
  let best: { x: number; z: number; turn: number } | null = null,
    d0 = max;
  for (const r of ROADS) {
    if (r.bridge) continue;
    const ew = r.a[1] === r.b[1],
      a = ew ? r.a[0] : r.a[1],
      b = ew ? r.b[0] : r.b[1],
      s = clamp(ew ? x : z, a + 24, b - 24),
      line = ew ? r.a[1] : r.a[0],
      side = (ew ? z : x) >= line ? 1 : -1,
      off = line + side * (halfOf(ew ? 'z' : 'x', line) - 1.25),
      px = ew ? s : off,
      pz = ew ? off : s,
      d = Math.hypot(px - x, pz - z);
    if (d < d0) {
      d0 = d;
      // cars drive on the left: on the south side of a street they look west
      best = { x: px, z: pz, turn: ew ? (side > 0 ? -Math.PI / 2 : Math.PI / 2) : side > 0 ? 0 : Math.PI };
    }
  }
  return best;
}

export class Rides {
  readonly all: Ride[] = [];
  readonly cars: { x: number; z: number; turn: number; kind: CarName; paint: Rgb; seed: number; m: Matrix4 }[] = [];
  private readonly tmp = new Matrix4();
  /** a sail that was shown in the shop and can be used again */
  private spare: Cloth | null = null;
  constructor(
    private readonly s: CityScene,
    private readonly world: World,
    parked: readonly { x: number; z: number; turn: number; seed: number }[],
  ) {
    for (const p of parked) {
      const k = (p.seed * 7.31) % 1,
        kind = k < 0.38 ? 'hatch' : k < 0.72 ? 'sedan' : k < 0.93 ? 'suv' : 'van';
      this.cars.push({
        ...p,
        kind,
        paint: PAINTS[Math.floor(p.seed * 997) % PAINTS.length]!,
        m: new Matrix4().makeRotationY(p.turn).setPosition(p.x, world.floor(p.x, p.z).y + 0.01, p.z),
      });
    }
    this.add('car', 'hatch', PRACTICE, false, START.car);
    this.add('boat', 'dinghy', PRACTICE, false, START.boat);
    this.add('plane', 'plane', PRACTICE, false, START.plane);
  }
  add(what: Kind, kind: string, paint: Rgb, mine: boolean, at: { x: number; z: number; turn: number }): Ride {
    const body = what === 'car' ? new Car(CARS[kind]!) : what === 'boat' ? new Boat(BOATS[kind]!) : new Plane();
    body.place(at.x, at.z, at.turn, this.world);
    const r: Ride = { what, kind, paint, mine, body, m: new Matrix4(), was: new Matrix4(), fresh: true };
    if (kind === 'sail') {
      r.sail = this.spare ?? new Cloth(8, 14, hex(0xf6f3ea), hex(0x2f78b7), 0, 0.35);
      if (this.spare) this.spare.reset();
      else this.s.stage.add(r.sail.mesh, r.sail.shade, true);
      r.sail.mesh.visible = true;
      this.spare = null;
    }
    this.all.push(r);
    return r;
  }
  put(r: Ride, at: { x: number; z: number; turn: number }): void {
    r.body.place(at.x, at.z, at.turn, this.world);
    r.fresh = true;
    r.sail?.reset();
  }
  /** takes a ride away that was only shown */
  drop(r: Ride): void {
    const i = this.all.indexOf(r);
    if (i >= 0) this.all.splice(i, 1);
    if (r.sail) {
      r.sail.mesh.visible = false;
      this.spare = r.sail;
    }
  }
  /** back to its place */
  home(r: Ride): void {
    this.put(r, r.mine && r.what === 'boat' ? BERTH[r.kind]! : START[r.what]);
  }
  /** @param keep false for a boat that is only shown in the shop */
  boat(kind: string, keep = true): Ride {
    return (keep && this.all.find(r => r.mine && r.kind === kind)) || this.add('boat', kind, BOAT_PAINT[kind]!, keep, BERTH[kind]!);
  }
  /** the child's own car: only one is out at a time */
  car(kind: string, paint: number, at: { x: number; z: number; turn: number }, keep: boolean): Ride {
    const i = this.all.findIndex(r => r.mine && r.what === 'car');
    if (keep && i >= 0) this.all.splice(i, 1);
    return this.add('car', kind, PAINTS[paint % PAINTS.length]!, keep, at);
  }

  private long(r: Ride): [long: number, wide: number, high: number] {
    if (r.what === 'plane') return [6.4, 2.2, 2];
    const p = r.what === 'car' ? CARS[r.kind]! : BOATS[r.kind]!;
    return [p.long, p.wide, r.what === 'car' ? CARS[r.kind]!.high : 1.4];
  }
  size(r: Ride): [long: number, wide: number, high: number] {
    return this.long(r);
  }
  /** how far a point is from the side of a ride */
  gap(r: Ride, x: number, z: number): number {
    const b = r.body,
      [l, w] = this.long(r),
      sn = Math.sin(b.turn),
      cs = Math.cos(b.turn),
      dx = x - b.x,
      dz = z - b.z,
      f = Math.abs(dx * sn + dz * cs) - l / 2,
      s = Math.abs(dx * cs - dz * sn) - w / 2;
    return Math.hypot(Math.max(0, f), Math.max(0, s));
  }
  nearest(x: number, z: number, y: number, max = 2.7): Ride | null {
    let best: Ride | null = null,
      d0 = max;
    for (const r of this.all) {
      // a boat may lie a little away from the pier
      const d = this.gap(r, x, z) - (r.what === 'boat' ? 1.1 : 0) + (Math.abs(y - r.body.y) > 3.5 ? 9 : 0);
      if (d < d0) {
        d0 = d;
        best = r;
      }
    }
    return best;
  }
  /** keeps a walking child, or another ride, out of cars; answers how far it was pushed */
  static out(p: { x: number; z: number }, r: number, c: { x: number; z: number; turn: number }, long: number, wide: number): number {
    const sn = Math.sin(c.turn),
      cs = Math.cos(c.turn),
      dx = p.x - c.x,
      dz = p.z - c.z,
      f = dx * sn + dz * cs,
      s = dx * cs - dz * sn,
      L = long / 2 + r,
      W = wide / 2 + r;
    if (Math.abs(f) >= L || Math.abs(s) >= W) return 0;
    const a = L - Math.abs(f),
      b = W - Math.abs(s),
      nf = a < b ? Math.sign(f || 1) * L : f,
      ns = a < b ? s : Math.sign(s || 1) * W;
    p.x = c.x + nf * sn + ns * cs;
    p.z = c.z + nf * cs - ns * sn;
    return Math.min(a, b);
  }
  /** a free place beside the ride; null when there is none (a boat on open water) */
  exit(r: Ride): { x: number; z: number; y: number } | null {
    const b = r.body,
      [l, w] = this.long(r);
    if (r.what === 'boat') {
      for (const p of PIERS) {
        const z = clamp(b.z, p.z0 + 1, p.z1 - 0.8),
          x = clamp(b.x, p.x - p.half + 0.7, p.x + p.half - 0.7);
        if (Math.hypot(x - b.x, z - b.z) < l * 0.62 + 2.4) return { x, z, y: PIER_Y };
      }
      // a beach is fine too
      for (let i = 0; i < 16; i++) {
        const g = b.turn + (i / 16) * Math.PI * 2,
          x = b.x + Math.sin(g) * (l * 0.5 + 2.6),
          z = b.z + Math.cos(g) * (l * 0.5 + 2.6),
          y = this.world.land.at(x, z);
        if (y > -0.7 && y < 2.4) return { x, z, y: Math.max(y, -0.7) };
      }
      return null;
    }
    // the driver sits on the right, as in all cars in Malaysia
    for (const [f, s] of [
      [0.2, -1],
      [0.2, 1],
      [-l / 2 - 0.9, 0],
      [l / 2 + 0.9, 0],
    ] as const) {
      const o = s * (w / 2 + 0.55),
        q = { x: b.x + Math.sin(b.turn) * f + Math.cos(b.turn) * o, z: b.z + Math.cos(b.turn) * f - Math.sin(b.turn) * o },
        x = q.x,
        z = q.z;
      this.world.push(q, 0.34, b.y, b.y + 1.5);
      if (Math.hypot(q.x - x, q.z - z) < 0.5) return { ...q, y: this.world.floor(q.x, q.z, b.y + 0.5).y };
    }
    return { x: b.x + 2, z: b.z, y: b.y };
  }

  /** how the driver sits: the place of the seat, and the hands on the wheel or the tiller */
  seat(r: Ride, m: Move): void {
    const e = r.m.elements,
      at = (x: number, y: number, z: number): P3 => {
        const v = new Vector3(x, y, z).applyMatrix4(r.m);
        return [v.x, v.y, v.z];
      };
    let s: P3,
      left: P3 | null = null,
      right: P3 | null = null;
    if (r.what === 'boat') {
      const b = r.body as Boat,
        L = b.plan.long / 2;
      s = b.plan.sail ? [0.8, 0.63, -2.3] : [0.42, 0.6, 0.16 * L - 0.98];
      const h = helm(b.plan, b.rudder),
        way3 = (v: P3 | null): P3 | null =>
          v && [
            e[0]! * v[0] + e[4]! * v[1] + e[8]! * v[2],
            e[1]! * v[0] + e[5]! * v[1] + e[9]! * v[2],
            e[2]! * v[0] + e[6]! * v[1] + e[10]! * v[2],
          ];
      left = h.left && at(...h.left);
      right = at(...h.right);
      m.barL = way3(h.barL);
      m.barR = way3(h.barR);
      m.grip = 1;
    } else if (r.what === 'plane') s = PLANE.seat as unknown as P3;
    else s = [-0.38, 0.45, 0.1];
    const p = at(...s);
    [m.x, m.y, m.z] = p;
    m.turn = r.body.turn;
    m.sit = 1;
    m.speed = 0;
    m.left = left;
    m.right = right;
    m.tilt = [e[0]!, e[4]!, e[8]!, e[1]!, e[5]!, e[9]!, e[2]!, e[6]!, e[10]!] as M3;
  }

  draw(dt: number, eye: Vector3, using: Ride | null, night: number, wind: Vector3): void {
    const { s } = this;
    for (const p of this.cars) {
      if (Math.hypot(p.x - eye.x, p.z - eye.z) > (s.q.name === 'light' ? 120 : 210)) continue;
      s.bodies[p.kind]!.put(p.m, p.m, p.paint, [0, 0, 0, p.seed]);
      putWheels(s.wheels, p.m, p.m, CARS[p.kind]!, p.seed * 6, 0, this.tmp);
    }
    for (const r of this.all) {
      const b = r.body;
      r.was.copy(r.m);
      r.m
        .makeRotationY(b.turn)
        .multiply(A.makeRotationX(-b.pitch))
        .multiply(B.makeRotationZ(b.roll))
        .setPosition(b.x, b.y + (r.what === 'car' ? 0.01 : 0), b.z);
      if (r.fresh) {
        r.was.copy(r.m);
        r.fresh = false;
      }
      const on = r === using;
      if (r.what === 'car') {
        const c = b as Car;
        s.bodies[r.kind]!.put(r.m, r.was, r.paint, [
          on ? (night > 0.25 ? 1 : 0.25) : 0,
          c.braking && on ? 1 : 0,
          on && Math.abs(c.steer) > 0.16 && c.kmh > 4 ? Math.sign(c.steer) : 0,
          0.37,
        ]);
        putWheels(s.wheels, r.m, r.was, c.plan, c.wheel, c.steer, this.tmp);
      } else if (r.what === 'boat') {
        s.boats[r.kind]!.put(r.m, r.was, r.paint, [0, 0, 0, 0]);
        const h = helm((b as Boat).plan, (b as Boat).rudder),
          part = (to: Many, own: Matrix4): void => to.put(r.m.clone().multiply(own), r.was.clone().multiply(own), [1, 1, 1], [0, 0, 0, 0]);
        if (h.wheel)
          part(
            s.helm,
            new Matrix4()
              .makeTranslation(...h.wheel.at)
              .multiply(A.makeRotationX(h.wheel.tilt))
              .multiply(B.makeRotationZ(h.wheel.spin)),
          );
        h.sticks.forEach(([a, c], i) => {
          // from one end to the other, thick or thin
          const from = new Vector3(...a),
            to = new Vector3(...c),
            thick = i ? 0.011 : 0.024;
          part(
            s.sticks,
            new Matrix4()
              .lookAt(to, from, UP)
              .setPosition(from)
              .scale(new Vector3(thick, thick, from.distanceTo(to))),
          );
        });
      } else {
        const p = b as Plane;
        s.plane.put(r.m, r.was, r.paint, [0, 0, 0, 0]);
        const spin = new Matrix4().makeTranslation(...PLANE.prop).multiply(new Matrix4().makeRotationZ(p.prop)),
          back = r.was.clone().multiply(spin);
        s.prop.put(r.m.clone().multiply(spin), back, [1, 1, 1], [0, 0, 0, 0]);
      }
      if (r.sail) this.sail(dt, r, wind);
    }
  }
  private sail(dt: number, r: Ride, wind: Vector3): void {
    const b = r.body as Boat,
      far = MAST.back,
      g = b.boom,
      // the boom swings around the mast; the sail is held along both
      spot = (u: number, v: number): readonly [number, number, number] => {
        const y = MAST.boom + v * (MAST.high - MAST.boom - 0.5),
          l = u * far * (1 - v),
          p = new Vector3(Math.sin(g) * l, y, MAST.z - 0.08 - Math.cos(g) * l).applyMatrix4(r.m);
        return [p.x, p.y, p.z];
      };
    r.sail!.update(dt, (u, v) => (u === 0 || v === 0 || v === 1 ? spot(u, v) : null), spot, wind);
  }
  /** the direction in which a ride has to go to come to a place */
  static bearing(from: { x: number; z: number; turn: number }, x: number, z: number): number {
    return way(from.turn, Math.atan2(x - from.x, z - from.z));
  }
}
export type { BoatName };
