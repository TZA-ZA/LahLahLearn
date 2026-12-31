/* The cars of the town. They keep to the left as in Malaysia, keep their distance, stop at red lights and for people on
   a crossing. A few cars are enough: when one is far away and out of sight, it comes back somewhere else (a pool). */
import { Matrix4 } from 'three-now';
import { clamp, pick, rng, turn as way } from '../engine/maths';
import { halfOf, LEVEL, ROADS, type Road, XS, ZS } from '../town/plan';
import { hex, type Rgb } from '../town/geo';
import type { Many } from './look';
import { CARS, type CarName } from './shapes';

export const PAINTS: readonly Rgb[] = [
  0xe9ebec, 0xd9dbdc, 0x9aa1a6, 0x202327, 0x8c1c1a, 0x1f3f73, 0x3b6e8c, 0xb8893f, 0x365543, 0xc2532b,
].map(hex);
interface Edge {
  road: Road;
  /** from the first to the second end of the street? */
  on: boolean;
  from: string;
  to: string;
  x0: number;
  z0: number;
  dx: number;
  dz: number;
  long: number;
  /** distance of the lanes from the middle */
  lanes: number[];
}
const key = (x: number, z: number) => `${x},${z}`;
export const EDGES: readonly Edge[] = ROADS.flatMap(r => {
  const [ax, az] = r.a,
    [bx, bz] = r.b,
    l = Math.hypot(bx - ax, bz - az),
    ew = az === bz,
    h1 = halfOf(ew ? 'x' : 'z', ew ? ax : az) + 3,
    h2 = halfOf(ew ? 'x' : 'z', ew ? bx : bz) + 3,
    lanes = r.half > 8 ? [2.3, 6.1] : [2.9],
    dx = (bx - ax) / l,
    dz = (bz - az) / l;
  return [
    { road: r, on: true, from: key(ax, az), to: key(bx, bz), x0: ax + dx * h1, z0: az + dz * h1, dx, dz, long: l - h1 - h2, lanes },
    {
      road: r,
      on: false,
      from: key(bx, bz),
      to: key(ax, az),
      x0: bx - dx * h2,
      z0: bz - dz * h2,
      dx: -dx,
      dz: -dz,
      long: l - h1 - h2,
      lanes,
    },
  ];
});
const NEXT = new Map<string, Edge[]>();
for (const e of EDGES) {
  if (!NEXT.has(e.from)) NEXT.set(e.from, []);
  NEXT.get(e.from)!.push(e);
}
/** crossings with traffic lights (the same rule as in town/build.ts) */
export const LIGHTS = new Set(
  XS.flatMap((x, i) => ZS.flatMap((z, j) => (i > 2 && i < 9 && j > 1 && j < 8 && (i + j) % 2 === 0 ? [key(x, z)] : []))),
);
export type Colour = 'red' | 'amber' | 'green';
export const CYCLE = 34;
/** colour of a light. `ew`: for cars that drive east or west */
export function lightAt(x: number, z: number, ew: boolean, t: number): Colour {
  const s = (((t + (x * 0.031 + z * 0.047) * 3) % CYCLE) + CYCLE) % CYCLE,
    u = ew ? s : (s + CYCLE / 2) % CYCLE;
  return u < 12 ? 'green' : u < 15 ? 'amber' : 'red';
}

/** a place on the street that others must not drive into */
export interface Body {
  x: number;
  z: number;
  r: number;
}
interface Auto {
  kind: CarName;
  paint: Rgb;
  e: Edge;
  next: Edge;
  lane: number;
  /** way along the street; behind its end the car is on the crossing */
  s: number;
  v: number;
  x: number;
  z: number;
  turn: number;
  wheel: number;
  steer: number;
  id: number;
  brake: boolean;
  wait: number;
  m: Matrix4;
  was: Matrix4;
}
const curve = (a: number, b: number, c: number, d: number, t: number) => {
  const u = 1 - t;
  return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
};

export class Traffic {
  readonly cars: Auto[] = [];
  private readonly r = rng(4242);
  private readonly tmp = new Matrix4();
  constructor(readonly count: number) {}

