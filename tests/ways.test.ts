import { describe, expect, it } from 'vitest';
import { between } from '../src/features/meadow/trees';
import { along, type Pt, startAt, wayTo } from '../src/features/meadow/ways';
import { angleOf, PLACES } from '../src/features/meadow/world';

/** the six places in the middle stand on a ring of 21 */
const INNER = Array.from({ length: 6 }, (_, i) => ({
  x: Math.cos((i / 6) * 6.2832 - Math.PI / 2) * 21,
  z: Math.sin((i / 6) * 6.2832 - Math.PI / 2) * 21,
}));
const front = (p: Pt): Pt => ({ x: (p.x * 16.6) / 21, z: (p.z * 16.6) / 21 });
const OUTER = Array.from({ length: 8 }, (_, k) => ({ x: Math.cos(angleOf(k)) * (PLACES - 6), z: Math.sin(angleOf(k)) * (PLACES - 6) }));

describe('walking by itself', () => {
  const spots = [{ x: 0, z: 5.5 }, ...INNER.map(front), ...OUTER, { x: 0, z: 50.3 }, { x: 51, z: 0 }];
  it('gets everywhere from everywhere without walking through a place or the big tree', () => {
    for (const a of spots)
      for (const b of spots) {
        const way = wayTo(a, b);
        expect(way[way.length - 1]).toEqual(b);
        let at = a,
          long = 0;
        for (const p of way) {
          const d = Math.hypot(p.x - at.x, p.z - at.z);
          long += d;
          for (let u = 0; u <= 1; u += 0.05) {
            const x = at.x + (p.x - at.x) * u,
              z = at.z + (p.z - at.z) * u;
            expect(Math.hypot(x, z), 'the big tree').toBeGreaterThan(2.5);
            for (const l of INNER) expect(Math.hypot(x - l.x, z - l.z), JSON.stringify([a, b, l])).toBeGreaterThan(2.6);
          }
          at = p;
        }
        expect(long).toBeLessThan(230);
      }
  });
  it('puts lights at even steps', () => {
    const from = { x: 0, z: 5.5 },
      list = along(from, wayTo(from, OUTER[2]!), 1.9, 9);
    expect(list).toHaveLength(9);
    list.reduce((a, b) => (expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(1.95), b), from as Pt);
  });
  it('starts with the next place straight ahead and the big tree out of the way', () => {
    for (const to of INNER.map(front)) {
      const s = startAt(to),
        d = Math.hypot(to.x - s.x, to.z - s.z),
        ahead = { x: -Math.sin(s.yaw), z: -Math.cos(s.yaw) };
      expect((ahead.x * (to.x - s.x) + ahead.z * (to.z - s.z)) / d).toBeCloseTo(1, 3);
      const eye = { x: s.x - ahead.x * 14, y: 9, z: s.z - ahead.z * 14 };
      expect(between({ x: 0, z: 0, r: 2.3, top: 6.7 }, { x: s.x, y: 0, z: s.z } as never, eye as never)).toBe(false);
    }
  });
});
