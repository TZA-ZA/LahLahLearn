import { describe, expect, it } from 'vitest';
import { THINGS } from '../src/features/lesson/units/words';
import { quest } from '../src/features/quest/rounds';

describe('Lantern Quest', () => {
  it('always offers the right answer once, in every language and at every level', () => {
    for (const lang of ['en', 'ms', 'zh'] as const)
      for (const lv of [1, 2, 3, 4] as const)
        for (let i = 0; i < 60; i++) {
          const list = quest(() => lv, lang);
          expect(list.map(r => r.k)).toEqual(['flies', 'letter', 'path', 'lamp', 'breath']);
          for (const r of list) {
            if (r.k === 'breath') continue;
            const answers: (string | number)[] = r.answers,
              right = r.k === 'flies' ? r.n : r.right;
            expect(new Set(answers).size).toBe(answers.length);
            expect(answers).toContain(right);
            expect(answers.length).toBeGreaterThanOrEqual(3);
          }
        }
  });
  it('asks for the first letter of the word the child sees', () => {
    for (let i = 0; i < 200; i++) {
      const r = quest(() => 2, i % 2 ? 'ms' : 'en')[1]!;
      if (r.k !== 'letter') throw new Error('not a letter');
      expect(r.word[0]!.toUpperCase()).toBe(r.right);
      expect(THINGS.find(x => x.id === r.id)!.name[i % 2 ? 1 : 0]).toBe(r.word);
    }
  });
  it('continues the path the way it began', () => {
    for (let i = 0; i < 200; i++) {
      const r = quest(() => ((i % 4) + 1) as 1 | 2 | 3 | 4, 'en')[2]!;
      if (r.k !== 'path') throw new Error('not a path');
      const all = [...r.seen, r.right],
        half = all.length / 2;
      expect(all.slice(0, half)).toEqual(all.slice(half));
    }
  });
});
