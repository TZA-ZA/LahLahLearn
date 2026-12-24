import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FEELINGS, makeSet, NATURE, THINGS, TOPICS, WORLD, type Level } from '../src/features/questions';

let lang: 'en' | 'ms' | 'zh' = 'en';
const asked: string[] = [];
vi.mock('../src/features/kit/app', () => ({ language: () => lang }));
vi.mock('../src/app/i18n/translate.js', () => ({
  tr: (x: string) => {
    asked.push(x);
    return x;
  },
}));

describe('question words', () => {
  beforeEach(() => (asked.length = 0));
  it.each(['ms', 'zh'] as const)('has every question, answer and hint in %s', async l => {
    const { t } = await import('../src/features/kit/i18n');
    await import('../src/features/questions/words');
    lang = l;
    const all = new Set<string>(Object.values(THINGS).map(x => x.w));
    for (const q of [...NATURE, ...WORLD, ...FEELINGS]) {
      all.add(q.ask).add(q.why);
      for (const o of [q.right, ...q.wrong]) if (o.text) all.add(o.text);
    }
    for (const topic of TOPICS)
      for (const level of [1, 2, 3] as Level[])
        for (let s = 1; s < 120; s++)
          for (const q of makeSet(s, topic, level)) {
            all.add(q.ask);
            if (q.why) all.add(q.why);
          }
    for (const x of all) expect(t(x).length, x).toBeGreaterThan(0);
    expect(asked, 'not translated').toEqual([]);
  });
});
