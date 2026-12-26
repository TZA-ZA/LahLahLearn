/* The pages from before the lessons: Our world, picture cards, daily routines, talks and the sign quiz. */
import { existsSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { GUIDE } from '../src/app/core/page-guide.js';
import { set_P } from '../src/app/core/state.js';
import { SAYS } from '../src/app/dashboard/dashboard.js';
import { DISL_L, INT_L, LIFE, LIKE_L, TALK_SC, TALK_ST, TALK_STEPS } from '../src/app/grow/scenes.js';
import { FAQ, FUTURE, TEAM } from '../src/app/home/facts.js';
import { loadLists, tr } from '../src/app/i18n/translate.js';
import { DISC } from '../src/app/learn/discover.js';
import { explainQ } from '../src/app/learn/explain.js';
import { PRAISE, TRYAGAIN } from '../src/app/learn/generators.js';
import { LQ_CH, LQ_COL } from '../src/app/quest/lantern-quest.js';
import { SDG } from '../src/app/world/goals.js';
import { WGRP, WTOP } from '../src/app/world/goals-data.js';

type Ask = [string, string, string[]];
interface Topic {
  id: string;
  n: string;
  d: string;
  slides: [string, string][];
  qs: Ask[];
}
const TOPICS = WTOP as unknown as Topic[];
interface Card {
  label: string;
  sub?: string;
  say: string;
}
const cards = Object.values(DISC as unknown as Record<string, { n: string; d: string; items: () => Card[] }>);
const why = ([p, r, ws]: Ask, picked: string | null) =>
  explainQ({ prompt: p, spoken: p, vis: '', ans: r, opts: [r, ...ws].map(x => ({ id: x, label: x })) }, picked) as {
    why: string;
    wrong: string;
    hint: string;
  };

/** words that are the same in Malay, and English words that a question asks for */
const SAME = /^(Nasi lemak|Planet|Deepavali|Ais|Doktor)$/,
  ENGLISH = /^(Puppy|Kitten|Calf|Duckling)$/;

beforeAll(async () => {
  set_P({ name: 'Mei', interests: [], prefs: {} });
  await loadLists();
});

describe('Our world', () => {
  it('has one right answer in every question', () => {
    expect(TOPICS.length).toBe(24);
    for (const t of TOPICS) {
      expect(t.slides.length, t.id).toBeGreaterThan(2);
      expect(existsSync(`public/assets/pics/${t.id}.svg`) || t.slides.every(s => s[0]), t.id).toBe(true);
      for (const [p, r, ws] of t.qs) {
        expect(ws, p).toHaveLength(2);
        expect(new Set([r, ...ws]).size, p).toBe(3);
      }
    }
  });
  it('gives a reason and a hint that fit the question', () => {
    expect(why(['Reuse means…', 'Use it again', ['Break it', 'Throw it away']], 'Break it')).toEqual({
      why: 'It means "Use it again".',
      wrong: 'That means something else.',
      hint: 'Read the whole sentence. The other words are clues.',
    });
    expect(why(['What does peace mean?', 'People live safely together', ['Everyone shouts', 'Nobody talks']], 'Nobody talks')).toEqual({
      why: 'The answer is: People live safely together.',
      wrong: 'That is not the best answer.',
      hint: 'Read it again slowly. Think about each choice.',
    });
    expect(why(['How many fingers?', '3', ['4', '5']], '5')).toEqual({
      why: 'There are 3. Touch each one and count.',
      wrong: 'That is not the right number.',
      hint: 'Touch each one and count out loud.',
    });
  });
});

describe('picture cards', () => {
  it('speak proper English', () => {
    for (const c of cards)
      for (const x of c.items()) {
        expect(x.say).not.toMatch(/\bA [aeiou]/);
        expect(x.say).not.toMatch(/\bA (grapes|blueberries|milk|chocolate|broccoli|sea|night sky)\b/);
      }
  });
});

describe('what these pages say', () => {
  it('is there in Malay and Chinese', () => {
    const missing = new Set<string>();
    const add = (...list: unknown[]) => {
      for (const s of (list as string[][]).flat(9 as 1) as unknown[])
        if (typeof s === 'string' && /[A-Za-z]{2}/.test(s) && !ENGLISH.test(s) && !/<svg|^#|^[a-z]+$|^(Selamat pagi|Hola|Bonjour)$/.test(s))
          for (const l of ['ms', 'zh']) if (tr(s, l) === s && !(l === 'ms' && SAME.test(s))) missing.add(s);
    };
    for (const t of TOPICS) {
      add(
        t.n,
        t.d,
        t.slides.map(x => x[1]),
        t.qs as unknown,
      );
      for (const q of t.qs) for (const p of [null, ...q[2]]) add(Object.values(why(q, p)));
    }
    add(
      SDG.map(g => g.slice(1)),
      WGRP,
    );
    // the cards themselves teach English words
    for (const c of cards) add(c.n, c.d);
    for (const l of LIFE)
      add(
        l.t,
        l.steps.map(x => x[1]),
      );
    for (const x of TALK_SC) add(x.t, x.turns as unknown);
    add(
      INT_L.map(x => x[2]),
      LIKE_L,
      DISL_L,
      TALK_STEPS,
      TALK_ST,
    );
    add(
      LQ_CH.map(x => [x.t, x.say]),
      LQ_COL.map(x => `Tap ${x[0]}.`),
      LQ_COL.map(() => 'Which letter does cat start with?'),
    );
    add(
      Object.values(GUIDE),
      FAQ,
      FUTURE.map(x => [x[1], x[2]]),
      TEAM.map(x => [x[2], x[5], x[7]]),
    );
    add(Object.values(PRAISE), Object.values(TRYAGAIN), Object.values(SAYS));
    expect([...missing]).toEqual([]);
  });
});