  private place(a: Auto): void {
    const { e, next: n } = a,
      off = e.lanes[Math.min(a.lane, e.lanes.length - 1)]!,
      // left of the way of driving: (dz, -dx)
      ax = e.x0 + e.dz * off,
      az = e.z0 - e.dx * off;
    if (a.s <= e.long) {
      a.x = ax + e.dx * a.s;
      a.z = az + e.dz * a.s;
      a.turn = Math.atan2(e.dx, e.dz);
      return;
    }
    const o2 = n.lanes[Math.min(a.lane, n.lanes.length - 1)]!,
      x0 = ax + e.dx * e.long,
      z0 = az + e.dz * e.long,
      x1 = n.x0 + n.dz * o2,
      z1 = n.z0 - n.dx * o2,
      d = Math.hypot(x1 - x0, z1 - z0),
      t = clamp((a.s - e.long) / d),
      k = d * 0.42,
      px = curve(x0, x0 + e.dx * k, x1 - n.dx * k, x1, t),
      pz = curve(z0, z0 + e.dz * k, z1 - n.dz * k, z1, t);
    if (Math.hypot(px - a.x, pz - a.z) > 0.001) {
      const g = Math.atan2(px - a.x, pz - a.z);
      if (Math.hypot(px - a.x, pz - a.z) < 3) a.turn = g;
    }
    a.x = px;
    a.z = pz;
  }
  private cross(a: Auto): number {
    const { e, next: n } = a,
      o = e.lanes[Math.min(a.lane, e.lanes.length - 1)]!,
      o2 = n.lanes[Math.min(a.lane, n.lanes.length - 1)]!;
    return Math.hypot(n.x0 + n.dz * o2 - e.x0 - e.dz * o - e.dx * e.long, n.z0 - n.dx * o2 - e.z0 + e.dx * o - e.dz * e.long);
  }
  private choose(e: Edge): Edge {
    const all = NEXT.get(e.to)!.filter(q => q.to !== e.from);
    return all.length ? pick(this.r, all) : NEXT.get(e.to)![0]!;
  }
  private fresh(a: Auto | null, x: number, z: number, near: number, far: number): Auto | null {
    for (let i = 0; i < 14; i++) {
      const e = pick(this.r, EDGES),
        s = this.r() * e.long,
        px = e.x0 + e.dx * s,
        pz = e.z0 + e.dz * s,
        d = Math.hypot(px - x, pz - z);
      if (d < near || d > far) continue;
      if (this.cars.some(c => c !== a && Math.hypot(c.x - px, c.z - pz) < 16)) continue;
      const k = this.r(),
        c: Auto = a ?? ({ m: new Matrix4(), was: new Matrix4(), wheel: 0, steer: 0, id: this.r() } as Auto);
      Object.assign(c, {
        kind: k < 0.3 ? 'hatch' : k < 0.6 ? 'sedan' : k < 0.8 ? 'suv' : k < 0.86 ? 'sport' : k < 0.95 ? 'van' : 'bus',
        paint: pick(this.r, PAINTS),
        e,
        next: this.choose(e),
        lane: e.lanes.length > 1 && this.r() > 0.4 ? 1 : 0,
        s,
        v: 8,
        x: px,
        z: pz,
        brake: false,
        wait: 0,
      });
      if (c.kind === 'bus') c.paint = hex(0xf0b323);
      this.place(c);
      c.turn = Math.atan2(e.dx, e.dz);
      c.m.identity();
      return c;
    }
    return null;
  }

