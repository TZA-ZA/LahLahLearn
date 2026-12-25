import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import dictionary from '../src/app/i18n/dictionary.json';
import more from '../src/app/i18n/more.json';
import { CURR } from '../src/app/learn/curriculum.js';
import { numberWord, spoken } from '../src/features/lesson/numbers';
import type { Look, Opt, Task, Txt, Unit } from '../src/features/lesson/types';
import { BLOOM } from '../src/features/lesson/units/bloom';
import { SEED } from '../src/features/lesson/units/seed';
import { SPROUT } from '../src/features/lesson/units/sprout';
import { THINGS } from '../src/features/lesson/units/words';
import { PIC } from '../src/features/rooms/pictures';

const classes: [string, Unit[]][] = [
  ['seed', SEED],
  ['sprout', SPROUT],
  ['bloom', BLOOM],
];
const all = classes.flatMap(c => c[1]);
const files = (dir: string) => new Set(readdirSync('public/' + dir));
const things = files('assets/things'),
  scenes = files('assets/scenes'),
  faces = files('assets/faces'),
  rooms = files('assets/rooms');
/* films are made in the studio; the list of stories says which ones there will be */
const story = await import('../src/features/stories/data');
const films = new Set(story.STORIES.flatMap(s => s.pages.map(p => p.film)));

const texts: Txt[] = [];
const text = (x: Txt | undefined, where: string) => {
  if (x === undefined) return;
  texts.push(x);
  const list = typeof x === 'string' ? [x] : x;
  if (typeof x !== 'string') expect(list, where).toHaveLength(3);
  for (const s of list) {
    expect(s.trim(), where).not.toBe('');
    expect(s, where).not.toMatch(/[{}]|undefined|NaN/);
  }
};
const look = (o: Look | undefined, where: string) => {
  if (!o) return;
  if (o.pic === 'row') for (const p of (o.text as string).split(' ')) expect(things.has(p + '.webp'), `${where}: ${p}`).toBe(true);
  else if (o.pic) expect(things.has(o.pic + '.webp'), `${where}: ${o.pic}`).toBe(true);
  if (o.scene) expect(scenes.has(o.scene + '.webp'), `${where}: ${o.scene}`).toBe(true);
  if (o.face) expect(faces.has(o.face + '.webp'), `${where}: ${o.face}`).toBe(true);
  if (o.film) expect(films.has(o.film), `${where}: ${o.film}`).toBe(true);
  text(o.text, where);
};
const face = (o: Opt): string => JSON.stringify([o.pic, o.n, o.scene, o.film, o.face, o.col, o.shape, o.text, o.size]);
const apart = (list: Opt[], where: string) =>
  expect(new Set(list.map(face)).size, where + ' has two answers that look the same').toBe(list.length);

function check(x: Task, where: string) {
  text(x.q, where);
  text(x.hint, where);
  look(x.show, where);
  const opts = (list: Opt[]) => {
    list.forEach(o => {
      look(o, where);
      text(o.say, where);
    });
    apart(list, where);
  };
  switch (x.k) {
    case 'pick': {
      expect(x.opts.length, where).toBeGreaterThan(1);
      opts(x.opts);
      const sum = /^(\d+) ([+−]) (\d+) = \?$/.exec(typeof x.q === 'string' ? x.q : x.q[0]);
      if (sum) expect(+(x.opts[0]!.text as string), where).toBe(sum[2] === '+' ? +sum[1]! + +sum[3]! : +sum[1]! - +sum[3]!);
      break;
    }
    case 'count':
      expect(x.n, where).toBeGreaterThan(0);
      expect(things.has(x.pic + '.webp'), where).toBe(true);
      break;
    case 'give':
      expect(x.of, where).toBeGreaterThanOrEqual(x.n);
      break;
    case 'add':
      expect(Math.min(x.a, x.b), where).toBeGreaterThan(0);
      break;
    case 'take':
      expect(x.n - x.out, where).toBeGreaterThan(0);
      break;
    case 'sort':
      opts(x.bins);
      x.items.forEach(i => {
        look(i.o, where);
        expect(x.bins[i.in], where).toBeDefined();
      });
      expect(new Set(x.items.map(i => i.in)).size, where + ' uses every box').toBe(x.bins.length);
      break;
    case 'match':
      opts(x.pairs.map(p => p[0]));
      opts(x.pairs.map(p => p[1]));
      break;
    case 'order':
      expect(x.items.length, where).toBeGreaterThan(2);
      opts(x.items);
      break;
    case 'build':
      expect(x.parts.length, where).toBeGreaterThan(1);
      break;
    case 'pay':
      expect(x.sen % 10, where).toBe(0);
      break;
    case 'clock':
      expect(x.h, where).toBeGreaterThan(0);
      expect(x.h, where).toBeLessThan(13);
      break;
    case 'find':
      expect(x.items.some(i => i.ok) && x.items.some(i => !i.ok), where).toBe(true);
      break;
    case 'trace':
      expect(x.ch, where).toMatch(/^[A-Z]$/i);
  }
}

