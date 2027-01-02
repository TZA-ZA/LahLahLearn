/* The way a person moves in the city, technique by technique, measured on the body itself. (Gait, foot locking, counter
   rotation, the lean in a bend and the tumble are in city-body.test.ts.) */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Traffic } from '../src/city/move/traffic';
import type { World } from '../src/city/move/world';
import { shown } from '../src/city/people/animals';
import { Body } from '../src/city/people/body';
import { BOATS } from '../src/city/move/shapes';
import { HAIR_OF } from '../src/city/people/crowd';
import { gait, type Move, type P3, palm, pose, type Rig, ROOM, still, walkOn } from '../src/city/people/pose';
import type { Wish } from '../src/city/play/input';
import { Me } from '../src/city/play/me';
import { helm } from '../src/city/play/helm';
import type { Rides } from '../src/city/play/rides';

const DT = 1 / 60,
  side = (p: P3): P3 => [-p[0], p[1], p[2]],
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
const flat = (): number => 0,
  dist = (a: P3, b: P3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
  row = (out: Float32Array, i: number, r: number): P3 => [out[i * 12 + r * 4]!, out[i * 12 + r * 4 + 1]!, out[i * 12 + r * 4 + 2]!],
  joint = (out: Float32Array, i: number): P3 =>
    [0, 1, 2].map(r => row(out, i, r).reduce((n, x, c) => n + x * child.joints[i]![c]!, out[i * 12 + r * 4 + 3]!)) as P3,
  /** where the middle of the right palm is */
  inHand = (out: Float32Array, grip: number): P3 => {
    const q = palm(child, 1, grip);
    return [0, 1, 2].map(r => row(out, 9, r).reduce((n, x, c) => n + x * q[c]!, out[9 * 12 + r * 4 + 3]!)) as P3;
  },
  /** how far a bone has turned between two pictures */
  angle = (a: Float32Array, b: Float32Array, i: number): number => {
    let t = 0;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) t += row(a, i, r)[c]! * row(b, i, r)[c]!;
    return Math.acos(Math.min(1, Math.max(-1, (t - 1) / 2)));
  };
/** poses one body, picture after picture */
class Actor {
  readonly m = still(0);
  readonly b = new Body();
  out: Float32Array = new Float32Array(ROOM);
  constructor(private readonly floor: (x: number, z: number) => number = flat) {}
  go(change?: (m: Move) => void): Float32Array {
    const { m } = this;
    change?.(m);
    m.x += Math.sin(m.turn) * m.speed * DT;
    m.z += Math.cos(m.turn) * m.speed * DT;
    m.y = this.floor(m.x, m.z);
    walkOn(m, DT, child.high);
    this.out = new Float32Array(ROOM);
    pose(child, m, this.out, 0, this.floor, this.b, DT);
    return this.out;
  }
}
/** the child as the player moves it, on an empty flat ground */
class Player {
  readonly me = new Me();
  readonly wish: Wish;
  constructor(public floor: (x: number, z: number) => number = flat) {
    this.me.body = new Body();
    this.me.place(0, floor(0, 0), 0, 0);
    this.wish = { x: 0, y: 0, run: false, jump: false } as Wish;
  }
  go(change?: (w: Wish) => void): Move {
    change?.(this.wish);
    const world = { floor: (x: number, z: number) => ({ y: this.floor(x, z), what: 'walk' }), push: () => false } as unknown as World;
    this.me.update(
      DT,
      this.wish,
      0,
      world,
      { cars: [] } as unknown as Traffic,
      { cars: [], all: [] } as unknown as Rides,
      () => -50,
      child.high,
      false,
    );
    return this.me.m;
  }
}

describe('steps', () => {
  it('stride warping: every foot comes down where the ground needs it, also while the speed changes', () => {
    const a = new Actor();
    let slip = 0,
      steps = 0,
      last: P3 | null = null;
    for (let i = 0; i < 480; i++) {
      // from slow to fast and back
      a.go(m => (m.speed = 1 + 2.4 * (0.5 - 0.5 * Math.cos((i / 240) * Math.PI))));
      const q = a.m.step / gait(a.m.speed, child.high).stand,
        now = joint(a.out, 12);
      if (i > 30 && q > 0.2 && q < 0.38) {
        if (last) slip = Math.max(slip, Math.hypot(now[0] - last[0], now[2] - last[2]));
        else steps++;
        last = now;
      } else last = null;
    }
    expect(steps).toBeGreaterThan(5);
    expect(slip).toBeLessThan(0.008);
  });
  it('surface normal: the sole lies on the slope', () => {
    const k = 0.25,
      a = new Actor((_x, z) => z * k);
    for (let i = 0; i < 90; i++) a.go();
    for (const i of [12, 15]) {
      const up: P3 = [row(a.out, i, 0)[1], row(a.out, i, 1)[1], row(a.out, i, 2)[1]],
        n = Math.hypot(1, k);
      // the angle between the foot and the ground
      expect(Math.acos((up[1] - up[2] * k) / n)).toBeLessThan(0.06);
    }
  });
});

