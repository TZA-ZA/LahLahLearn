/* The ten small 3D games. Each one puts a round on the table and says what a tap means. */
import type * as Three from 'three';
import { sfxPop } from '../../app/sound/effects.js';
import { language, sayIfOn } from '../kit/app';
import { t } from '../kit/i18n';
import { mix } from '../lesson/make';
import { HUES, nameOf } from '../lesson/units/words';
import {
  big,
  colours,
  count,
  css,
  type Face,
  type Level,
  odd,
  opposites,
  order,
  shadows,
  type Sized,
  type Solid,
  solids,
  sounds,
  spell,
  type Toy,
} from './rounds';
import { badge, board, type Item, rows, type Stage } from './stage';
import { arrow, balloon, block, bubble, picture, slot, solid, stand, TOY } from './toys';

/** `step`: good, go on. `no`: this tap means nothing here. */
export type Said = 'right' | 'wrong' | 'step' | 'no';
export interface Round {
  ask: string;
  how: string;
  /** a small picture or some letters beside the question */
  pic?: { src?: string; text?: string };
  answers?: { id: string; label: string }[];
  /** what can be tapped on the table, by name */
  things: { id: string; label: string }[];
  tap(id: string): Said;
  /** one sentence after a mistake */
  hint: string;
  /** show the answer and say why it is right */
  end(): string;
  /** changes the picture beside the question while the child plays */
  onPic?: (text: string) => void;
  key: string;
}
type Make = (s: Stage, lv: Level, last: string) => Round;

const i = (): 0 | 1 | 2 => ({ en: 0, ms: 1, zh: 2 })[language()] as 0 | 1 | 2;
const pic = (id: string): string => `assets/things/${id}.webp`;
/** the name of a picture; in Chinese the letter games use the English word */
const word = (id: string, letters = false): string => nameOf(id)[letters && i() === 2 ? 0 : i()];
const RIGHT = '#ffd95a';
const start = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

const TOY_ASK: Record<Toy, string> = { apple: 'How many apples?', star: 'How many stars?', ball: 'How many balls?' };
const THIS: Record<Sized, [big: string, small: string, biggest: string, smallest: string]> = {
  tree: ['Tap the bigger tree.', 'Tap the smaller tree.', 'Tap the biggest tree.', 'Tap the smallest tree.'],
  apple: ['Tap the bigger apple.', 'Tap the smaller apple.', 'Tap the biggest apple.', 'Tap the smallest apple.'],
  ball: ['Tap the bigger ball.', 'Tap the smaller ball.', 'Tap the biggest ball.', 'Tap the smallest ball.'],
  star: ['Tap the bigger star.', 'Tap the smaller star.', 'Tap the biggest star.', 'Tap the smallest star.'],
  box: ['Tap the bigger box.', 'Tap the smaller box.', 'Tap the biggest box.', 'Tap the smallest box.'],
};
const SOLID: Record<Solid, [find: string, why: string, name: string]> = {
  cube: ['Find the cube.', 'This is the cube. All its sides are squares.', 'cube'],
  sphere: ['Find the sphere.', 'This is the sphere. It is round like a ball.', 'sphere'],
  cone: ['Find the cone.', 'This is the cone. It has one point, like an ice cream cone.', 'cone'],
  cylinder: ['Find the cylinder.', 'This is the cylinder. It looks like a can.', 'cylinder'],
  ring: ['Find the ring.', 'This is the ring. It has a hole in the middle.', 'ring'],
  pyramid: ['Find the pyramid.', 'This is the pyramid. Its sides are triangles.', 'pyramid'],
};

/** Name boards under the things, or above them in the back row. The right one grows a little. */
function names(s: Stage, list: { it: Item; label: string }[], right: string, high = 1.95): void {
  for (const { it, label } of list) {
    const yes = it.id === right,
      b = board(s.T, label, yes, Math.min(2.1, 1.1 + label.length * 0.09));
    if (it.at.z < -0.5) s.put(b, it.at.x, high, it.at.z);
    else s.put(b, it.at.x, 0.12, it.at.z + 0.95);
    if (yes) {
      it.size *= 1.14;
      s.burst(it.at.clone().add(new s.T.Vector3(0, 1.1, 0)), RIGHT);
    }
  }
}
/** One tap decides. */
const choose =
  (s: Stage, right: string) =>
  (id: string): Said => {
    if (id === right) return 'right';
    const it = s.item(id);
    if (!it) return 'no';
    it.no = 0.7;
    return 'wrong';
  };

