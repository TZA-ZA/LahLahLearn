import { beforeEach, expect, it } from 'vitest';
import { todayStr } from '../src/app/core/dom.js';
import { set_G } from '../src/app/core/state.js';
import { curNext, curToday } from '../src/app/learn/course-state.js';

const course = (done: string[], mark: Record<string, [number, number, string]>) => {
  set_G({ cur: { lv: 0, done: Object.fromEntries(done.map(d => [d, true])), best: {}, grad: false, mark } });
};
beforeEach(() => localStorage.clear());

it('the home page ticks the lesson of today and nothing else', () => {
  course(['s-colshape'], { 's-colshape': [5, 5, '2020-01-01'] });
  expect(curToday()).toBeNull();
  expect((curNext() as { id: string }).id).not.toBe('s-colshape');
  course(['s-colshape', 's-count'], { 's-colshape': [5, 5, todayStr()], 's-count': [4, 5, todayStr()] });
  expect((curToday() as unknown as { id: string }).id).toBe('s-count');
});
