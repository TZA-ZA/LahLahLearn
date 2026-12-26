/* Following one child while other people walk through the picture. The bodies are made up, like in body.test.ts. */
import { describe, expect, it } from 'vitest';
import { Follow } from '../src/features/watch/bodies';
import { BodyWatch, type Danger } from '../src/features/watch/body';
import { type Camera, chair, dice, floor, lie, see, type Shape, stand } from './sim/child';

const CAM: Camera = { high: 0.9, far: 2.8, tilt: 8, aspect: 4 / 3, tall: 1.1, shake: 0.003, table: 0, fov: 54 };
interface Person {
  /** metres */
  tall: number;
  /** where and how they are at this moment, or null when they are not there */
  at: (t: number) => Shape | null;
}
/** What the body reader gives: everybody who is not behind somebody else, in any order. */
function room(people: Person[], seconds: number, rate = 10) {
  const r = dice(7),
    follow = new Follow(),
    body = new BodyWatch(),
    said: Danger[] = [],
    who: (number | null)[] = [];
  for (let k = 0; k < seconds * rate; k++) {
    const t = 1000 + (k * 1000) / rate,
      now = people.map((p, i) => ({ i, tall: p.tall, s: p.at(k / rate) })),
      seen = now
        .filter(
          a => a.s && !now.some(b => b !== a && b.s && b.s.hips[2] > a.s!.hips[2] + 0.25 && Math.abs(b.s.hips[0] - a.s!.hips[0]) < 0.3),
        )
        .map(a => ({ i: a.i, f: see(a.s!, { ...CAM, tall: a.tall }, t, r) }))
        .filter(a => a.f.dots);
    if (r() < 0.5) seen.reverse();
    const { i, other } = follow.next(
        seen.map(a => a.f.dots!),
        t,
      ),
      f = seen[i]?.f,
      x = body.step({ t, dots: f?.dots ?? null, world: f?.world ?? null, aspect: CAM.aspect, other, stir: 0.05 });
    who.push(seen[i]?.i ?? null);
    if (x.danger) said.push(x.danger);
  }
  return { said, who };
}
const wiggle = (s: Shape, t: number): Shape => ({
  ...s,
  upper: [
    [s.upper[0][0] + Math.sin(t * 3) * 0.4, s.upper[0][1], s.upper[0][2] + Math.cos(t * 2) * 0.3],
    [s.upper[1][0], s.upper[1][1], s.upper[1][2] + Math.sin(t * 3.4) * 0.4],
  ],
});
const walk =
  (from: number, to: number, start: number, z: number, speed = 0.8) =>
  (t: number): Shape | null => {
    const x = from + Math.sign(to - from) * speed * (t - start);
    return t < start || Math.abs(x - from) > Math.abs(to - from) ? null : stand(x, z);
  };

describe('following one child', () => {
  it('stays with the child when a grown-up walks past in front', () => {
    for (const s of [floor(0.1), lie(0, 0, [1, 0, 0], true), chair(-0.1)]) {
      const x = room(
        [
          { tall: 1.1, at: t => wiggle(s, t) },
          { tall: 1.7, at: walk(-1.6, 1.6, 4, 0.7) },
        ],
        16,
      );
      expect(x.said).toEqual([]);
      expect(x.who.filter(w => w === 1).length).toBe(0);
      expect(x.who.slice(-20).every(w => w === 0)).toBe(true);
    }
  });
  it('takes the child and not the parent who puts up the tablet and leaves', () => {
    const x = room(
      [
        { tall: 1.7, at: t => (t < 5 ? stand(-0.5, 0.5) : walk(-0.5, -2, 5, 0.5)(t)) },
        { tall: 1.1, at: t => wiggle(floor(0.4), t) },
      ],
      16,
    );
    expect(x.said).toEqual([]);
    expect(x.who.slice(20).every(w => w === 1)).toBe(true);
  });
  it('changes to the child when only the parent was there before', () => {
    const x = room(
      [
        { tall: 1.7, at: t => (t < 4 ? stand(0, 0.4) : walk(0, -2, 4, 0.4)(t)) },
        { tall: 1.1, at: t => (t < 8 ? null : wiggle(lie(0.2, 0, [1, 0, 0]), t)) },
      ],
      20,
    );
    // the parent stood, the child lies: that is no fall
    expect(x.said).toEqual([]);
    expect(x.who.slice(-60).every(w => w === 1)).toBe(true);
  });
  it('still notices when the child falls next to a grown-up', () => {
    const l = lie(0.4, 0, [1, 0, 0.2]);
    const x = room(
      [
        {
          tall: 1.1,
          at: t => (t < 5 ? wiggle(stand(0.3), t) : t < 5.5 ? { ...stand(0.35), hips: [0.35, 0.3, 0], back: [0.7, 0.7, 0] } : l),
        },
        { tall: 1.7, at: () => chair(-0.7, 0) },
      ],
      14,
    );
    expect(x.said).toEqual(['fall']);
  });
});