const countGame: Make = (s, lv, last) => {
  const r = count(lv, last),
    p = rows(r.n, s.tall, 1.62, 1.75),
    items: Item[] = [],
    done = new Set<string>();
  p.at.forEach(([x, z], k) => items.push(s.put(TOY[r.toy](s.T), x, 0, z, 'n' + k)));
  s.see({ w: Math.max(p.w, 3.4), h: 1.9, d: p.d, look: p.d > 1 ? 36 : 28 });
  const mark = (it: Item): void => {
    done.add(it.id);
    it.at.y = 0.42;
    s.put(badge(s.T, String(done.size)), it.at.x, 1.95, it.at.z);
  };
  const round: Round = {
    key: String(r.n),
    ask: t(TOY_ASK[r.toy]),
    how: t('Tap each one to count.'),
    pic: { text: '0' },
    answers: r.answers.map(n => ({ id: String(n), label: String(n) })),
    things: items.map((x, k) => ({ id: x.id, label: `${word(r.toy)} ${k + 1}` })),
    hint: t('Tap each one and count along.'),
    tap(id) {
      if (id === String(r.n)) return 'right';
      const it = s.item(id);
      if (!it) return 'wrong';
      if (done.has(id)) return 'no';
      mark(it);
      sfxPop();
      round.onPic?.(String(done.size));
      sayIfOn(String(done.size));
      return 'step';
    },
    end() {
      items.filter(x => !done.has(x.id)).forEach(mark);
      round.onPic?.(String(r.n));
      s.burst(new s.T.Vector3(0, 1.4, 0), RIGHT, 28);
      return t(s.quiet ? 'There are {n}.' : 'Yes, that makes {n}.', { n: r.n });
    },
  };
  return round;
};

const bigGame: Make = (s, lv, last) => {
  const r = big(lv, last),
    n = r.sizes.length,
    p = rows(n, false, s.tall ? 2.05 : 2.7),
    things = r.sizes.map((size, k) => {
      const g = TOY[r.what](s.T);
      g.scale.setScalar(size);
      return s.put(g, p.at[k]![0], 0, 0, 's' + k);
    });
  s.see({ w: p.w + 0.3, h: 2.4, d: 1.6 });
  const three = n > 2,
    order = [...r.sizes].sort((a, b) => a - b),
    label = (size: number): string => t((three ? ['smallest', 'middle', 'biggest'] : ['smaller', 'bigger'])[order.indexOf(size)]!);
  return {
    key: r.what,
    ask: t(THIS[r.what][(three ? 2 : 0) + (r.big ? 0 : 1)]!),
    how: t('Look at all of them first.'),
    things: things.map((x, k) => ({ id: x.id, label: `${word(r.what)}, ${label(r.sizes[k]!)}` })),
    hint: r.big ? t('Look for the one that takes the most room.') : t('Look for the one that takes the least room.'),
    tap: choose(s, 's' + r.right),
    end() {
      names(
        s,
        things.map((it, k) => ({ it, label: label(r.sizes[k]!) })),
        's' + r.right,
      );
      return r.big ? t('This one is the biggest here.') : t('This one is the smallest here.');
    },
  };
};

