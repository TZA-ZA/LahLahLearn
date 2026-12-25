/* What Pip's walk through the night forest asks: five short tasks, one for every lantern. */
import { between, mix, one, some } from '../lesson/make';
import { type Hue, HUES, THINGS } from '../lesson/units/words';
import type { Lang, Level } from '../play3d/rounds';

export interface Flies {
  k: 'flies';
  n: number;
  answers: number[];
}
export interface Letter {
  k: 'letter';
  id: string;
  word: string;
  right: string;
  answers: string[];
}
export interface Path {
  k: 'path';
  seen: string[];
  right: string;
  answers: string[];
}
export interface Lamp {
  k: 'lamp';
  right: Hue;
  answers: Hue[];
}
export interface Breath {
  k: 'breath';
}
export type Round = Flies | Letter | Path | Lamp | Breath;

export function flies(lv: Level): Flies {
  const n = between(2, [4, 5, 7, 9][lv - 1]!),
    near = [n - 1, n + 1, n + 2, n - 2].filter(x => x > 0);
  return { k: 'flies', n, answers: [n, ...some(near, 2)].sort((a, b) => a - b) };
}

/** Letters that look or sound alike are not offered together. */
const ALIKE = ['bdpq', 'ckq', 'sz', 'mn', 'uvw', 'ij', 'gj', 'fv', 'dt'];
export function letter(lang: Lang): Letter {
  const name = (x: (typeof THINGS)[number]): string => x.name[lang === 'ms' ? 1 : 0],
    x = one(THINGS.filter(y => /^[a-z]+$/i.test(name(y)))),
    word = name(x),
    right = word[0]!.toUpperCase(),
    out = new Set(ALIKE.filter(s => s.includes(right.toLowerCase())).join(''));
  const wrong = some(
    'abcdefghiklmnoprstuw'.split('').filter(c => c !== right.toLowerCase() && !out.has(c)),
    2,
  ).map(c => c.toUpperCase());
  return { k: 'letter', id: x.id, word, right, answers: mix([right, ...wrong]) };
}

const STONES = ['star', 'flower', 'leaf', 'heart', 'moon', 'apple'];
const WAYS: Record<Level, number[][]> = {
  1: [[0, 1]],
  2: [[0, 1], [0, 0, 1]], // prettier-ignore
  3: [[0, 0, 1], [0, 1, 1], [0, 1, 2]], // prettier-ignore
  4: [[0, 1, 2], [0, 1, 1], [0, 1, 0, 2]], // prettier-ignore
};
export function path(lv: Level): Path {
  const what = some(STONES, 3),
    way = one(WAYS[lv]),
    all = Array.from({ length: way.length * 2 }, (_, i) => what[way[i % way.length]!]!);
  return { k: 'path', seen: all.slice(0, -1), right: all[all.length - 1]!, answers: mix(what) };
}

export const LAMPS: Hue[] = ['red', 'blue', 'yellow', 'green', 'purple', 'orange'];
export function lamp(lv: Level): Lamp {
  // orange beside red and purple beside blue come later
  const answers = some(LAMPS.slice(0, lv < 3 ? 4 : 6), lv < 2 ? 3 : 4);
  return { k: 'lamp', right: one(answers), answers };
}
export const hueName = (h: Hue): readonly [string, string, string] => HUES[h].name;

export const quest = (level: (skill: string) => Level, lang: Lang): Round[] => [
  flies(level('num')),
  letter(lang),
  path(level('pat')),
  lamp(level('know')),
  { k: 'breath' },
];
