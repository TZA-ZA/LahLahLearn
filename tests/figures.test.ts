import { describe, expect, it } from 'vitest';
import { figures, key, round } from '../src/features/care/figures';

const today = new Date(2026, 11, 25, 9);
const c = {
  mins: { '2026-12-25': 600, '2026-12-24': 90, '2026-12-19': 300, '2026-12-18': 60, '2026-11-30': 1200, '2025-12-31': 600 },
  dl: { '2026-12-25': 2, '2026-12-01': 1 },
  ds: { '2026-12-25': 14 },
};
describe('the numbers in the Care Circle', () => {
  it('puts seven days into seven bars and compares with the seven before', () => {
    const f = figures(c, 'min', '7', today);
    expect(f.bars.map(b => b.n)).toEqual([5, 0, 0, 0, 0, 2, 10]);
    expect(key(f.bars[0]!.from)).toBe('2026-12-19');
    expect([f.sum, f.before, f.days, f.of]).toEqual([17, 1, 3, 7]);
  });
  it('shows three months week by week and a year month by month', () => {
    const q = figures(c, 'min', '91', today);
    expect(q.bars).toHaveLength(13);
    expect(key(q.bars[12]!.to)).toBe('2026-12-25');
    expect(q.of).toBe(91);
    const y = figures(c, 'min', '12', today);
    expect(y.bars).toHaveLength(12);
    expect(key(y.bars[0]!.from)).toBe('2026-01-01');
    expect(y.bars.at(-1)!.n).toBe(18);
    expect(y.before).toBe(10);
  });
  it('counts lessons and stars, and copes with a child who has none', () => {
    expect(figures(c, 'les', '30', today).sum).toBe(3);
    expect(figures(c, 'star', '30', today).bars.at(-1)!.n).toBe(14);
    expect(figures({ mins: {} }, 'star', '30', today)).toMatchObject({ sum: 0, before: 0, days: 0, of: 30 });
  });
  it('ends the scale at a round number', () => {
    expect([1, 3, 7, 12, 34, 61, 230].map(round)).toEqual([1, 5, 10, 20, 50, 100, 500]);
  });
});
