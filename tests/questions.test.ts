import { describe, expect, it } from 'vitest';
import { isNickname, type Level, makeSet, mark, nickname, type Question, THINGS, TOPICS } from '../src/features/questions';
import { parts } from '../src/features/questions/QuestionView';

const LEVELS: Level[] = [1, 2, 3];
const every = (f: (set: Question[], where: string) => void) => {
  for (const topic of TOPICS)
    for (const level of LEVELS) for (let seed = 1; seed <= 150; seed++) f(makeSet(seed, topic, level), `${topic} ${level} ${seed}`);
};
const label = (o: Question['options'][number]) => String(o.n ?? '') + (o.pic ?? '') + (o.text ?? '');

describe('the question maker', () => {
  it('always makes ten questions with one right answer and no doubles among the answers', () => {
    every((set, where) => {
      expect(set, where).toHaveLength(10);
      for (const q of set) {
        expect(q.options.length, where + q.ask).toBeGreaterThanOrEqual(2);
        expect(q.answer, where + q.ask).toBeGreaterThanOrEqual(0);
        expect(q.answer, where + q.ask).toBeLessThan(q.options.length);
        expect(new Set(q.options.map(label)).size, where + q.ask).toBe(q.options.length);
      }
    });
  });

  it('is the same for everyone with the same seed, and different for another seed', () => {
    expect(makeSet(77, 'mix', 2)).toEqual(makeSet(77, 'mix', 2));
    expect(JSON.stringify(makeSet(77, 'mix', 2))).not.toBe(JSON.stringify(makeSet(78, 'mix', 2)));
  });

  it('keeps the two parts of a sum apart, and they add up to the answer', () => {
    expect(parts(['a', 'a', '+', 'a'])).toEqual([
      [
        { e: 'a', i: 0 },
        { e: 'a', i: 1 },
      ],
      [{ e: 'a', i: 3 }],
    ]);
    let sums = 0;
    every((set, where) => {
      for (const q of set) {
        if (!q.show?.includes('+')) continue;
        sums++;
        const both = parts(q.show);
        expect(both, where).toHaveLength(2);
        expect(both[0]!.length + both[1]!.length, where).toBe(q.options[q.answer]!.n);
      }
    });
    expect(sums).toBeGreaterThan(100);
  });

  it('never repeats a question inside a set', () => {
    every((set, where) => {
      const keys = set.map(q => JSON.stringify([q.ask, q.vars, q.show, q.line, q.options.map(label).sort()]));
      expect(new Set(keys).size, where).toBe(keys.length);
    });
  });

  it('works out numbers correctly', () => {
    every((set, where) => {
      for (const q of set) {
        const right = q.options[q.answer]!.n;
        if (q.kind === 'count') expect(right, where).toBe(q.show!.length);
        if (q.kind === 'sum' && q.show) expect(right, where).toBe(q.show.filter(x => x !== '+').length);
        if (q.kind === 'sum' && q.line) expect(right, where).toBe(Number(q.line[0]) + Number(q.line[2]));
        if (q.kind === 'minus') expect(right, where).toBe(Number(q.line![0]) - Number(q.line![2]));
        if (q.kind === 'next') expect(right, where).toBe(2 * Number(q.line![2]) - Number(q.line![1]));
        if (q.kind === 'more') expect(right, where).toBe((q.ask.includes('biggest') ? Math.max : Math.min)(...q.options.map(o => o.n!)));
      }
    });
  });

  it('continues patterns the way they started', () => {
    every((set, where) => {
      for (const q of set.filter(x => x.kind === 'pattern')) {
        const row = [...q.show!.slice(0, -1), q.options[q.answer]!.pic!];
        const fits = [2, 3, 4].some(n => row.length > n && row.every((p, i) => i < n || p === row[i - n]));
        expect(fits, where + row.join('')).toBe(true);
      }
    });
  });

  it('has only one answer that fits when it asks about animals', () => {
    const legs4 = ['frog', 'turtle'];
    every((set, where) => {
      for (const q of set.filter(x => x.kind === 'who')) {
        const wrong = q.options.filter((_, i) => i !== q.answer).map(o => THINGS[o.pic!]!);
        if (q.ask.includes('four legs'))
          expect(
            wrong.some(x => legs4.includes(x.w) || x.is?.includes('legs4')),
            where,
          ).toBe(false);
        if (q.ask.includes('fly'))
          expect(
            wrong.some(x => x.is?.includes('fly')),
            where,
          ).toBe(false);
      }
    });
  });

  it('counts first tries only, and ignores nonsense', () => {
    const set = makeSet(5, 'numbers', 1);
    expect(
      mark(
        set,
        set.map(q => q.answer),
      ),
    ).toBe(10);
    expect(mark(set, [])).toBe(0);
    expect(mark(set, ['0', null, {}, 99, -1])).toBe(0);
  });

  it('only lets safe nicknames through', () => {
    for (let i = 0; i < 50; i++) expect(isNickname(nickname())).toBe(true);
    for (const bad of ['Aisha Test', 'Happy', 'Happy Tiger 0123456789', '', null, 5, 'happy tiger']) expect(isNickname(bad)).toBe(false);
  });
});
