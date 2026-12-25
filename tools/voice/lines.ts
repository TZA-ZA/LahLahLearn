/* Every English sentence the app can say by itself, sorted into packs. tests/voice.test.ts checks that each one has a
   recording, and writes the list for tools/voice/record.py when VOICE_LINES names a file. */
import { readFileSync } from 'node:fs';
import { type Line, lineOf } from '../../src/features/kit/voice';
import { sentences, voiceId } from '../../src/features/kit/sentences';
import { CLASSES } from '../../src/features/lesson/classes';
import { numberWord, spoken } from '../../src/features/lesson/numbers';
import type { Opt, Task, Txt, Unit } from '../../src/features/lesson/types';
import { HUES, THINGS } from '../../src/features/lesson/units/words';
import { DECKS } from '../../src/features/look/decks';
import { GOALS } from '../../src/features/ourworld/goals';
import { TOPICS } from '../../src/features/ourworld/topics';
import { goalQuestions, questions } from '../../src/features/ourworld/words';
import { ANIMALS, animals, many, nameOf } from '../../src/features/pip/animals';
import { type Page, readBook } from '../../src/features/pip/search';
import * as play from '../../src/features/play3d/rounds';
import { letter } from '../../src/features/quest/rounds';
import { FEELINGS, STORIES, teller } from '../../src/features/stories/data';

export interface Spoken {
  id: string;
  text: string;
  /** which pack it belongs to */
  in: string;
}

const files = (glob: Record<string, unknown>) => Object.keys(glob).map(f => new URL(f, import.meta.url).pathname);
/** folders with things that are said to a child, and the pack they go to */
const FOLDERS: Record<string, string> = {
  lesson: 'common',
  stories: 'common',
  ourworld: 'common',
  look: 'look',
  life: 'life',
  moves: 'moves',
  rooms: 'common',
  calm: 'common',
  quest: 'play',
  play3d: 'play',
  pairs: 'play',
  meadow: 'world3d',
  draw: 'make',
  write: 'make',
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
        } else out.set(id, { id, text: s, in: pack });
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

  for (const x of TOPICS) {
    add('world-' + x.g, line(x.name), ...x.cards.map(c => line(c.text)));
    for (const q of questions(x)) task('world-' + x.g, q);
  }
  for (const g of GOALS) add('world-goals', line(g.name), line(g.line), line(g.can));
  for (let i = 0; i < 40; i++) for (const q of goalQuestions()) task('world-goals', q);

  for (const d of Object.values(DECKS))
    for (const c of d.cards) add('look', line(c.say), line(c.name), line(c.line), ...(c.ex ?? []).map(e => line(e[1])));

  /* games */
  const thing = (id: string) => line(THINGS.find(x => x.id === id)?.name);
  for (const h of Object.values(HUES)) add('play', `Tap the ${line(h.name)} lantern.`, `Tap the ${line(h.name)} balloon.`);
  for (let n = 1; n <= 12; n++) add('play', `There are ${n} fireflies.`, `Pop the bubbles in order. Start at ${n}.`);
  for (const x of THINGS) add('play', `Next comes the ${line(x.name)}.`, `Find the shadow of the ${line(x.name)}.`, line(x.name));
  for (let i = 0; i < 500; i++) {
    const l = letter('en');
    add('play', `Which letter comes first in ${l.word}?`, `${l.word} starts with ${l.right}.`);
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
    if (!pack || /\/(units|book)\/|topics\.ts|goals\.ts|stories\/data|decks\.ts|settings|Settings|PlanPage/.test(f)) continue;
    const text = readFileSync(f, 'utf8');
    for (const m of text.matchAll(THREE)) if (/[\u3400-\u9fff]/.test(m[5] ?? m[6] ?? '')) add(pack, un(m[1] ?? m[2] ?? ''));
    for (const m of text.matchAll(T)) {
      const s = un(m[1] ?? m[2] ?? '');
      if (/[.!?]$/.test(s)) add(pack, s);
    }
  }

  /* Pip's books: what he says, one sentence at a time */
  const books = import.meta.glob<string>('../../src/features/pip/book/*.txt', { query: '?raw', import: 'default' });
  for (const [f, load] of Object.entries(books)) {
    const book = /([a-z]+)\.txt$/.exec(f)![1]!;
    for (const p of readBook(book, await load()) as Page[]) add('pip-' + book, p.say[0], p.next[0], p.more[0]);
  }
  return [...out.values()];
}
