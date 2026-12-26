import { afterEach, expect, it } from 'vitest';
import { confirmLogout } from '../src/app/account/log-out.js';
import { modal } from '../src/app/core/modal.js';
import { teardowns } from '../src/app/core/routes.js';
import { RW, rwShow } from '../src/app/rewards/treasures.js';
import { coverPage, holdPage, wear } from '../src/features/kit/layers';
import { show } from '../src/features/signs/SignsPage';
import { openCheck } from '../src/features/watch/CameraCheck';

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

it('the bar stays away when one lesson follows another, although the first page is taken down later', () => {
  const has = () => document.documentElement.classList.contains('fx-busy'),
    first = wear('fx-busy'),
    second = wear('fx-busy');
  first();
  expect(has()).toBe(true);
  second();
  second();
  expect(has()).toBe(false);
});

// jsdom plays no films
HTMLMediaElement.prototype.play = async () => undefined;
it.each([
  ['the window with a hand sign', () => show('L-a')],
  ['the camera check', () => openCheck()],
  ['the question before logging out', () => confirmLogout()],
  ['the window with a treasure', () => rwShow([RW[0]])],
  ['a note over the page', () => modal('<p>Hello</p>')],
])('%s closes when the child goes to another page', async (_, open) => {
  document.body.innerHTML = '<div id="overlay"></div>';
  open();
  expect(document.querySelector('[aria-modal="true"]')).not.toBeNull();
  // what the app does on every change of page
  for (const f of teardowns as (() => void)[]) f();
  await new Promise(r => setTimeout(r));
  expect(document.querySelector('[aria-modal="true"]')).toBeNull();
});
