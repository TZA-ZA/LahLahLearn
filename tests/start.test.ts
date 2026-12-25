/* The start page and "About" may only claim what the app really has. */
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { BLOOM } from '../src/features/lesson/units/bloom';
import { SEED } from '../src/features/lesson/units/seed';
import { SPROUT } from '../src/features/lesson/units/sprout';
import { loadPlaces } from '../src/features/places/data';
import { signIds } from '../src/features/signs/library';
import { ADULTS, FAQ, INSIDE, NEXT, PRIVATE, TEAM } from '../src/features/start/content';
import { STORIES } from '../src/features/stories/data';
import { PAGES } from '../src/features/talk/words';

const said = (id: string) => [...INSIDE, ...ADULTS].find(x => x.id === id)!.text;
const everyLanguage = (x: readonly string[], n: number) => {
  for (const s of x) expect(s).toMatch(new RegExp(`(?<!\\d)${n}(?!\\d)`));
};

describe('start page', () => {
  it('says how much there is, and it is that much', async () => {
    everyLanguage(said('lesson'), SEED.length + SPROUT.length + BLOOM.length);
    everyLanguage(said('story'), STORIES.length);
    everyLanguage(said('talk'), new Set(PAGES.flatMap(p => p.words.map(w => w[0]))).size);
    everyLanguage(NEXT[0]!, (['words', 'feel', 'letters', 'numbers'] as const).flatMap(signIds).length);
    vi.stubGlobal('fetch', (u: string) => Promise.resolve(new Response(readFileSync('public/' + u, 'utf8'))));
    everyLanguage(said('care'), (await loadPlaces()).places.length);
  });
  it('has every text in three languages and a real screen for each', () => {
    for (const x of [
      ...INSIDE.flatMap(i => [i.name, i.text]),
      ...ADULTS.flatMap(a => [a.name, a.title, a.text, a.more, a.button]),
      ...PRIVATE.map(p => p.text),
      ...FAQ.flatMap(f => [f.q, f.a]),
      ...TEAM.flatMap(p => [p.role, p.text]),
      ...NEXT,
    ]) {
      expect(x).toHaveLength(3);
      expect(new Set(x).size).toBe(3);
    }
    for (const l of ['en', 'ms', 'zh'])
      for (const id of [...INSIDE.map(i => i.id), ...ADULTS.map(a => a.shot)])
        expect(existsSync(`public/assets/start/${l}/${id}.webp`), `${l}/${id}`).toBe(true);
  });
});
