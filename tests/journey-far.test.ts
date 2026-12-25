import { beforeAll, describe, expect, it } from 'vitest';
import { freshState, set_S } from '../src/journey/core/save.js';
import { FAR_LESSONS, type Question } from '../src/journey/far/lessons';
import { LEARN_TYPES, N_STOPS, PLAN } from '../src/journey/world/stops-plan.js';
import { ISLES } from '../src/journey/far/isle';
import { NZ, TRANS, terrainH, zoneAt } from '../src/journey/world/zones.js';
import { STOPS, init } from '../src/journey/world/stops-plan.js';
import { QZ } from '../src/journey/quiz/questions.js';
import { loadLists, tr } from '../src/app/i18n/translate.js';

const say = tr as (s: string, l: string) => string;
const stop = { zone: 8 };
const levels = [1, 2, 3] as const;

/** The words a child sees in a piece of the card, without the parts that are already in the child's language. */
function words(html: string): string[] {
  const d = document.createElement('div');
  d.innerHTML = html;
  d.querySelectorAll('[data-notr], svg text').forEach(e => e.remove());
  const out: string[] = [];
  const walk = document.createTreeWalker(d, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const t = walk.currentNode.textContent!.trim();
    if (/[A-Za-z]{2}/.test(t)) out.push(t);
  }
  return out;
}

describe('chapter 2 of the Journey', () => {
  beforeAll(() => {
    set_S(freshState());
    init();
  });

  it('has twelve islands with five stops each, all on their own island', () => {
    expect(NZ).toBe(12);
    expect(PLAN).toHaveLength(12);
    expect(TRANS).toHaveLength(11);
    expect(N_STOPS).toBe(60);
    (STOPS as { zone: number; pos: [number, number]; raft: boolean }[]).forEach((s, i) => {
      expect(s.zone).toBe(Math.floor(i / 5));
      if (!s.raft) expect(zoneAt(...s.pos)).toBe(s.zone);
    });
  });

  it('keeps the islands apart', () => {
    ISLES.forEach((a, i) =>
      ISLES.slice(i + 1).forEach(b => {
        expect(Math.hypot(a.c[0] - b.c[0], a.c[1] - b.c[1])).toBeGreaterThan(a.r + b.r + 20);
      }),
    );
    expect(terrainH(9999, 9999)).toBe(-6);
  });

  it('knows how to play every learning stop', () => {
    (PLAN as [string, string, string][][]).flat().forEach(([type]) => {
      if (LEARN_TYPES.includes(type) && type !== 'memory') expect(typeof (QZ as Record<string, unknown>)[type], type).toBe('function');
    });
  });

  for (const [name, make] of Object.entries(FAR_LESSONS))
    it(`${name}: always one right answer, no doubles, a reason and a hint`, () => {
      for (const l of levels)
        for (let i = 0; i < 160; i++) {
          const q: Question = make(l, stop);
          expect(q.x.why && q.x.hint && q.x.wrong).toBeTruthy();
          if (q.seq) {
            expect(q.opts.map(o => o.o).sort()).toEqual(q.opts.map((_, k) => k));
            continue;
          }
          expect(
            q.opts.filter(o => o.ok),
            q.p,
          ).toHaveLength(1);
          expect(q.opts.length).toBeGreaterThan(1);
          const looks = q.opts.map(o => o.t ?? o.h.replace(/pl\d+/g, ''));
          expect(new Set(looks).size, `${q.p} ${looks.join(' | ')}`).toBe(looks.length);
        }
    });

  it('says everything in Malay and Chinese too', async () => {
    await loadLists();
    const missing = new Set<string>();
    const check = (t: string) => {
      for (const l of ['ms', 'zh']) if (say(t, l) === t) missing.add(t);
    };
    for (const [name, make] of Object.entries(FAR_LESSONS))
      for (const l of levels)
        for (let i = 0; i < 120; i++) {
          const q = make(l, stop);
          [q.p, q.stage ?? '', ...(q.seq || name === 'rhyme' ? [] : q.opts.map(o => o.h))]
            .flatMap(words)
            .forEach(t => /^RM\d+$/.test(t) || check(t));
          [q.say, q.x.hint, q.x.wrong].forEach(check);
          if (!/^[\d+−= ]+$/.test(q.x.why) && !/^\d+:\d+$/.test(q.x.why) && !q.seq && name !== 'rhyme') check(q.x.why);
          if (name !== 'rhyme' && !q.seq) q.opts.forEach(o => o.t && /[a-z]{2}/.test(o.t) && check(o.t));
        }
    (PLAN as [string, string, string][][])
      .slice(8)
      .flat()
      .forEach(p => check(p[1]));
    ISLES.slice(8).forEach(z => check(z.name));
    expect([...missing]).toEqual([]);
  });
});