const orderGame: Make = (s, lv) => {
  const list = order(lv),
    p = rows(list.length, s.tall || list.length > 5, s.tall ? 1.55 : 1.9, 1.9),
    at = mix(p.at),
    paint = mix(['#4a90dc', '#e8584a', '#54b36a', '#f39a3d', '#8f6bd1', '#f08fb4']);
  let next = 0;
  list.forEach((n, k) => s.put(bubble(s.T, n, paint[k % paint.length]!), at[k]![0], 0, at[k]![1], 'b' + n, 0.07));
  s.see({ w: p.w, h: 1.7, d: p.d, look: p.d > 1 ? 34 : 24 });
  const round: Round = {
    key: '',
    ask: list[0] === 1 ? t('Pop the bubbles in order.') : t('Pop the bubbles in order. Start at {n}.', { n: list[0]! }),
    how: t('Smallest number first.'),
    pic: { text: String(list[0]) },
    things: [...list].sort((a, b) => at[list.indexOf(a)]![0] - at[list.indexOf(b)]![0]).map(n => ({ id: 'b' + n, label: String(n) })),
    hint: '',
    tap(id) {
      const it = s.item(id),
        want = list[next]!;
      if (!it || it.gone) return 'no';
      if (id !== 'b' + want) {
        it.no = 0.7;
        round.hint = t('Look for the number {n}.', { n: want });
        return 'wrong';
      }
      it.gone = true;
      it.size = 0.01;
      sfxPop();
      s.burst(it.at.clone().add(new s.T.Vector3(0, 1, 0)), '#9fd8ff', 10);
      next++;
      round.onPic?.(next < list.length ? String(list[next]) : '★');
      sayIfOn(String(want));
      return next < list.length ? 'step' : 'right';
    },
    end: () => {
      s.burst(new s.T.Vector3(0, 1.4, 0), RIGHT, 30);
      return t('All the numbers in order: {list}.', { list: list.join(', ') });
    },
  };
  return round;
};

const shapesGame: Make = (s, lv, last) => {
  const r = solids(lv, last),
    p = rows(r.list.length, s.tall, 2.05, 2.4),
    paint = mix(['#4a90dc', '#e8584a', '#54b36a', '#f39a3d', '#8f6bd1', '#f08fb4']),
    items = r.list.map((k, n) => s.put(solid(s.T, k, paint[n]!), p.at[n]![0], 0, p.at[n]![1], k));
  s.see({ w: p.w, h: 1.7, d: p.d });
  s.each(dt => items.forEach(x => x.id !== 'ring' && x.no <= 0 && (x.g.rotation.y += dt * 0.35)));
  return {
    key: r.right,
    ask: t(SOLID[r.right][0]),
    how: t('Tap the shape.'),
    things: r.list.map(id => ({ id, label: t(SOLID[id][2]) })),
    hint: t(SOLID[r.right][1]).replace(/^[^.。]*[.。]\s*/, ''),
    tap: choose(s, r.right),
    end() {
      names(
        s,
        items.map(it => ({ it, label: t(SOLID[it.id as Solid][2]) })),
        r.right,
      );
      return t(SOLID[r.right][1]);
    },
  };
};

const colourGame: Make = (s, lv, last) => {
  const r = colours(lv, last),
    p = rows(r.list.length, s.tall, 1.75, 3),
    items = r.list.map((h, k) => s.put(balloon(s.T, css(h)), p.at[k]![0], 0, p.at[k]![1], h, 0.08)),
    name = (h: string): string => HUES[h as keyof typeof HUES].name[i()];
  s.see({ w: p.w, h: 2.6, d: p.d, look: p.d > 1 ? 30 : 14 });
  return {
    key: r.right,
    ask: t('Tap the {colour} balloon.', { colour: name(r.right) }),
    how: t('Look at all the colours first.'),
    pic: undefined,
    things: r.list.map(id => ({ id, label: name(id) })),
    hint: t('That one is a different colour. Look again.'),
    tap: choose(s, r.right),
    end() {
      names(
        s,
        items.map(it => ({ it, label: name(it.id) })),
        r.right,
        2.95,
      );
      return t('This balloon is {colour}.', { colour: name(r.right) });
    },
  };
};

const shadowGame: Make = (s, lv, last) => {
  const r = shadows(lv, last),
    p = rows(r.list.length, s.tall, 2.1, 2.3),
    shade = s.dark ? '#120f33' : '#33405a',
    all = r.list.map((id, k) => {
      const q = picture(s.T, pic(id), 1.85, shade);
      return { q, it: s.put(q.g, p.at[k]![0], 0, p.at[k]![1], id) };
    });
  s.see({ w: p.w, h: 1.9, d: p.d });
  return {
    key: r.right,
    ask: t('Find the shadow of the {thing}.', { thing: word(r.right) }),
    how: t('Look at the outline.'),
    pic: { src: pic(r.right) },
    things: r.list.map((id, k) => ({ id, label: t('Shadow {n}', { n: k + 1 }) })),
    hint: t('Look at the edges. Which one has the same outline?'),
    tap: choose(s, r.right),
    end() {
      all.forEach(x => x.q.light());
      names(
        s,
        all.map(({ it }) => ({ it, label: word(it.id) })),
        r.right,
      );
      return t('This shadow belongs to the {thing}.', { thing: word(r.right) });
    },
  };
};

