import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ABOUT, routine, ROUTINES, START, TALKS } from '../src/features/life/data';
import { countable, LOVED, setLoves } from '../src/features/lesson/units/words';
import { PAGES } from '../src/features/talk/words';
import { pictureOf } from '../src/shared/pictures';

const scene = (x: string): boolean => existsSync(`public/assets/scenes/${x}.webp`);
const thing = (x: string): boolean => existsSync(`public/assets/things/${x}.webp`);
const three = (x: readonly string[]): boolean => x.length === 3 && x.every(y => y.trim().length > 0);

describe('daily routines', () => {
  it('has a picture and three languages for every step', () => {
    for (const r of [...ROUTINES.flatMap(g => g.list), START]) {
      expect(scene(r.pic), r.pic).toBe(true);
      expect(three(r.name)).toBe(true);
      expect(r.steps.length).toBeGreaterThanOrEqual(5);
      expect(r.steps.length).toBeLessThanOrEqual(7);
      for (const s of r.steps) {
        expect(scene(s.pic), s.pic).toBe(true);
        expect(three(s.text)).toBe(true);
      }
    }
  });
  it('brushes teeth for two minutes and washes hands for twenty seconds', () => {
    const secs = (id: string): number => routine(id)!.steps.reduce((n, s) => n + (s.secs ?? 0), 0);
    expect(secs('teeth')).toBe(120);
    expect(secs('hands')).toBe(20);
  });
  it('looks right first, because Malaysia drives on the left', () => {
    expect(routine('road')!.steps.find(s => s.pic === 'lookboth')!.text[0]).toMatch(/^Look right/);
  });
});

describe('talks with Kai', () => {
  it('always has a good answer, a reason for each answer and a face', () => {
    for (const x of TALKS) {
      expect(scene(x.pic), x.pic).toBe(true);
      expect(x.turns.length).toBe(2);
      for (const t of x.turns) {
        expect(t.replies.some(r => r.ok)).toBe(true);
        expect(t.replies.some(r => !r.ok)).toBe(true);
        for (const r of t.replies) {
          expect(three(r.text) && three(r.why)).toBe(true);
          expect(existsSync(`public/assets/faces/panda-${r.mood}.webp`), r.mood).toBe(true);
        }
      }
    }
  });
});

describe('all about me', () => {
  it('has a picture for every choice', () => {
    for (const p of ABOUT) for (const [id, pic, name] of p.list) expect(thing(pic) && three(name), id).toBe(true);
  });
  it('brings what a child loves into the counting tasks', () => {
    const ids = ABOUT[0]!.list.map(x => x[0]);
    for (const id of ids) for (const pic of LOVED[id]!) expect(thing(pic), pic).toBe(true);
    setLoves(() => ['dinosaurs']);
    const seen = Array.from({ length: 200 }, countable);
    expect(seen.filter(x => x === 'dino').length).toBeGreaterThan(60);
    expect(seen.filter(x => x !== 'dino').length).toBeGreaterThan(60);
    setLoves(() => []);
    expect(Array.from({ length: 100 }, countable)).not.toContain('dino');
  });
});

describe('the talking board', () => {
  it('has twelve words on every page, each once, with a picture', () => {
    const all = PAGES.flatMap(p => p.words.map(w => w[0]));
    expect(new Set(all).size).toBe(all.length);
    for (const p of PAGES) {
      expect(p.words.length).toBe(12);
      for (const [id, pic, text] of [...p.words, [p.id, p.pic, p.name] as const]) {
        expect(three(text), id).toBe(true);
        expect(/^\w+\//.test(pic) ? existsSync(`public/assets/${pic}.webp`) : !!pictureOf(pic), id + ' ' + pic).toBe(true);
      }
    }
  });
});