  /** @param stop people on a crossing, the child and its car */
  update(dt: number, t: number, x: number, z: number, look: number, stop: readonly Body[]): void {
    dt = Math.min(dt, 0.1);
    while (this.cars.length < this.count) {
      const c = this.fresh(null, x, z, 20, 215);
      if (!c) break;
      this.cars.push(c);
    }
    for (const c of this.cars) {
      const far = Math.hypot(c.x - x, c.z - z);
      if (far > 235 || (far > 125 && Math.abs(way(look, Math.atan2(c.x - x, c.z - z))) > 1.4)) {
        this.fresh(c, x, z, 110, 225);
        continue;
      }
      const plan = CARS[c.kind]!,
        half = plan.long / 2,
        sn = Math.sin(c.turn),
        cs = Math.cos(c.turn),
        turning = c.s > c.e.long && Math.abs(c.e.dx * c.next.dx + c.e.dz * c.next.dz) < 0.5;
      let goal = c.e.road.kind === 'street' ? 9.7 : 13.4,
        gap = 1e9,
        lead = 0;
      if (turning || (c.e.long - c.s < 16 && Math.abs(c.e.dx * c.next.dx + c.e.dz * c.next.dz) < 0.5)) goal = 5;
      // whoever is in front, on a strip as wide as the car
      const see = (bx: number, bz: number, r: number, v: number) => {
        const dx = bx - c.x,
          dz = bz - c.z,
          f = dx * sn + dz * cs,
          w = Math.abs(dx * cs - dz * sn);
        if (f > 0 && f < 45 && w < plan.wide / 2 + r * 0.8 + 0.25) {
          const g = f - half - r;
          if (g < gap) {
            gap = g;
            lead = v;
          }
        }
      };
      for (const o of this.cars)
        if (o !== c && Math.abs(o.x - c.x) < 50 && Math.abs(o.z - c.z) < 50) {
          const q = CARS[o.kind]!.long / 2 - 0.9,
            d = Math.cos(way(c.turn, o.turn));
          for (const k of [-1, 0, 1]) see(o.x + Math.sin(o.turn) * q * k, o.z + Math.cos(o.turn) * q * k, 0.95, Math.max(0, o.v * d));
        }
      for (const b of stop) see(b.x, b.z, b.r, 0);
      // red light, or a crossing without lights that is not free
      const left = c.e.long - c.s - half;
      if (left > -1.5 && left < 40) {
        const [lx, lz] = c.e.to.split(',').map(Number) as [number, number];
        if (LIGHTS.has(c.e.to)) {
          const col = lightAt(lx, lz, c.e.dz === 0, t);
          if (col === 'red' || (col === 'amber' && left > c.v * 1.1)) if (left < gap) [gap, lead] = [Math.max(left - 0.4, 0.05), 0];
        } else if (left < 12) {
          const busy = this.cars.some(
            o => o !== c && o.e !== c.e && Math.hypot(o.x - lx, o.z - lz) < 15 && o.s > o.e.long - 4 && (o.s > o.e.long || o.id < c.id),
          );
          if (busy && c.wait < 5) {
            if (left < gap) [gap, lead] = [Math.max(left - 0.4, 0.05), 0];
            c.wait += c.v < 0.4 ? dt : 0;
          }
        }
      }
      // keeps a distance that grows with the speed (intelligent driver model)
      const want = 2.4 + Math.max(0, c.v * 1.25 + (c.v * (c.v - lead)) / (2 * Math.sqrt(2.2 * 3))),
        a = 2.2 * (1 - (c.v / goal) ** 4 - (gap < 1e8 ? (want / Math.max(gap, 0.35)) ** 2 : 0));
      c.v = Math.max(0, c.v + clamp(a, -8.5, 2.2) * dt);
      if (gap < 0.5) c.v = 0;
      c.brake = a < -0.7 || (c.v < 0.3 && gap < 6);
      const was = c.turn;
      c.s += c.v * dt;
      c.wheel += (c.v * dt) / plan.wheel;
      this.place(c);
      c.steer = clamp((way(was, c.turn) / Math.max(dt, 0.001) / Math.max(c.v, 1)) * 2.6, -0.5, 0.5);
      if (c.s > c.e.long) {
        const d = this.cross(c);
        if (c.s - c.e.long >= d) {
          c.s -= c.e.long + d;
          c.e = c.next;
          c.next = this.choose(c.e);
          c.lane = Math.min(c.lane, c.e.lanes.length - 1);
          c.wait = 0;
        }
      }
    }
  }
  /** where the cars are, for people and for the child's car */
  bodies(): Body[] {
    return this.cars.flatMap(c => {
      const q = CARS[c.kind]!.long / 2 - 0.95;
      return [-1, 0, 1].map(k => ({ x: c.x + Math.sin(c.turn) * q * k, z: c.z + Math.cos(c.turn) * q * k, r: 1.02 }));
    });
  }
  draw(bodies: Record<CarName, Many>, wheels: Many, night: number): void {
    for (const c of this.cars) {
      const first = c.m.elements[15] === 1 && c.m.elements[12] === 0 && c.m.elements[14] === 0;
      c.was.copy(c.m);
      c.m.makeRotationY(c.turn).setPosition(c.x, LEVEL + 0.01, c.z);
      if (first || Math.hypot(c.was.elements[12]! - c.x, c.was.elements[14]! - c.z) > 6) c.was.copy(c.m);
      const d = c.e.dx * c.next.dz - c.e.dz * c.next.dx,
        blink = c.e.long - c.s < 26 && Math.abs(d) > 0.5 ? (d < 0 ? 1 : -1) : 0;
      bodies[c.kind]!.put(c.m, c.was, c.paint, [night > 0.3 ? 1 : 0.2, c.brake ? 1 : 0, blink, c.id]);
      putWheels(wheels, c.m, c.was, CARS[c.kind]!, c.wheel, c.steer, this.tmp);
    }
  }
}
const spin = new Matrix4(),
  size = new Matrix4(),
  back = new Matrix4();
export function putWheels(w: Many, m: Matrix4, was: Matrix4, c: (typeof CARS)[string], roll: number, steer: number, tmp: Matrix4): void {
  for (const [x, z] of [
    [1, c.front],
    [-1, c.front],
    [1, c.rear],
    [-1, c.rear],
  ] as const) {
    const o = x * (c.wide / 2 - c.wheel * 0.36);
    size.makeScale(c.wheel, c.wheel, c.wheel);
    spin.makeRotationX(roll);
    tmp
      .makeRotationY(z > 0 ? steer : 0)
      .setPosition(o, c.wheel, z)
      .multiply(spin)
      .multiply(size);
    back.copy(was).multiply(tmp);
    tmp.premultiply(m);
    w.put(tmp, back, [1, 1, 1], [0, 0, 0, 0]);
  }
}
