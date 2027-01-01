/* Every English sentence the app can say by itself, sorted into packs. tests/voice.test.ts checks that each one has a
   recording, and writes the list for tools/voice/record.py when VOICE_LINES names a file. */
import { readFileSync } from 'node:fs';
import { GUIDE } from '../../src/app/core/page-guide.js';
import { SAYS } from '../../src/app/dashboard/dashboard.js';
import { INT_L, LIFE, TALK_SC } from '../../src/app/grow/scenes.js';
import { LSN2 } from '../../src/app/learn/ask.js';
import { ABCW, DISC } from '../../src/app/learn/discover.js';
import { explainQ } from '../../src/app/learn/explain.js';
import { PRAISE, TRYAGAIN } from '../../src/app/learn/generators.js';
import { LQ_CH, LQ_COL } from '../../src/app/quest/lantern-quest.js';
import { SDG } from '../../src/app/world/goals.js';
import { WTOP } from '../../src/app/world/goals-data.js';
import { type Line, lineOf } from '../../src/features/kit/voice';
import { type Mood, moodOf } from '../../src/features/kit/mood';
import { sentences, voiceId } from '../../src/features/kit/sentences';
import { CLASSES } from '../../src/features/lesson/classes';
import { numberWord, spoken } from '../../src/features/lesson/numbers';
import type { Opt, Task, Txt, Unit } from '../../src/features/lesson/types';
import { HUES, THINGS } from '../../src/features/lesson/units/words';
import { ANIMALS, animals, many, nameOf } from '../../src/features/pip/animals';
import { type Page, readBook } from '../../src/features/pip/search';
import * as play from '../../src/features/play3d/rounds';
import { FEELINGS, STORIES, teller } from '../../src/features/stories/data';
import { answer as gameAnswer, start as startGame } from '../../src/features/pip/games';
import type { Reply } from '../../src/features/pip/types';
import { SKILLS } from '../../src/city/home/skills';
import { LESSONS } from '../../src/city/play/lessons';
import { customers, shopping } from '../../src/city/play/jobs';
import { rng } from '../../src/city/engine/maths';
import { needLicence } from '../../src/city/ui/places';
import { t as cityText, type Word, WORDS } from '../../src/city/ui/words';

export interface Spoken {
  id: string;
  text: string;
  /** which pack it belongs to */
  in: string;
  /** how it is said */
  mood: Mood;
}

const files = (glob: Record<string, unknown>) => Object.keys(glob).map(f => new URL(f, import.meta.url).pathname);
/** folders with things that are said to a child, and the pack they go to */
const FOLDERS: Record<string, string> = {
  lesson: 'common',
  stories: 'common',
  moves: 'moves',
  calm: 'common',
  play3d: 'play',
  meadow: 'world3d',
  talk: 'talk',
  help: 'help',
  signs: 'signs',
  clips: 'common',
  questions: 'play',
  pip: 'pip',
};
const Q = `'((?:[^'\\\\\\n]|\\\\.)*)'|"((?:[^"\\\\\\n]|\\\\.)*)"`,
  THREE = new RegExp(`\\[\\s*(?:${Q})\\s*,\\s*(?:${Q})\\s*,\\s*(?:${Q})\\s*,?\\s*\\]`, 'g'),
  T = new RegExp(`\\bt\\(\\s*(?:${Q})\\s*[,)]`, 'g');
