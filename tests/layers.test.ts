import { afterEach, expect, it } from 'vitest';
import { coverPage, holdPage } from '../src/features/kit/layers';

const locked = () => document.documentElement.classList.contains('fx-lock');
afterEach(() => (document.body.innerHTML = ''));

it('the page scrolls again only when the last layer has gone', () => {
  const lesson = holdPage(),
    calm = holdPage();
  calm();
  calm();
  expect(locked()).toBe(true);
  lesson();
  expect(locked()).toBe(false);
});

it('what lies under a whole-screen page cannot be reached until it goes', () => {
  document.body.innerHTML = '<header class="top"></header><main id="main"></main><nav id="dock"></nav>';
  const main = document.querySelector<HTMLElement>('#main')!,
    one = coverPage(),
    two = coverPage();
  one();
  expect(main.inert).toBe(true);
  two();
  expect(main.inert).toBe(false);
});
