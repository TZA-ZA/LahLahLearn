/* A child who falls and then cries is hurt. The family has to know at once, not after a countdown. */
import { describe, expect, it } from 'vitest';
import { watchLetter } from '../supabase/functions/safety-alert/text';
import { AfterFall } from '../src/features/watch/after';

/** `crying` for each second after the fall; gives the seconds at which the family is told */
const told = (crying: number[], a = new AfterFall(), from = 0): number[] => {
  a.fell(from * 1000);
  return crying.flatMap((c, s) => (a.hurt((from + s) * 1000, c) ? [s] : []));
};
const later = (n: number, v: number): number[] => Array.from({ length: n }, () => v);

describe('a fall and then crying', () => {
  it('is told as soon as it is clear, once', () => {
    expect(told([0, 0.1, 0.3, 0.5, 0.7, 0.9, 1, 1, 1])).toEqual([4]);
  });
  it('is told as well when the child got up and cries a little later', () => {
    expect(told([...later(30, 0), ...later(20, 0.9)])).toEqual([30]);
  });
  it('is nothing when nobody cries, or when it was only one short sound', () => {
    expect(told(later(60, 0.4))).toEqual([]);
  });
  it('has nothing to do with crying without a fall, or long after it', () => {
    expect(new AfterFall().hurt(5000, 1)).toBe(false);
    expect(told([...later(70, 0), ...later(20, 1)])).toEqual([]);
  });
  it('counts each fall for itself', () => {
    const a = new AfterFall();
    expect(told([0, 1, 1], a)).toEqual([1]);
    expect(told([0, 1, 1], a, 300)).toEqual([1]);
  });
  it('is written down for the family in their own language', () => {
    const line = (l: 'en' | 'ms' | 'zh'): string => watchLetter('cries', undefined, l, 'Aisha').line;
    expect(line('en')).toBe('Aisha may have fallen and is crying.');
    expect(line('ms')).toContain('menangis');
    expect(line('zh')).toMatch(/哭。$/);
    expect(watchLetter('cries', undefined, 'en', 'Aisha').more[0]).toContain('999');
  });
});