const KEY = new RegExp(`^\\s*(?:${Q})\\s*:\\s*\\[`, 'gm');
const un = (s: string) => s.replace(/\\(['"\\])/g, '$1');

export async function spokenLines(): Promise<Spoken[]> {
  const out = new Map<string, Spoken>();
  const add = (pack: string, ...texts: (string | undefined)[]) => {
    for (const x of texts)
      for (const s of sentences((x ?? '').replace(/[_*~`|<>→]/g, ' '))) {
        if (/[{}\u3400-\u9fff]/.test(s) || s.length > 260) continue;
        const id = voiceId(s),
          old = out.get(id);
        if (old) {
          // a sentence that several packs need goes to the one that is always there
          if (old.in !== pack && old.in !== 'common') old.in = 'common';
        } else out.set(id, { id, text: s, in: pack, mood: moodOf(s, /^story/.test(pack)) });
      }
  };
  const line = (x: Line | undefined) => (x === undefined ? '' : lineOf(x));
  const aloud = (x: Txt | undefined) =>
    x === undefined ? '' : typeof x === 'string' && /^\d+$/.test(x) && +x <= 20 ? lineOf(numberWord(+x)) : spoken(lineOf(x), 0);
  const opt = (o: Opt) => aloud(o.say ?? o.text);

  /* the older parts of the app */
  add(
    'common',
    'Hello! I am your learning buddy. Let us play and learn together.',
    'Good morning! Good afternoon! Good evening! Good night! Welcome to LahLahLearn.',
    'Time for a screen break. Rest your eyes and stretch.',
  );
  for (let n = 0; n <= 100; n++) add('common', n <= 20 ? lineOf(numberWord(n)) : String(n));

  /* lessons: every question is asked a few hundred times, so that all its numbers and pictures come up */
  const task = (pack: string, x: Task) => {
    add(pack, aloud(x.q), aloud(x.hint), x.show?.text === undefined || x.show.pic === 'row' ? '' : aloud(x.show.text));
    if (x.k === 'pick' || x.k === 'sort' || x.k === 'match' || x.k === 'order' || x.k === 'find') {
      const os =
        x.k === 'pick'
          ? x.opts
          : x.k === 'order'
            ? x.items
            : x.k === 'match'
              ? x.pairs.flat()
              : x.k === 'find'
                ? x.items.map(i => i.o)
                : [...x.bins, ...x.items.map(i => i.o)];
      add(pack, ...os.map(opt));
    }
    if (x.k === 'build') add(pack, ...x.parts, ...(x.extra ?? []), x.parts.join(x.join ?? ' '));
    if (x.k === 'pay') add(pack, spoken(`RM${(x.sen / 100).toFixed(2)}`, 0));
  };
  const unit = (pack: string, u: Unit) => {
    add(pack, line(u.name), line(u.real));
    for (const l of u.look) add(pack, line(l.text));
    for (const make of [...u.play, ...u.ask]) for (let i = 0; i < 260; i++) task(pack, make());
  };
  for (const c of CLASSES) {
    add('common', line(c.name));
    for (const u of c.units) unit(`learn-${u.id}`, u);
  }

  /* stories, with the names they come with */
  for (const s of STORIES) {
    const say = teller(s),
      pack = `story-${s.id}`;
    add(pack, say(s.name), ...s.pages.map(p => say(p.text)), say(s.ask.q), ...s.ask.opts.map(say), say(['How does {A} feel?', '', '']));
  }
  add('common', ...Object.values(FEELINGS).map(line));

  /* the pages from before the lessons: questions with their hints and reasons, picture cards, talks, routines, our world */
  const ask = (pack: string, q: { prompt: string; ans: string; opts: { id: string; label: string }[] }) => {
    add(pack, q.prompt);
    for (const o of [null, ...q.opts.map(o => o.label)]) {
      const e = explainQ({ ...q, spoken: q.prompt, vis: '' }, o) as { why: string; wrong: string; hint: string };
      add(pack, e.hint, e.wrong, e.why);
    }
  };
  const quiz = (pack: string, prompt: string, right: string, wrong: string[]) =>
    ask(pack, { prompt, ans: right, opts: [right, ...wrong].map(x => ({ id: x, label: x })) });
  for (const w of WTOP) {
    add('world-' + w.g, w.n, ...w.slides.map(x => x[1]));
    for (const [p, r, ws] of w.qs as [string, string, string[]][]) quiz('world-' + w.g, p, r, ws);
  }
  add('world-goals', 'Which goal is this?');
  for (const g of SDG as [number, string, string, string][])
    add('world-goals', g[1], g[2], 'I can: ' + g[3], `Which number is ${g[1]}?`, `Goal ${g[0]} is`, `What can we do for ${g[1]}?`, g[3]);
  for (const d of Object.values(DISC as Record<string, { n: string; items: () => { say: string }[] }>))
    add('look', d.n, ...d.items().map(x => x.say));
  for (const [ch, sound] of Object.entries(LSN2 as Record<string, string>)) add('look', `${ch.toUpperCase()} says ${sound}.`);
  for (const l of LIFE as unknown as { t: string; steps: [string, string][] }[])
    add('life', l.t, ...l.steps.flatMap((x, i) => [x[1], `${i + 1}.`]));
  for (const x of TALK_SC as unknown as { t: string; turns: [string, [string, number, string][]][] }[])
    for (const loves of ['animals', ...(INT_L as [string, string, string][]).map(i => i[2].toLowerCase())])
      add('talk', x.t, ...x.turns.flatMap(u => [u[0], ...u[1].filter(o => o[1]).map(o => o[0])].map(y => y.replace('{int}', loves))));
  for (const c of LQ_CH) add('play', c.t, c.say);
  for (const c of LQ_COL) add('play', `Tap ${c[0]}.`);
  for (const w of ABCW) add('play', `Which letter does ${w[0]} start with?`);
  for (const g of Object.values(GUIDE as unknown as Record<string, [string, string[]]>)) add('common', g[0], ...g[1]);
  add('common', ...Object.values(PRAISE as Record<string, string[]>).flat(), ...Object.values(TRYAGAIN), ...Object.values(SAYS));

  /* games */
  const thing = (id: string) => line(THINGS.find(x => x.id === id)?.name);
  for (const h of Object.values(HUES)) add('play', `Tap the ${line(h.name)} balloon.`);
  for (let n = 1; n <= 12; n++) add('play', `Pop the bubbles in order. Start at ${n}.`);
  for (const x of THINGS) add('play', `Next comes the ${line(x.name)}.`, `Find the shadow of the ${line(x.name)}.`, line(x.name));
  for (let i = 0; i < 500; i++) {
    for (const lv of [1, 2, 3, 4] as const) {
      const s = play.sounds(lv, 'en', ''),
        w = play.spell(lv, 'en', ''),
        o = play.opposites(lv, '');
      add(
        'play',
        `What starts with ${s.letter.toUpperCase()}?`,
        `Say it slowly: ${thing(s.right)}. Do you hear ${s.letter.toUpperCase()} at the start?`,
      );
      add('play', `Build the word: ${w.word}`, `What is the opposite of ${o.from.name[0]}?`, ...o.answers.map(a => a.name[0]));
    }
  }
  /* what Pip says about animals */
  for (const a of ANIMALS) {
    const one = nameOf(a, 0),
      all = many(a, 0);
    for (const q of [
      `tell me about ${all}`,
      `what do ${all} eat`,
      `where do ${all} live`,
      `what sound does a ${one} make`,
      `how many legs does a ${one} have`,
      `what is a baby ${one} called`,
      `can ${all} swim`,
      `can ${all} fly`,
    ])
      add('pip-animals', animals(q, 0, null)?.text);
  }

  /* everything that is written as a sentence in the folders for children */
  const src = files(import.meta.glob('../../src/features/*/**/*.{ts,tsx}'));
  for (const f of src) {
    const folder = /features\/([a-z0-9]+)\//.exec(f)![1]!,
      pack = FOLDERS[folder];
    if (!pack || /\/(units|book)\/|stories\/data|settings|Settings|PlanPage/.test(f)) continue;
    const text = readFileSync(f, 'utf8');
    for (const m of text.matchAll(THREE)) if (/[\u3400-\u9fff]/.test(m[5] ?? m[6] ?? '')) add(pack, un(m[1] ?? m[2] ?? ''));
    for (const m of text.matchAll(T)) {
      const s = un(m[1] ?? m[2] ?? '');
      if (/[.!?]$/.test(s)) add(pack, s);
    }
    // the lists of words with their translations: whole sentences, and what is said while breathing
    if (/\/strings\.ts$/.test(f))
      for (const m of text.matchAll(KEY)) {
        const s = un(m[1] ?? m[2] ?? '');
        if (/[.!?]$|^(?:Breathe (?:in|out)|Hold tight|Let go|Hold|Rest)$/.test(s)) add(pack, s);
      }
  }

  /* Pip's books: what he says, one sentence at a time */
  const books = import.meta.glob<string>('../../src/features/pip/book/*.txt', { query: '?raw', import: 'default' });
  for (const [f, load] of Object.entries(books)) {
    const book = /([a-z]+)\.txt$/.exec(f)![1]!;
    for (const p of readBook(book, await load()) as Page[]) add('pip-' + book, p.say[0], p.next[0], p.more[0]);
  }
  pipGames(add);
  city(add);
  return [...out.values()];
}

/** Pip's quiz, riddles and small sums: every question with its hint, a wrong answer and the right one. */
function pipGames(add: (pack: string, ...texts: (string | undefined)[]) => void): void {
  for (const name of ['quiz', 'riddle', 'sums'] as const)
    for (const level of name === 'sums' ? [0, 1] : [0, 1, 2, 3])
      for (let i = 0; i < 160; i++) {
        let r: Reply | null = startGame(name, 0, level);
        for (let n = 0; r && n < 24; n++) {
          const w = r.wait;
          add(`pip-${name}`, r.text, ...(r.choices ?? []).map(c => c.text));
          if (!w || (w.kind !== 'number' && w.kind !== 'word')) break;
          const right = w.kind === 'number' ? String(w.answer) : w.show[0],
            hint = gameAnswer('skip', w, 0),
            tell = hint?.wait && gameAnswer('skip', hint.wait, 0);
          add(`pip-${name}`, hint?.text, tell?.text);
          r = gameAnswer(right, w, 0);
        }
      }
}

/** The 3D City: its words, the skills for real life, the lessons, and what is said at the jobs. */
function city(add: (pack: string, ...texts: (string | undefined)[]) => void): void {
  const walk = (pack: string, x: unknown): void => {
    if (!x || typeof x !== 'object') return;
    const a = x as unknown[];
    // three texts that belong together: English, Malay, Chinese
    if (Array.isArray(x) && a.length === 3 && a.every(y => typeof y === 'string') && /[\u3400-\u9fff]/.test(a[2] as string))
      add(pack, a[0] as string);
    else for (const y of Object.values(x)) walk(pack, y);
  };
  walk('city', WORDS);
  for (const s of SKILLS) walk(`city-skill-${s.id}`, s);
  for (const l of LESSONS) walk('city-lessons', l);
  for (let n = 1; n <= 160; n++) add('city', cityText('youGot', { n }));
  for (let n = 30; n <= 110; n += 10) add('city', cityText('hSlow', { n }));
  for (const x of ['lDrive', 'lSail', 'lFly'] as const) add('city', cityText('licence', { x: cityText(x) }));
  for (const x of ['car', 'boat', 'plane'] as const) add('city', needLicence(x));
  for (const x of ['binPaper', 'binGlass', 'binPlastic'] as const) add('city', cityText('sortWhy', { x: cityText(x) }));
  for (const x of SKILLS) add('city', cityText('learnThis', { x: x.name[0] }));
  for (let i = 0; i < 400; i++) {
    for (const q of customers(rng(i))) {
      const put = { x: cityText(q.what), a: q.price, b: q.pays, n: q.pays - q.price };
      for (const w of ['changeAsk', 'changeYes', 'changeLess', 'changeMore'] as Word[]) add('city', cityText(w, put));
    }
    add('city', cityText('shopAsk', { n: shopping(rng(i)).money }));
  }
}