describe('a jump', () => {
  it('has anticipation, hang time and a landing that the knees catch', () => {
    const p = new Player();
    for (let i = 0; i < 20; i++) p.go();
    let down = 0,
      off = -1,
      land = -1,
      top = 0,
      dip = 0,
      still = -1;
    const ys: number[] = [];
    for (let i = 0; i < 120; i++) {
      const m = p.go(w => (w.jump = i < 2));
      ys.push(m.y);
      if (off < 0 && m.y === 0) down = Math.max(down, m.crouch);
      if (off < 0 && m.y > 0) off = i;
      if (off >= 0 && land < 0 && m.y === 0) land = i;
      if (land >= 0) {
        dip = Math.max(dip, m.crouch);
        if (dip > 0.1 && m.crouch < 0.02 && still < 0) still = i;
      }
      top = Math.max(top, m.y);
    }
    // anticipation: about a seventh of a second down before the feet leave the ground
    expect(down).toBeGreaterThan(0.5);
    expect(off * DT).toBeGreaterThan(0.12);
    expect(off * DT).toBeLessThan(0.22);
    // hang time: a thrown ball is in the upper quarter of its way for half of the time; the child for longer
    const share = ys.filter(y => y > top * 0.75).length / (land - off);
    expect(share).toBeGreaterThan(0.53);
    // landing recovery: knees give way, and are straight again within half a second
    expect(dip).toBeGreaterThan(0.2);
    expect((still - land) * DT).toBeGreaterThan(0.1);
    expect((still - land) * DT).toBeLessThan(0.6);
  });
});

describe('arms and hands', () => {
  it('overlapping action: the arms swing on after the body has stopped', () => {
    const a = new Actor();
    for (let i = 0; i < 150; i++) a.go(m => (m.speed = 3));
    for (let i = 0; i < 6; i++) a.go(m => (m.speed = 0));
    let swing = 0,
      before: Float32Array = a.out;
    for (let i = 0; i < 12; i++) {
      const now = a.go();
      swing += angle(before, now, 5);
      before = now;
    }
    expect(swing).toBeGreaterThan(0.1);
    // and come to rest
    for (let i = 0; i < 150; i++) before = a.go();
    expect(angle(before, a.go(), 5)).toBeLessThan(0.004);
  });
  it('kinetic chain: a wave goes through shoulder, elbow and hand one after the other', () => {
    const a = new Actor();
    for (let i = 0; i < 60; i++) a.go();
    const half = [0, 0, 0];
    for (let i = 0; i < 60; i++) {
      a.go(m => (m.wave = 1));
      a.b.wave.forEach((s, k) => {
        if (!half[k] && s.x > 0.5) half[k] = i;
      });
    }
    expect(half[0]).toBeGreaterThan(0);
    expect(half[1]).toBeGreaterThan(half[0]!);
    expect(half[2]).toBeGreaterThan(half[1]!);
    expect(joint(a.out, 9)[1]).toBeGreaterThan(1.15);
  });
  it('hand IK: the forearm does not twist against the upper arm, wherever the hand is', () => {
    const a = new Actor();
    let low = 1;
    for (let i = 0; i < 400; i++) {
      a.go(m => (m.right = [-0.2 + 0.18 * Math.sin(i / 21), 0.95 + 0.25 * Math.sin(i / 34), 0.24 + 0.1 * Math.sin(i / 13)]));
      if (i < 40) continue;
      // the axis of the elbow is the same for both bones
      const x = [0, 1, 2].reduce((n, r) => n + row(a.out, 7, r)[0] * row(a.out, 8, r)[0], 0);
      low = Math.min(low, x);
    }
    // within an eighth of a turn
    expect(low).toBeGreaterThan(Math.SQRT1_2);
  });
  it('hand IK: the hand is exactly at the thing it holds, also when the body moves', () => {
    const a = new Actor(),
      hold: P3 = [-0.22, 0.95, 0.3];
    for (let i = 0; i < 90; i++)
      a.go(m => {
        m.right = hold;
        m.grip = 1;
        m.crouch = 0.3 * (0.5 - 0.5 * Math.cos(i / 9));
      });
    expect(dist(inHand(a.out, 1), hold)).toBeLessThan(0.01);
    // and the fingers have closed
    expect(a.out[16 * 12 + 4]!).toBeGreaterThan(0.95);
    expect(a.out[16 * 12 + 3]!).toBeLessThan(0.4);
  });
  it('hand IK: the palm turns to a bar, so that the fingers can go around it', () => {
    for (const bar of [
      [1, 0, 0],
      [0, 1, 0],
      [0.7, 0.7, 0],
    ] as P3[]) {
      const a = new Actor(),
        hold: P3 = [-0.2, 0.9, 0.3];
      for (let i = 0; i < 90; i++)
        a.go(m => {
          m.right = hold;
          m.barR = bar;
          m.grip = 1;
        });
      expect(dist(inHand(a.out, 1), hold)).toBeLessThan(0.015);
      // the fingers bend around the front of the hand: that line has to lie along the bar
      const axis: P3 = [0, 1, 2].map(r => row(a.out, 9, r)[2]) as P3,
        n = Math.hypot(...bar);
      expect(Math.abs(axis[0] * bar[0] + axis[1] * bar[1] + axis[2] * bar[2]) / n).toBeGreaterThan(0.85);
    }
  });
  it('steers a boat with the hands on the wheel or the tiller, and to the right side', () => {
    const boat = helm(BOATS.dinghy!, 0.4),
      w = boat.wheel!;
    for (const h of [boat.left!, boat.right]) expect(dist(h, w.at)).toBeCloseTo(w.r, 5);
    // to the left (that is +x): the left hand goes down, the right hand goes up
    expect(boat.left![1]).toBeLessThan(helm(BOATS.dinghy!, 0).left![1]);
    expect(boat.right[1]).toBeGreaterThan(helm(BOATS.dinghy!, 0).right[1]);
    const sail = Object.values(BOATS).find(b => b.sail)!,
      s = helm(sail, 0.4);
    expect(s.sticks.length).toBe(2);
    expect(dist(s.sticks[0]![1], s.sticks[1]![0])).toBe(0);
    expect(dist(s.sticks[1]![1], s.right)).toBeLessThan(0.12);
    // a tiller is pushed to the other side
    expect(s.sticks[0]![1][0]).toBeLessThan(helm(sail, 0).sticks[0]![1][0]);
  });
  it('motion warping: walks to the exact spot, and the hand touches when it is there', () => {
    const p = new Player();
    let touch: P3 | null = null,
      hand: P3 | null | undefined = null,
      over = false;
    p.me.play({
      x: 0.9,
      z: 1.4,
      turn: 1,
      reach: [1.3, 0.1, 1.7],
      low: true,
      touch: () => {
        touch = [p.me.m.x, 0, p.me.m.z];
        hand = p.me.m.right;
      },
      end: () => (over = true),
    });
    for (let i = 0; i < 200 && !over; i++) p.go();
    expect(over).toBe(true);
    expect(dist(touch!, [0.9, 0, 1.4])).toBeLessThan(0.005);
    expect(dist(hand!, [1.3, 0.1, 1.7])).toBeLessThan(0.05);
    expect(Math.abs(p.me.m.turn - 1)).toBeLessThan(0.03);
  });
});

