import { existsSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/features/kit/voice', () => ({ lineOf: (x: string | readonly string[]) => (typeof x === 'string' ? x : x[0]) }));
import { GOALS } from '../src/features/ourworld/goals';
import { NAMES } from '../src/features/ourworld/names';
import { type Art, GROUPS, TOPICS } from '../src/features/ourworld/topics';
import { goalQuestions, option, questions } from '../src/features/ourworld/words';
import { pictureOf } from '../src/shared/pictures';

const file = (p: string) => existsSync('public/' + p);
const has = (id: string): boolean =>
  id === '' || id.startsWith('"')
    ? true
    : id.startsWith('s:')
      ? file(`assets/scenes/${id.slice(2)}.webp`)
      : !/^[a-z-]+$/.test(id)
        ? !!pictureOf(id) && file(pictureOf(id))
        : file(`assets/${id.includes('-') ? 'faces' : 'things'}/${id}.webp`);
const missing = (art: Art): string[] => {
  if (typeof art === 'string')
    return art.startsWith('f:')
      ? ['mp4', 'webp'].map(x => `films/books/${art.slice(2)}.${x}`).filter(x => !file(x))
      : has(art)
        ? []
        : [art];
  const [place, ...things] = art;
  const flat = ['lemon', 'mint', 'blue', 'rose', 'lilac', 'peach'].includes(place) || file(`assets/bg/${place}.webp`);
  return [...(flat ? [] : [place]), ...things.map(x => x.split(' ')[0]!).filter(x => !has(x))];
};
const texts = (x: unknown): string[][] =>
  Array.isArray(x) && x.length === 3 && x.every(y => typeof y === 'string')
    ? [x as string[]]
    : x && typeof x === 'object'
      ? Object.entries(x).flatMap(([k, y]) => (k === 'art' ? [] : texts(y)))
      : [];

describe('Our world', () => {
  it('has a picture for every card, goal and answer', () => {
    expect(TOPICS.flatMap(x => x.cards.flatMap(c => missing(c.art)))).toEqual([]);
    expect(GOALS.flatMap(g => [...missing(g.art), ...(has(g.pic) ? [] : [g.pic])])).toEqual([]);
    expect(TOPICS.flatMap(x => x.ask.flatMap(a => a.a.map(o => o[0]))).filter(p => !has(p))).toEqual([]);
  });
  it('is complete: every name, every group, three or more answers unless two are enough', () => {
    expect(TOPICS.map(x => x.id).sort()).toEqual(Object.keys(NAMES).sort());
    expect(new Set(TOPICS.map(x => x.g))).toEqual(new Set(GROUPS.map(x => x.id)));
    expect(GOALS.map(g => g.n)).toEqual(Array.from({ length: 17 }, (_, i) => i + 1));
    for (const x of TOPICS) {
      expect(x.cards.length).toBeGreaterThanOrEqual(4);
      expect(x.ask).toHaveLength(3);
      for (const a of x.ask) {
        expect(new Set(a.a.map(o => o[1][0])).size).toBe(a.a.length);
        // either every answer has a picture or none has one
        expect(new Set(a.a.map(o => !!o[0])).size).toBe(1);
        if (typeof a.h === 'number') expect(x.cards[a.h]).toBeDefined();
      }
    }
  });
  it('keeps the sentences short and says everything in three languages', () => {
    const all = [...TOPICS, ...GOALS].flatMap(texts);
    expect(all.length).toBeGreaterThan(400);
    for (const [en, ms, zh] of all) {
      expect(en && ms && zh, en).toBeTruthy();
      expect(en!.length, en).toBeLessThanOrEqual(105);
      if (/[a-z]{3}/i.test(en!)) expect(zh, en).toMatch(/[\u4e00-\u9fff]/);
    }
  });
  it('turns answers into tasks', () => {
    expect(option(['s:brush', ['a', 'b', 'c']])).toEqual({ scene: 'brush', text: ['a', 'b', 'c'] });
    expect(option(['apple', ['a', 'b', 'c']])).toMatchObject({ pic: 'apple' });
    expect(option(['🌍', ['a', 'b', 'c']])).toMatchObject({ emo: '🌍' });
    for (const x of TOPICS) expect(questions(x)).toHaveLength(3);
    for (let i = 0; i < 200; i++)
      for (const q of goalQuestions()) {
        if (q.k !== 'pick') throw new Error('not a choice');
        expect(new Set(q.opts.map(o => (o.text as readonly string[])[0])).size).toBe(3);
      }
  });
});
