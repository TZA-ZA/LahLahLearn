/* People of the town: they walk around their block, wait at the lights, cross on the stripes and step aside. */
import { between, clamp, pick, rng, turn as way } from '../engine/maths';
import type { Body } from '../move/traffic';
import { LIGHTS, lightAt } from '../move/traffic';
import type { World } from '../move/world';
import { BLOCKS, type Block, XS, ZS } from '../town/plan';
import { anyone, type Crowd, type Someone } from './crowd';
import { type Move, still, walkOn } from './pose';

const IN = 1.7;
interface Walker {
  who: Someone;
  m: Move;
  b: Block;
  /** the corner it walks to: 0 south-east, 1 north-east, 2 north-west, 3 south-west */
  to: number;
  dir: 1 | -1;
  pace: number;
  state: 'walk' | 'stand' | 'wait' | 'cross';
  t: number;
  goal: readonly [number, number];
  next: Block | null;
  side: number;
  hello: number;
}
const corner = (b: Block, k: number): [number, number] => {
  const c = ((k % 4) + 4) % 4;
  return [c < 2 ? b.x1 - IN : b.x0 + IN, c === 0 || c === 3 ? b.z1 - IN : b.z0 + IN];
};
const at = new Map(BLOCKS.map(b => [`${b.i},${b.j}`, b]));

