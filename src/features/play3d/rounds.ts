/* What each small 3D game asks, without any pictures: the numbers, sizes, letters and pairs of one round. */
import { between, mix, one, some } from '../lesson/make';
import { type Hue, HUES, type Kind, type Thing, THINGS, thing } from '../lesson/units/words';

export type Level = 1 | 2 | 3 | 4;
export type Lang = 'en' | 'ms' | 'zh';

/** Not the same thing twice in a row. */
const fresh = <T>(list: readonly T[], last: string, key: (x: T) => string): T => {
  const others = list.filter(x => key(x) !== last);
  return one(others.length ? others : list);
};
const byLevel = <T>(lv: Level, a: T, b: T, c: T, d: T): T => [a, b, c, d][lv - 1]!;

export const TOYS = ['apple', 'star', 'ball'] as const;
export type Toy = (typeof TOYS)[number];
export interface Count {
  toy: Toy;
  n: number;
  answers: number[];
}
export function count(lv: Level, last: string): Count {
  const max = byLevel(lv, 3, 5, 7, 10),
    n = fresh(
      Array.from({ length: max }, (_, i) => i + 1),
      last,
      String,
    ),
    near = [n - 1, n + 1, n + 2, n - 2, n + 3].filter(x => x > 0);
  return { toy: one(TOYS), n, answers: [n, ...some(near.slice(0, 4), 2)].sort((a, b) => a - b) };
}

export const SIZED = ['tree', 'apple', 'ball', 'star', 'box'] as const;
export type Sized = (typeof SIZED)[number];
export interface Big {
  what: Sized;
  /** from left to right */
  sizes: number[];
  big: boolean;
  right: number;
}
export function big(lv: Level, last: string): Big {
  const sizes = mix(byLevel(lv, [0.62, 1.4], [0.78, 1.3], [0.62, 0.98, 1.4], [0.8, 1.02, 1.26])),
    up = Math.random() < 0.5;
  return { what: fresh(SIZED, last, String), sizes, big: up, right: sizes.indexOf(up ? Math.max(...sizes) : Math.min(...sizes)) };
}

/** Numbers to pop, smallest first. */
export function order(lv: Level): number[] {
  const n = byLevel(lv, 3, 5, 7, 9),
    from = lv >= 3 ? between(1, 4) : 1;
  return Array.from({ length: n }, (_, i) => from + i);
}

export const SOLIDS = ['cube', 'sphere', 'cone', 'cylinder', 'ring', 'pyramid'] as const;
export type Solid = (typeof SOLIDS)[number];
export function solids(lv: Level, last: string): { list: Solid[]; right: Solid } {
  const list = mix(SOLIDS.slice(0, byLevel(lv, 3, 4, 5, 6))).slice(0, byLevel(lv, 3, 4, 4, 5));
  return { list, right: fresh(list, last, String) };
}

export const PAINT: Hue[] = ['red', 'blue', 'yellow', 'green', 'orange', 'purple', 'pink'];
export function colours(lv: Level, last: string): { list: Hue[]; right: Hue } {
  // orange next to red and pink next to purple come later
  const list = some(PAINT.slice(0, byLevel(lv, 4, 5, 7, 7)), byLevel(lv, 3, 4, 4, 5));
  return { list, right: fresh(list, last, String) };
}
export const css = (h: Hue): string => HUES[h].css;

/** Things whose outline is easy to tell from the others. */
const OUTLINES = ['apple', 'banana', 'umbrella', 'car', 'house', 'rabbit', 'elephant', 'star', 'key', 'cup', 'fish', 'tree', 'train', 'kite', 'butterfly', 'icecream', 'teddy', 'boat', 'duck', 'chair', 'rocket', 'shoe', 'carrot', 'octopus']; // prettier-ignore
export function shadows(lv: Level, last: string): { list: string[]; right: string } {
  const right = fresh(OUTLINES, last, String),
    same = OUTLINES.filter(x => x !== right && thing(x).kind === thing(right).kind),
    other = OUTLINES.filter(x => x !== right && !same.includes(x)),
    n = byLevel(lv, 2, 3, 4, 4);
  // the shadows get more alike with every level
  const wrong = [...some(same, lv >= 3 ? 2 : 0), ...some(other, n)].slice(0, n - 1);
  return { list: mix([right, ...wrong]), right };
}

/** Words that can be spelled with the letters a to z. Chinese children practise the English words. */
const word = (x: Thing, lang: Lang): string => x.name[lang === 'ms' ? 1 : 0].toLowerCase();
const SKIP = new Set(['egg', 'water', 'drop', 'heart', 'pig']);
export function spell(lv: Level, lang: Lang, last: string): { id: string; word: string; letters: string[]; help: boolean } {
  const max = lang === 'ms' ? byLevel(lv, 4, 4, 5, 6) : byLevel(lv, 3, 4, 5, 6),
    pool = THINGS.filter(
      x => !SKIP.has(x.id) && /^[a-z]+$/.test(word(x, lang)) && word(x, lang).length >= 3 && word(x, lang).length <= max,
    ),
    x = fresh(pool, last, y => y.id),
    w = word(x, lang),
    letters = w.split('');
  if (lv >= 3) letters.push(one('abcdefghiklmnoprstu'.split('').filter(c => !letters.includes(c))));
  return { id: x.id, word: w, letters: mix(letters), help: lv === 1 };
}

