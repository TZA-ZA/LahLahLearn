import { describe, expect, it } from 'vitest';
import { fit } from '../src/features/pairs/PairsPage';
import {
  big,
  colours,
  count,
  type Level,
  odd,
  opposites,
  order,
  PAIRS,
  shadows,
  solids,
  sounds,
  spell,
} from '../src/features/play3d/rounds';
import { thing } from '../src/features/lesson/units/words';

const LEVELS: Level[] = [1, 2, 3, 4];
const many = (f: (lv: Level) => void): void => LEVELS.forEach(lv => Array.from({ length: 150 }, () => f(lv)));
const unique = (l: readonly unknown[]): void => expect(new Set(l).size).toBe(l.length);

describe('the small 3D games', () => {
  it('counts: the right number is among three different answers', () =>
    many(lv => {
      const r = count(lv, '2');
      expect(r.n).not.toBe(2);
      expect(r.answers).toHaveLength(3);
      expect(r.answers).toContain(r.n);
      unique(r.answers);
      expect(Math.min(...r.answers)).toBeGreaterThan(0);
    }));
  it('sizes: exactly one thing is the biggest or the smallest', () =>
    many(lv => {
      const r = big(lv, 'tree');
      unique(r.sizes);
      expect(r.sizes[r.right]).toBe(r.big ? Math.max(...r.sizes) : Math.min(...r.sizes));
      expect(r.what).not.toBe('tree');
    }));
  it('order: numbers follow each other', () => many(lv => order(lv).forEach((n, i, l) => i && expect(n - l[i - 1]!).toBe(1))));
  it('shapes, colours and shadows have one right answer and no doubles', () =>
    many(lv => {
      for (const r of [solids(lv, 'cube'), colours(lv, 'red'), shadows(lv, 'car')]) {
        unique(r.list);
        expect(r.list).toContain(r.right);
        expect(r.list.length).toBeGreaterThanOrEqual(2);
      }
    }));
  it('spelling uses the letters a to z and always has every letter it needs', () => {
    for (const lang of ['en', 'ms', 'zh'] as const)
      many(lv => {
        const r = spell(lv, lang, 'cat'),
          left = [...r.letters];
        expect(r.id).not.toBe('cat');
        expect(r.word).toMatch(/^[a-z]{3,6}$/);
        for (const c of r.word) {
          const i = left.indexOf(c);
          expect(i).toBeGreaterThanOrEqual(0);
          left.splice(i, 1);
        }
        expect(left.length).toBe(lv >= 3 ? 1 : 0);
      });
  });
  it('sounds: only one picture starts with the letter', () => {
    for (const lang of ['en', 'ms', 'zh'] as const)
      many(lv => {
        const r = sounds(lv, lang, 'ball'),
          first = r.list.map(id => thing(id).name[lang === 'ms' ? 1 : 0][0]!.toLowerCase());
        expect(first.filter(c => c === r.letter)).toHaveLength(1);
        expect(r.list).toContain(r.right);
      });
  });
  it('opposites: the answer belongs to the question and the others do not', () =>
    many(lv => {
      const r = opposites(lv, 'hot'),
        pair = PAIRS.find(p => p.includes(r.from))!;
      expect(pair).toContain(r.right);
      expect(r.answers).toContain(r.right);
      expect(r.answers).not.toContain(r.from);
      unique(r.answers);
    }));
  it('odd one out: all the others are the same', () =>
    many(lv => {
      const r = odd(lv);
      if (r.how === 'kind') {
        const k = r.list.map(id => thing(id).kind);
        expect(new Set(k.filter((_, i) => i !== r.right)).size).toBe(1);
        expect(k.filter(x => x === k[r.right])).toHaveLength(1);
        return;
      }
      const list = r.list as (string | number)[];
      expect(new Set(list.filter((_, i) => i !== r.right)).size).toBe(1);
      expect(list.filter(x => x === list[r.right])).toHaveLength(1);
    }));
});

describe('memory cards', () => {
  it('always fit into the room they have', () => {
    for (const n of [4, 6, 8, 12, 16])
      for (const [w, h] of [
        [288, 370],
        [343, 556],
        [708, 272],
        [736, 890],
        [1248, 724],
        [1888, 860],
      ] as const) {
        const { cols, size } = fit(n, w, h, 10),
          rows = Math.ceil(n / cols);
        expect(cols * size + (cols - 1) * 10).toBeLessThanOrEqual(w);
        expect(rows * size + (rows - 1) * 10).toBeLessThanOrEqual(h);
        expect(size).toBeGreaterThan(54);
      }
  });
});
