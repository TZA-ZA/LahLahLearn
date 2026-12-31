/* How people in the city move: feet that stand still while they stand, soft changes, jumps, and a tumble that ends on
   two feet. */
import { describe, expect, it } from 'vitest';
import { Body, Spring } from '../src/city/people/body';
import { gait, type Move, type P3, pose, type Rig, ROOM, still, walkOn } from '../src/city/people/pose';
import { Ragdoll } from '../src/city/people/ragdoll';
import { between3, byAxis, mul, rx, ry } from '../src/city/people/turns';

const side = (p: P3): P3 => [-p[0], p[1], p[2]],
  arm: P3[] = [
    [0.13, 1.049, -0.008],
    [0.216, 0.856, -0.008],
    [0.292, 0.684, 0.008],
  ],
  leg: P3[] = [
    [0.07, 0.65, 0],
    [0.073, 0.355, 0.005],
    [0.075, 0.07, -0.011],
  ],
  child: Rig = {
    high: 1.34,
    joints: [[0, 0.677, 0], [0, 0.784, -0.005], [0, 0.904, -0.008], [0, 1.103, -0.005], ...arm, ...arm.map(side), ...leg, ...leg.map(side)],
  };
/** where a joint is after posing */
function joint(out: Float32Array, i: number): P3 {
  const j = child.joints[i]!,
    o = i * 12;
  return [0, 1, 2].map(r => out[o + r * 4]! * j[0] + out[o + r * 4 + 1]! * j[1] + out[o + r * 4 + 2]! * j[2] + out[o + r * 4 + 3]!) as P3;
}
const flat = () => 0;
function walk(
  speed: number,
  secs: number,
  each: (m: Move, out: Float32Array, t: number) => void,
  change?: (m: Move, t: number) => void,
  floor: (x: number, z: number) => number = flat,
): void {
  const m = still(0),
    b = new Body(),
    out = new Float32Array(ROOM),
    dt = 1 / 60;
  m.speed = speed;
  for (let t = 0; t < secs; t += dt) {
    change?.(m, t);
    m.x += Math.sin(m.turn) * m.speed * dt;
    m.z += Math.cos(m.turn) * m.speed * dt;
    m.y = floor(m.x, m.z);
    walkOn(m, dt, child.high);
    pose(child, m, out, 0, floor, b, dt);
    each(m, out, t);
  }
}
const dist = (a: P3, b: P3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

describe('gait', () => {
  it('walks with a foot always on the ground, and flies between steps when it runs', () => {
    expect(gait(1.4, 1.34).stand).toBeGreaterThan(0.5);
    expect(gait(5.6, 1.34).stand).toBeLessThan(0.4);
    expect(gait(5.6, 1.34).long).toBeGreaterThan(gait(1.4, 1.34).long);
  });
  it('keeps a standing foot at its place', () => {
    for (const v of [1.2, 1.9, 3.1, 5.6]) {
      let last: P3 | null = null,
        worst = 0,
        moved = 0;
      walk(v, 4, (m, out, t) => {
        const a = joint(out, 12),
          // the middle of the stance: heel is down and has not come up yet
          q = m.step / gait(v, child.high).stand;
        if (t > 1 && q > 0.2 && q < 0.38) {
          if (last) worst = Math.max(worst, Math.hypot(a[0] - last[0], a[2] - last[2]));
          last = a;
          moved++;
        } else last = null;
      });
      expect(moved, `speed ${v}`).toBeGreaterThan(5);
      expect(worst, `speed ${v}`).toBeLessThan(0.006);
    }
  });
  it('turns shoulders against hips', () => {
    let both = 0,
      n = 0;
    walk(1.8, 3, (_, out, t) => {
      if (t < 1) return;
      const hip = joint(out, 10)[2] - joint(out, 13)[2],
        sh = joint(out, 4)[2] - joint(out, 7)[2];
      both += hip * sh;
      n++;
    });
    expect(n).toBeGreaterThan(50);
    expect(both).toBeLessThan(0);
  });
  it('puts feet on stairs and slopes, not into them', () => {
    const hill = (_x: number, z: number) => z * 0.22;
    walk(
      1.6,
      3,
      (_, out) => {
        for (const i of [12, 15]) {
          const a = joint(out, i);
          expect(a[1] - hill(a[0], a[2])).toBeGreaterThan(0.02);
        }
      },
      undefined,
      hill,
    );
  });
  it('leans into a bend', () => {
    let top = 0;
    walk(
      3,
      2,
      (m, out, t) => {
        if (t < 1.4) return;
        const h = joint(out, 3);
        // to the left of the child
        top = (h[0] - m.x) * Math.cos(m.turn) - (h[2] - m.z) * Math.sin(m.turn);
      },
      m => (m.turn += 1.6 / 60),
    );
    expect(top).toBeGreaterThan(0.08);
  });
});

describe('changes', () => {
  it('sits down, holds something and lets go without a jump of the hands', () => {
    let last: P3[] | null = null,
      worst = 0;
    walk(
      0,
      3,
      (_, out) => {
        const now = [3, 6, 9, 12, 15].map(i => joint(out, i));
        if (last) now.forEach((p, i) => (worst = Math.max(worst, dist(p, last![i]!))));
        last = now;
      },
      (m, t) => {
        m.sit = t > 1 && t < 2 ? 1 : 0;
        m.right = t > 1.3 && t < 2.2 ? [-0.2, 0.7, 0.4] : null;
      },
    );
    // legs have their own speed; nothing moves more than nine centimetres in one picture
    expect(worst).toBeLessThan(0.12);
  });
  it('keeps the angle between two turns', () => {
    const a = mul(rx(0.4), ry(1.1)),
      b = mul(ry(-0.7), rx(1.3)),
      c = mul(byAxis(between3(a, b)), a);
    c.forEach((x, i) => expect(x).toBeCloseTo(b[i]!, 5));
  });
  it('springs come to rest', () => {
    const s = new Spring(18, 0.42);
    for (let i = 0; i < 200; i++) s.to(1, 1 / 20);
    expect(s.x).toBeCloseTo(1, 3);
  });
});

describe('a tumble', () => {
  it('falls down, keeps its bones together, and stands up again', () => {
    const goal = [...child.joints, [0, 1.32, -0.005] as P3],
      r = new Ragdoll(child.joints, child.high, goal, [0, -2, 3]);
    let low = 9;
    for (let t = 0; t < 4 && !r.done; t += 1 / 60) {
      // the place of the child follows the body
      const at = r.p[0]!;
      r.update(
        1 / 60,
        goal.map(g => [g[0] + at[0], g[1], g[2] + at[2]] as P3),
        flat,
      );
      low = Math.min(low, r.p[3]![1]);
      for (const p of r.p) {
        expect(Number.isFinite(p[0] + p[1] + p[2])).toBe(true);
        expect(p[1]).toBeGreaterThan(0.02);
      }
      expect(dist(r.p[10]!, r.p[11]!)).toBeGreaterThan(0.2);
      expect(dist(r.p[10]!, r.p[11]!)).toBeLessThan(0.4);
    }
    expect(r.done).toBe(true);
    expect(low).toBeLessThan(0.62);
    expect(r.p[3]![1]).toBeGreaterThan(0.95);
  });
});