/** Which picture starts with this letter? */
export function sounds(lv: Level, lang: Lang, last: string): { list: string[]; right: string; letter: string } {
  const pool = THINGS.filter(x => !SKIP.has(x.id) && /^[a-z -]+$/.test(word(x, lang))),
    x = fresh(pool, last, y => y.id),
    letter = word(x, lang)[0]!,
    used = new Set([letter]),
    list = [x.id];
  // letters that sound alike are left out while the child is new to this
  if (lv < 3) for (const pair of ['ckq', 'bp', 'dt', 'sz', 'fv', 'gj', 'mn']) if (pair.includes(letter)) for (const c of pair) used.add(c);
  for (const y of mix(pool)) {
    if (list.length >= byLevel(lv, 2, 3, 3, 4)) break;
    const c = word(y, lang)[0]!;
    if (used.has(c)) continue;
    used.add(c);
    list.push(y.id);
  }
  return { list: mix(list), right: x.id, letter };
}

export type Face = { pic: string; size?: number } | { face: string } | { arrow: 'up' | 'down' };
export interface Side {
  id: string;
  name: readonly [string, string, string];
  look: Face;
}
const s = (id: string, ms: string, zh: string, look: Face): Side => ({ id, name: [id, ms, zh], look });
/** easy ones first */
export const PAIRS: [Side, Side][] = [
  [s('big', 'besar', '大', { pic: 'elephant', size: 1.35 }), s('small', 'kecil', '小', { pic: 'bee', size: 0.55 })],
  [s('hot', 'panas', '热', { pic: 'pot' }), s('cold', 'sejuk', '冷', { pic: 'icecream' })],
  [s('day', 'siang', '白天', { pic: 'sun' }), s('night', 'malam', '晚上', { pic: 'moon' })],
  [s('happy', 'gembira', '开心', { face: 'bear-happy' }), s('sad', 'sedih', '难过', { face: 'bear-sad' })],
  [s('up', 'atas', '上', { arrow: 'up' }), s('down', 'bawah', '下', { arrow: 'down' })],
  [s('fast', 'laju', '快', { pic: 'rocket' }), s('slow', 'perlahan', '慢', { pic: 'turtle' })],
  [s('hard', 'keras', '硬', { pic: 'rock' }), s('soft', 'lembut', '软', { pic: 'teddy' })],
  [s('heavy', 'berat', '重', { pic: 'whale', size: 1.3 }), s('light', 'ringan', '轻', { pic: 'leaf', size: 0.8 })],
];
export function opposites(lv: Level, last: string): { from: Side; right: Side; answers: Side[] } {
  const pool = PAIRS.slice(0, byLevel(lv, 4, 6, 8, 8)),
    pair = fresh(pool, last, p => p[0].id),
    [from, right] = Math.random() < 0.5 ? pair : [pair[1], pair[0]],
    rest = pool.filter(p => p !== pair).flat();
  return { from, right, answers: mix([right, ...some(rest, lv === 1 ? 1 : 2)]) };
}

export type Odd =
  | { how: 'thing' | 'kind'; list: string[]; right: number }
  | { how: 'colour'; list: Hue[]; right: number }
  | { how: 'size'; list: number[]; toy: Toy; right: number };
const GROUPS: Kind[] = ['fruit', 'animal', 'go', 'wear', 'sea'];
export function odd(lv: Level): Odd {
  const n = lv === 1 ? 3 : 4,
    right = between(0, n - 1),
    put = <T>(same: T[], other: T): T[] => {
      const l = same.slice(0, n - 1);
      l.splice(right, 0, other);
      return l;
    },
    how = byLevel(
      lv,
      'thing' as const,
      one(['thing', 'colour'] as const),
      one(['colour', 'size'] as const),
      one(['kind', 'size'] as const),
    );
  if (how === 'colour') {
    const [a, b] = some(PAINT.slice(0, 5), 2) as [Hue, Hue];
    return { how, list: put(Array<Hue>(n).fill(a), b), right };
  }
  if (how === 'size') return { how, toy: one(TOYS), list: put(Array<number>(n).fill(1), Math.random() < 0.5 ? 1.5 : 0.6), right };
  if (how === 'kind') {
    const [g, h] = some(GROUPS, 2) as [Kind, Kind],
      of = (k: Kind): string[] => THINGS.filter(x => x.kind === k).map(x => x.id);
    return { how, list: put(some(of(g), n - 1), one(of(h))), right };
  }
  const [a, b] = some(OUTLINES, 2) as [string, string];
  return { how, list: put(Array<string>(n).fill(a), b), right };
}