describe('a change', () => {
  it('inertialization: an arm that swings goes on with its speed when a new movement begins', () => {
    // the arm is caught in the middle of its swing, when it is fastest, and shall hold something
    let worst = 0,
      n = 0;
    for (let start = 100; start < 160; start += 4) {
      const a = new Actor();
      let one = a.go(m => (m.speed = 3.2)),
        two = one;
      for (let i = 0; i < start; i++) {
        one = two;
        two = a.go();
      }
      const fast = angle(one, two, 7) / DT;
      if (fast < 3) continue;
      // the thing goes along with the child
      const hold = (q: Move): void => {
          q.right = [q.x - 0.2, 0.95, q.z + q.speed * DT + 0.35];
        },
        three = a.go(hold),
        four = a.go(hold),
        after = angle(three, four, 7) / DT;
      worst = Math.max(worst, Math.abs(after - fast) / fast);
      n++;
    }
    expect(n).toBeGreaterThan(2);
    // two pictures later it still has most of its speed
    expect(worst).toBeLessThan(0.5);
  });
});

describe('a change while the body moves', () => {
  it('inertialization: the body does not stop for a moment, on foot or in a fast car', () => {
    for (const [speed, sit] of [
      [3.2, 0],
      [5.6, 0],
      [28, 1],
    ] as const) {
      const a = new Actor();
      let z = 0,
        least = 99,
        most = 0;
      for (let i = 0; i < 160; i++) {
        a.go(m => {
          m.speed = speed;
          m.sit = sit;
          m.right = i >= 100 && i < 130 ? [m.x - 0.2, 0.95, m.z + speed * DT + 0.35] : null;
        });
        const now = joint(a.out, 0)[2],
          v = (now - z) / DT;
        z = now;
        if (i > 90) {
          least = Math.min(least, v);
          most = Math.max(most, v);
        }
      }
      expect(least, `speed ${speed}`).toBeGreaterThan(speed * 0.85);
      expect(most, `speed ${speed}`).toBeLessThan(speed * 1.15);
    }
  });
});

