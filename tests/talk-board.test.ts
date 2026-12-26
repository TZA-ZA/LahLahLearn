/* The talking board: a child taps pictures and the device says them, in the language of the app. */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { R, teardowns } from '../src/app/core/routes.js';
import { set_G, set_P } from '../src/app/core/state.js';
import { init as readLang, loadLists, tr } from '../src/app/i18n/translate.js';

const said: string[] = [];
vi.mock('../src/app/voice/say.js', async old => ({
  ...(await old<object>()),
  allowSay: () => undefined,
  say: (x: string) => (said.push(x), true),
}));
vi.mock('../src/app/core/progress.js', async old => ({ ...(await old<object>()), save: () => undefined }));
const { CTX, W, init } = await import('../src/app/play/talk.js'),
  { newG } = await import('../src/app/core/progress.js');

const tap = (id: string) => document.querySelector<HTMLButtonElement>(`[data-w="${id}"]`)!.click();
const speak = (lang: string) => {
  localStorage.setItem('ll.lang', lang);
  readLang();
};
const sayIt = () => document.querySelector<HTMLButtonElement>('#sp')!.click();

beforeAll(async () => {
  await loadLists();
  speak('en');
  init();
});
beforeEach(() => {
  set_P({ name: 'Mei', interests: [], prefs: {} });
  set_G(newG({}));
  document.body.innerHTML = '<main id="main"><section id="page"></section></main><div id="overlay"></div><div id="toast"></div>';
  (R as Record<string, () => void>).talk!();
  // the place on top changes with the time of day
  for (const b of ['[data-p="Kitchen"]', '#cl']) document.querySelector<HTMLButtonElement>(b)!.click();
  said.length = 0;
});
afterEach(() => speak('en'));

describe('the talking board', () => {
  it('has Malay and Chinese for every picture and every place', () => {
    const words = [...Object.values(W).map(w => w[1]!), ...Object.keys(CTX)];
    expect(words.filter(w => tr(w, 'ms') === w || tr(w, 'zh') === w)).toEqual([]);
  });
  it('says what the child tapped', () => {
    tap('want');
    tap('water');
    sayIt();
    expect(said).toEqual(['I want water']);
  });
  it('says it in the language of the app', () => {
    speak('ms');
    tap('want');
    tap('water');
    sayIt();
    speak('zh');
    sayIt();
    expect(said).toEqual(['Saya mahu air', '我想喝水']);
    // a sentence that nobody has written down is put together from its words
    tap('sad');
    sayIt();
    expect(said.at(-1)).toMatch(/^我想要.*水.*难过/);
  });
  it('takes the big sentence away when the child goes to another page', () => {
    tap('want');
    document.querySelector<HTMLButtonElement>('#sh')!.click();
    expect(document.querySelector('#overlay')!.textContent).toContain('I want');
    for (const f of teardowns as (() => void)[]) f();
    expect(document.querySelector('#overlay')!.textContent).toBe('');
  });
  it('has a button that empties the strip, and does not call it "distinct"', () => {
    const name = () => document.querySelector('#cl')!.textContent;
    expect(name()).toBe('Clear');
    speak('zh');
    tap('want');
    expect(name()).toBe('全部清除');
    speak('ms');
    tap('want');
    expect(name()).toBe('Padam semua');
  });
  it('asks where it hurts, and the family can be told from there', async () => {
    tap('hurts');
    await vi.waitFor(() => expect(document.querySelector('[role="dialog"] h2')?.textContent).toBe('Where does it hurt?'));
    expect(document.querySelector('#strip')!.textContent).toContain('it hurts');
  });
});