const BLOCKS = ['#4a90dc', '#e8584a', '#3f9d58', '#d97a1f', '#8159c4', '#d3568c'];
const spellGame: Make = (s, lv, last) => {
  const r = spell(lv, language(), last),
    n = r.word.length,
    gap = 1.16,
    p = rows(r.letters.length, s.tall && r.letters.length > 5, gap, 1.2),
    front = 1.05 + (p.d - 1) / 2,
    x = (k: number): number => (k - (n - 1) / 2) * gap;
  let at = 0;
  for (let k = 0; k < n; k++) {
    s.put(slot(s.T, s.dark), x(k), 0, front);
    if (r.help) s.put(block(s.T, r.word[k]!.toUpperCase(), '#ffffff', true), x(k), -0.02, front);
  }
  const blocks = r.letters.map((c, k) =>
      s.put(block(s.T, c.toUpperCase(), BLOCKS[k % BLOCKS.length]!), p.at[k]![0], 0, p.at[k]![1] - 1.05, 'l' + k),
    ),
    used = new Set<string>();
  s.see({ w: Math.max(p.w, n * gap) + 0.2, h: 1, d: front + 1.6 + (p.d - 1) / 2 + 0.6, look: 40 });
  const round: Round = {
    key: r.id,
    ask: t('Build the word: {word}', { word: r.word }),
    how: t('Tap the letters in order.'),
    pic: { src: pic(r.id) },
    things: r.letters.map((c, k) => ({ id: 'l' + k, label: c.toUpperCase() })),
    hint: '',
    tap(id) {
      const k = Number(id.slice(1)),
        it = blocks[k];
      if (!it || used.has(id)) return 'no';
      if (r.letters[k] !== r.word[at]) {
        it.no = 0.7;
        round.hint = t('Listen again. Which letter comes next? {letter}', { letter: r.word[at]!.toUpperCase() });
        return 'wrong';
      }
      used.add(id);
      it.at.set(x(at), 0.03, front);
      sfxPop();
      at++;
      return at < n ? 'step' : 'right';
    },
    end() {
      s.burst(new s.T.Vector3(0, 1, front), RIGHT, 28);
      return `${r.word.toUpperCase().split('').join(', ')}. ${start(word(r.id, true))}${i() === 2 ? '，' + word(r.id) : ''}!`;
    },
  };
  return round;
};

const soundGame: Make = (s, lv, last) => {
  const r = sounds(lv, language(), last),
    p = rows(r.list.length, s.tall, 2.15, 2.4),
    L = r.letter.toUpperCase(),
    items = r.list.map((id, k) => {
      const g = stand(s.T, s.dark),
        q = picture(s.T, pic(id), 1.7);
      q.g.position.y = 0.2;
      g.add(q.g);
      return s.put(g, p.at[k]![0], 0, p.at[k]![1], id);
    });
  s.see({ w: p.w, h: 2, d: p.d });
  return {
    key: r.right,
    ask: i() === 2 ? t('Which English word starts with {letter}?', { letter: L }) : t('What starts with {letter}?', { letter: L }),
    how: t('Say the names of the pictures out loud.'),
    pic: { text: L + r.letter },
    things: r.list.map(id => ({ id, label: word(id, true) })),
    hint: t('Say it slowly: {word}. Do you hear {letter} at the start?', { word: word(r.right, true), letter: L }),
    tap: choose(s, r.right),
    end() {
      names(
        s,
        items.map(it => ({ it, label: word(it.id, true) })),
        r.right,
      );
      return t('{word} starts with {letter}.', { word: start(word(r.right, true)), letter: L });
    },
  };
};

const lookOf = (s: Stage, f: Face): Three.Group =>
  'arrow' in f
    ? arrow(s.T, f.arrow, f.arrow === 'up' ? '#4a90dc' : '#f39a3d')
    : picture(s.T, 'face' in f ? `assets/faces/${f.face}.webp` : pic(f.pic), 1.7 * ('size' in f && f.size ? f.size : 1)).g;