describe('a high fall', () => {
  it('active ragdoll: the body falls softly, the muscles come back, the child stands where it fell', () => {
    const a = new Actor(),
      me = new Me();
    me.body = a.b;
    for (let i = 0; i < 30; i++) a.go();
    me.tumble(child, [...child.joints.map((_, i) => joint(a.out, i)), [0, 1.32, 0] as P3], 0, -2, 2.2);
    expect(me.busy).toBe(true);
    let low = 9,
      i = 0,
      jump = 0,
      last = joint(a.out, 3);
    for (; i < 300 && a.b.rag; i++) {
      const at = a.b.rag.p[0]!;
      a.go(m => {
        m.x = at[0];
        m.z = at[2];
      });
      const head = joint(a.out, 3);
      low = Math.min(low, head[1]);
      jump = Math.max(jump, dist(head, last));
      last = head;
    }
    expect(i * DT).toBeLessThan(2.5);
    expect(low).toBeLessThan(0.65);
    for (let k = 0; k < 60; k++) {
      const head = joint(a.go(), 3);
      jump = Math.max(jump, dist(head, last));
      last = head;
    }
    expect(last[1]).toBeGreaterThan(0.98);
    // never faster than a real head
    expect(jump).toBeLessThan(0.13);
  });
});

describe('a thing that is a little too far away', () => {
  it('is reached by leaning forward, and the back is straight again afterwards', () => {
    const a = new Actor(),
      [s, e, w] = [child.joints[7]!, child.joints[8]!, child.joints[9]!],
      sit = (m: Move): unknown => (m.sit = m.grip = 1);
    let out = a.out;
    for (let i = 0; i < 40; i++) out = a.go(sit);
    // a little further than the whole arm with its hand
    const from = joint(out, 7),
      far: P3 = [from[0], from[1] - 0.05, from[2] + dist(s, e) + dist(e, w) + 0.1];
    for (let i = 0; i < 150; i++)
      out = a.go(m => {
        sit(m);
        m.right = far;
      });
    expect(a.b.lean).toBeGreaterThan(0.05);
    expect(dist(inHand(out, 1), far)).toBeLessThan(0.015);
    for (let i = 0; i < 90; i++) a.go(m => (m.right = null));
    expect(a.b.lean).toBeLessThan(0.01);
  });
});

/* The people are made by tools/city/humans.py. A mistake there would show as holes, stretched skin or a crash. */
describe('the file with the people', () => {
  const b = readFileSync('public/city/people/shapes.bin'),
    top = b.readUInt32LE(0),
    info = JSON.parse(b.subarray(4, 4 + top).toString()) as {
      name: string;
      high: number;
      joints: P3[];
      at: number;
      corners: number;
      faces: Record<string, [number, number][]>;
    }[];
  it('has four people who stand on the ground and are as tall as they say', () => {
    expect(info.map(i => i.name)).toEqual(['girl', 'boy', 'woman', 'man']);
    for (const i of info) {
      expect(i.joints).toHaveLength(16);
      const y = Array.from({ length: i.corners }, (_, k) => b.readInt16LE(4 + top + i.at + k * 28 + 2) / 10000);
      expect(Math.min(...y)).toBeGreaterThan(-0.02);
      expect(Math.max(...y)).toBeLessThan(i.high * 1.09);
      expect(Math.max(...y)).toBeGreaterThan(i.high * 0.97);
      // left is where x grows, and both sides are the same
      expect(i.joints[4]![0]).toBeGreaterThan(0);
      expect(i.joints[7]![0]).toBeCloseTo(-i.joints[4]![0], 2);
    }
  });
  it('has fewer faces for people who are further away, and hair for every choice', () => {
    for (const i of info) {
      for (const h of HAIR_OF[i.name as keyof typeof HAIR_OF]) expect(i.faces[h]).toHaveLength(3);
      for (const [near, mid, far] of Object.values(i.faces) as [[number, number], [number, number], [number, number]][]) {
        expect(mid[1]).toBeLessThan(near[1] * 0.5);
        expect(far[1]).toBeLessThan(mid[1] * 0.45);
        for (const [at, n] of [near, mid, far])
          for (let k = 0; k < n; k++)
            if (b.readUInt16LE(4 + top + at + k * 2) >= i.corners) throw new Error(`${i.name}: a face without a corner`);
      }
    }
  });
});

describe('the animals', () => {
  it('are not drawn right in front of the camera, where they would hide the child', () => {
    const eye = { x: 0, y: 1, z: 0 };
    expect(shown({ x: 0.9, y: 0, z: 0.3 }, eye)).toBe(false);
    expect(shown({ x: 1.9, y: 0, z: 0.3 }, eye)).toBe(true);
    expect(shown({ x: 130, y: 0, z: 0 }, eye)).toBe(false);
  });
});