export class Walkers {
  readonly all: Walker[] = [];
  private readonly r = rng(777);
  /** walkers that are on the street now: cars wait for them */
  readonly crossing: Body[] = [];
  constructor(
    private readonly crowd: Crowd,
    readonly count: number,
  ) {}
  private seat(w: Walker | null, x: number, z: number, near: number, far: number): Walker | null {
    for (let i = 0; i < 16; i++) {
      const b = pick(this.r, BLOCKS);
      if ((b.i === 4 || b.i === 5) && b.j < 2) continue;
      if (b.i === 2 && (b.j === 2 || b.j === 3)) continue;
      const k = Math.floor(this.r() * 4),
        dir = this.r() > 0.5 ? 1 : -1,
        a = corner(b, k),
        c = corner(b, k + dir),
        t = this.r(),
        px = a[0] + (c[0] - a[0]) * t,
        pz = a[1] + (c[1] - a[1]) * t,
        d = Math.hypot(px - x, pz - z);
      if (d < near || d > far) continue;
      const seed = this.r();
      if (w) {
        this.crowd.remove(w.who);
        this.all.splice(this.all.indexOf(w), 1);
      }
      const m = still(seed);
      Object.assign(m, { x: px, z: pz, y: 4.15, turn: Math.atan2(c[0] - a[0], c[1] - a[1]) });
      const n: Walker = {
        who: this.crowd.add(anyone(seed, this.r() < 0.22), m),
        m,
        b,
        to: k + dir,
        dir,
        pace: between(this.r, 0.95, 1.55),
        state: 'walk',
        t: 0,
        goal: c,
        next: null,
        side: between(this.r, -0.75, 0.75),
        hello: 0,
      };
      if (n.who.id < 0) {
        this.crowd.remove(n.who);
        return null;
      }
      this.all.push(n);
      return n;
    }
    return null;
  }
  /** @param child where the child is, and how fast; people near a waving child wave back */
  update(
    dt: number,
    t: number,
    x: number,
    z: number,
    look: number,
    world: World,
    cars: readonly Body[],
    child: { x: number; z: number; wave: boolean },
  ): void {
    for (let i = 0; this.all.length < this.count && i < 4; i++) if (!this.seat(null, x, z, 12, 130)) break;
    this.crossing.length = 0;
    for (const w of [...this.all]) {
      const m = w.m,
        d = Math.hypot(m.x - x, m.z - z);
      if (d > 165 || (d > 95 && Math.abs(way(look, Math.atan2(m.x - x, m.z - z))) > 1.5)) {
        this.seat(w, x, z, 80, 150);
        continue;
      }
      w.t += dt;
      let speed = 0;
      const near = Math.hypot(m.x - child.x, m.z - child.z);
      if (near < 7 && child.wave && w.hello <= 0) w.hello = 2.6;
      w.hello = Math.max(0, w.hello - dt);
      m.wave = clamp(w.hello > 0 ? m.wave + dt * 4 : m.wave - dt * 4);
      const face = Math.atan2(child.x - m.x, child.z - m.z),
        turnTo = way(m.turn, face);
      m.look += (clamp(near < 5 && Math.abs(turnTo) < 1.6 ? turnTo : 0, -0.9, 0.9) - m.look) * Math.min(1, dt * 4);
      if (w.hello > 0) m.turn += clamp(turnTo, -1, 1) * Math.min(1, dt * 5);
      else if (w.state === 'stand') {
        if (w.t > 5 + w.pace * 3) {
          w.state = 'walk';
          w.t = 0;
        }
      } else if (w.state === 'wait') {
        const n = w.next!,
          ew = n.i !== w.b.i,
          [cx, cz] = this.node(w.b, w.to),
          k = `${cx},${cz}`,
          // people may go when the cars across them have red
          free = LIGHTS.has(k)
            ? lightAt(cx, cz, !ew, t) === 'red' && lightAt(cx, cz, !ew, t + 9) === 'red'
            : !cars.some(c => Math.hypot(c.x - cx, c.z - cz) < 24);
        if (free && w.t > 0.8) {
          w.state = 'cross';
          w.t = 0;
        }
      } else {
        const gx = w.goal[0] - m.x,
          gz = w.goal[1] - m.z,
          g = Math.hypot(gx, gz);
        speed = w.state === 'cross' ? 1.6 : w.pace;
        if (g < 0.7) {
          if (w.state === 'cross') {
            w.b = w.next!;
            w.next = null;
            w.state = 'walk';
            w.to = this.nearest(w.b, m.x, m.z);
            w.goal = corner(w.b, (w.to += w.dir));
          } else {
            const q = this.r(),
              n = q < 0.42 ? this.neighbour(w) : null;
            if (n) {
              w.next = n.b;
              w.goal = n.goal;
              w.state = 'wait';
              w.t = 0;
            } else {
              w.goal = corner(w.b, (w.to += w.dir));
              if (q > 0.93) {
                w.state = 'stand';
                w.t = 0;
              }
            }
          }
          speed = 0.6;
        } else {
          let ax = gx / g,
            az = gz / g;
          if (w.state === 'walk') {
            // not everybody walks on the same line
            const lx = az * w.side,
              lz = -ax * w.side,
              off = clamp(g / 6);
            ax += (lx * off) / 9;
            az += (lz * off) / 9;
          }
          // makes room for the child and for others
          for (const o of [child, ...this.all.map(q => q.m)]) {
            if (o === (m as unknown)) continue;
            const ox = m.x - o.x,
              oz = m.z - o.z,
              l = Math.hypot(ox, oz);
            if (l > 1.5 || l < 1e-3) continue;
            const s = (1.5 - l) * 0.9,
              side = ox * az - oz * ax > 0 ? 1 : -1;
            ax += (ox / l) * s * 0.6 + az * side * s;
            az += (oz / l) * s * 0.6 - ax * side * s;
          }
          m.turn += clamp(way(m.turn, Math.atan2(ax, az)), -1, 1) * Math.min(1, dt * 5);
        }
        if (w.state === 'cross') this.crossing.push({ x: m.x, z: m.z, r: 0.5 });
      }
      m.speed += (speed - m.speed) * Math.min(1, dt * 5);
      m.x += Math.sin(m.turn) * m.speed * dt;
      m.z += Math.cos(m.turn) * m.speed * dt;
      const p = { x: m.x, z: m.z };
      if (world.push(p, 0.32, m.y, m.y + 1.6)) {
        m.x = p.x;
        m.z = p.z;
      }
      const f = world.floor(m.x, m.z, m.y).y;
      m.y += (f - m.y) * Math.min(1, dt * 10);
      walkOn(m, dt, this.crowd.high(w.who));
    }
  }
  private nearest(b: Block, x: number, z: number): number {
    return [0, 1, 2, 3].reduce((a, k) => {
      const p = corner(b, k),
        q = corner(b, a);
      return Math.hypot(p[0] - x, p[1] - z) < Math.hypot(q[0] - x, q[1] - z) ? k : a;
    }, 0);
  }
  /** the crossing of streets at a corner of a block */
  private node(b: Block, k: number): [number, number] {
    const c = ((k % 4) + 4) % 4;
    return [XS[c < 2 ? b.i + 1 : b.i]!, ZS[c === 0 || c === 3 ? b.j + 1 : b.j]!];
  }
  private neighbour(w: Walker): { b: Block; goal: [number, number] } | null {
    const c = ((w.to % 4) + 4) % 4,
      east = c < 2,
      south = c === 0 || c === 3,
      ew = this.r() > 0.5,
      n = at.get(ew ? `${w.b.i + (east ? 1 : -1)},${w.b.j}` : `${w.b.i},${w.b.j + (south ? 1 : -1)}`);
    if (!n || ((n.i === 4 || n.i === 5) && n.j < 2) || (n.i === 2 && (n.j === 2 || n.j === 3))) return null;
    const [x, z] = [w.m.x, w.m.z],
      // straight over the stripes
      z0 = south ? w.b.z1 - 4.6 : w.b.z0 + 4.6,
      x0 = east ? w.b.x1 - 4.6 : w.b.x0 + 4.6;
    void x;
    void z;
    return { b: n, goal: ew ? [east ? n.x0 + IN : n.x1 - IN, z0] : [x0, south ? n.z0 + IN : n.z1 - IN] };
  }
}