const oppGame: Make = (s, lv, last) => {
  const r = opposites(lv, last),
    x = s.tall ? 1.15 : 1.75;
  for (const d of [-x, x]) s.put(stand(s.T, s.dark, 1), d, 0, 0);
  s.put(lookOf(s, r.from.look), -x, 0.2, 0);
  s.put(board(s.T, r.from.name[i()], false, 1.8), -x, 0.2, 1.05);
  const what = s.put(board(s.T, '?', true, 2.2), x, 1.15, 0, '', 0.05);
  s.see({ w: x * 2 + 2.2, h: 2.2, d: 2 });
  return {
    key: r.from.id,
    ask: t('What is the opposite of {word}?', { word: r.from.name[i()] }),
    how: t('Choose one word.'),
    answers: r.answers.map(a => ({ id: a.id, label: a.name[i()] })),
    things: [],
    hint: t('An opposite is as different as can be.'),
    tap: id => (id === r.right.id ? 'right' : 'wrong'),
    end() {
      what.gone = true;
      what.size = 0.01;
      s.put(lookOf(s, r.right.look), x, 0.2, 0);
      s.put(board(s.T, r.right.name[i()], true, 1.8), x, 0.2, 1.05);
      s.burst(new s.T.Vector3(x, 1.6, 0), RIGHT, 24);
      return t('The opposite of {a} is {b}.', { a: r.from.name[i()], b: r.right.name[i()] });
    },
  };
};

const oddGame: Make = (s, lv) => {
  const r = odd(lv),
    n = r.list.length,
    p = rows(n, s.tall, 2.05, r.how === 'colour' ? 3 : 2.4),
    right = 'o' + r.right,
    make = (k: number): Three.Group => {
      if (r.how === 'colour') return balloon(s.T, css(r.list[k]!));
      if (r.how === 'size') {
        const g = TOY[r.toy](s.T);
        g.scale.setScalar(r.list[k]!);
        return g;
      }
      return picture(s.T, pic(r.list[k]!), 1.75).g;
    },
    items = r.list.map((_, k) => s.put(make(k), p.at[k]![0], 0, p.at[k]![1], 'o' + k)),
    say = (k: number): string =>
      r.how === 'colour' ? HUES[r.list[k]!].name[i()] : r.how === 'size' ? t(k === r.right ? 'different' : 'the same') : word(r.list[k]!);
  s.see({ w: p.w, h: r.how === 'colour' ? 2.6 : 2, d: p.d, look: p.d > 1 ? 30 : r.how === 'colour' ? 14 : 22 });
  const HINT = {
    thing: 'Three are the same.',
    colour: 'Look at the colours.',
    size: 'Look at how big they are.',
    kind: 'Think about what they are. One does not belong.',
  };
  return {
    key: '',
    ask: t('Which one is different?'),
    how: t('Look at all of them first.'),
    things: items.map((x, k) => ({ id: x.id, label: say(k) })),
    hint: t(n === 3 && r.how === 'thing' ? 'Two are the same.' : HINT[r.how]),
    tap: choose(s, right),
    end() {
      names(
        s,
        items.map((it, k) => ({ it, label: say(k) })),
        right,
        r.how === 'colour' ? 2.95 : 2,
      );
      return t('This one is different from the others.');
    },
  };
};

export interface Game {
  id: string;
  name: string;
  /** which part of learning it belongs to */
  skill: 'num' | 'pat' | 'read';
  make: Make;
}
export const GAMES: Record<string, Game> = Object.fromEntries(
  (
    [
      ['count', 'Count the apples', 'num', countGame],
      ['big', 'Bigger or smaller', 'num', bigGame],
      ['order', 'Number order', 'num', orderGame],
      ['shapes', 'Find the shape', 'pat', shapesGame],
      ['colour', 'Colour hunt', 'pat', colourGame],
      ['shadow', 'Match the shadow', 'pat', shadowGame],
      ['spell', 'Build the word', 'read', spellGame],
      ['sound', 'Letter sounds', 'read', soundGame],
      ['opp', 'Opposites', 'read', oppGame],
      ['odd', 'Odd one out', 'pat', oddGame],
    ] as [string, string, Game['skill'], Make][]
  ).map(([id, name, skill, make]) => [id, { id, name, skill, make }]),
);
