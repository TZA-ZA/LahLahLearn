/* "Where does it hurt?" The child taps a part of the body, the device says it, and the family can be told. */
import { createElement } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

const sent: string[] = [],
  said: string[] = [];
let outcome = 'sent';
vi.mock('../src/features/hurt/family', () => ({
  family: { tell: async (kind: string, detail = '') => (sent.push(`${kind} ${detail}`.trim()), outcome) },
}));
vi.mock('../src/app/voice/say.js', () => ({ allowSay: () => undefined, say: (x: string) => (said.push(x), true) }));
const { SPOTS, WhereHurts } = await import('../src/features/hurt/WhereHurts');

let root: ReturnType<typeof createRoot> | null = null;
function open(): HTMLElement {
  const box = document.createElement('div');
  document.body.append(box);
  root = createRoot(box);
  flushSync(() => root!.render(createElement(WhereHurts)));
  return box;
}
const button = (box: HTMLElement, name: string): HTMLButtonElement =>
  [...box.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') ?? b.textContent) === name)!;
const press = async (b: HTMLButtonElement) => {
  flushSync(() => b.click());
  await new Promise(r => setTimeout(r));
};
afterEach(() => {
  root?.unmount();
  document.body.innerHTML = '';
  sent.length = said.length = 0;
  outcome = 'sent';
});

describe('where does it hurt', () => {
  it('has a place and a sentence in three languages for every part', () => {
    expect(SPOTS.map(s => s.part).sort()).toEqual(['', 'arm', 'back', 'chest', 'ear', 'eye', 'head', 'leg', 'throat', 'tooth', 'tummy']);
    for (const s of SPOTS) {
      expect(s.say).toHaveLength(3);
      expect(s.say[2]).toMatch(/\p{Script=Han}/u);
    }
  });
  it('says the part that was tapped, and tells nobody yet', async () => {
    const box = open();
    await press(button(box, 'My tummy hurts.'));
    expect(said).toEqual(['My tummy hurts.']);
    expect(box.querySelector('[aria-live]')!.textContent).toContain('My tummy hurts.');
    expect(sent).toEqual([]);
  });
  it('tells the family when the child wants it', async () => {
    const box = open();
    await press(button(box, 'My ear hurts.'));
    await press(button(box, 'Tell my family'));
    expect(sent).toEqual(['pain ear']);
    expect(box.textContent).toContain('I have told your family.');
    expect(button(box, 'Tell my family')).toBeUndefined();
  });
  it('is honest without internet, and lets the child choose another part', async () => {
    outcome = 'later';
    const box = open();
    await press(button(box, 'My head hurts.'));
    await press(button(box, 'Tell my family'));
    expect(box.textContent).toContain('I will tell your family when the internet is back.');
    await press(button(box, 'My back hurts.'));
    await press(button(box, 'Tell my family'));
    expect(sent).toEqual(['pain head', 'pain back']);
  });
});