describe('lessons', () => {
  it('are the same lessons the rest of the app knows', () => {
    for (const [i, [id, units]] of classes.entries()) {
      const old = (CURR as { id: string; units: { id: string; n: string }[] }[])[i]!;
      expect(old.id).toBe(id);
      expect(old.units.map(u => [u.id, u.n])).toEqual(units.map(u => [u.id, u.name[0]]));
    }
  });
  for (const u of all)
    it(`${u.id} asks good questions`, () => {
      [u.name, u.goal, u.real].forEach(x => text(x, u.id));
      expect(
        rooms.has(u.pic + '.webp') ||
          (u.pic.startsWith('s:') && scenes.has(u.pic.slice(2) + '.webp')) ||
          (u.pic.startsWith('f:') && films.has(u.pic.slice(2))),
      ).toBe(true);
      expect(u.look.length).toBeGreaterThan(0);
      u.look.forEach(c => {
        look(c.show, u.id);
        text(c.text, u.id);
      });
      expect(u.play.length).toBeGreaterThan(1);
      expect(u.ask.length).toBeGreaterThan(2);
      [...u.play, ...u.ask].forEach((make, i) => {
        for (let n = 0; n < 60; n++) check(make(), `${u.id} task ${i}`);
      });
    });
  it('has a picture for every word', () => {
    for (const x of THINGS) expect(existsSync(`public/assets/things/${x.id}.webp`), x.id).toBe(true);
  });
  it('reads sums and prices like a person', () => {
    expect(spoken('5 − 2 = ?', 0)).toBe('5 take away 2 makes what?');
    expect(spoken('5 − 2 = ?', 1)).toBe('5 tolak 2 sama dengan berapa?');
    expect(spoken('5 − 2 = ?', 2)).toBe('5减2等于几？');
    expect(spoken('It costs RM2.50. Pay for it.', 0)).toBe('It costs 2 ringgit 50 sen. Pay for it.');
    expect(spoken('What is your name?', 0)).toBe('What is your name?');
    expect(numberWord(7)).toEqual(['seven', 'tujuh', '七']);
  });
});
export { texts };

describe('the short list of lessons', () => {
  it('has the same lessons, names and translations as the lessons themselves', () => {
    const list = CURR as { units: { id: string; n: string }[] }[];
    expect(list.map(c => c.units.map(u => u.id))).toEqual(classes.map(c => c[1].map(u => u.id)));
    const names = new Map(list.flatMap(c => c.units).map(u => [u.id, u.n]));
    const words = { ...dictionary, ...more } as unknown as Record<string, [string, string]>;
    for (const u of all) {
      expect(names.get(u.id)).toBe(u.name[0]);
      expect(words[u.name[0]], u.name[0]).toEqual([u.name[1], u.name[2]]);
    }
  });
  it('has a picture for every lesson on the home page', () => {
    for (const u of all) expect(rooms.has(PIC[u.id.slice(2)] + '.webp'), u.id).toBe(true);
  });
});
