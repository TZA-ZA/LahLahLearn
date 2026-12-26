import { expect, test } from 'vitest';
import { normG } from '../src/app/core/progress.js';
import { SKN } from '../src/app/core/state.js';

test('progress saved before a skill existed gets a starting value for it and keeps the rest', () => {
  const g = normG({ mastery: { read: 60, num: 15 } });
  expect(Object.keys(SKN).filter(k => !Number.isFinite(g.mastery[k]))).toEqual([]);
  expect([g.mastery.read, g.mastery.num]).toEqual([60, 15]);
});
