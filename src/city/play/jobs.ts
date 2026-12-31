/* The sums behind the jobs: change at the bakery, sorting rubbish, shopping with a budget. No picture in here, so that
   tests can check that every task can be solved. */
import { pick, type Rng } from '../engine/maths';
import type { Word } from '../ui/words';

export const COINS = [1, 2, 5, 10, 20] as const;
export interface Change {
  what: Word;
  price: number;
  pays: number;
}
const BREADS: readonly (readonly [Word, number, number])[] = [
  ['cookie', 2, 4],
  ['bun', 3, 6],
  ['pie', 3, 7],
  ['bread', 4, 9],
  ['cake', 6, 14],
];
/** five customers; the sums get a little harder */
export function customers(r: Rng, count = 5): Change[] {
  let last = '';
  return Array.from({ length: count }, (_, i) => {
    let g = pick(r, BREADS);
    while (g[0] === last) g = pick(r, BREADS);
    last = g[0];
    const price = g[1] + Math.floor(r() * (g[2] - g[1] + 1)),
      notes = [5, 10, 20].filter(n => n > price && (i > 1 || n <= 10)),
      pays = notes.length ? pick(r, notes) : 20;
    return { what: g[0], price, pays };
  });
}

export type Bin = 'binPaper' | 'binGlass' | 'binPlastic';
export const RUBBISH: readonly (readonly [Word, Bin])[] = [
  ['newspaper', 'binPaper'],
  ['cardbox', 'binPaper'],
  ['book', 'binPaper'],
  ['jar', 'binGlass'],
  ['gbottle', 'binGlass'],
  ['can', 'binPlastic'],
  ['pbottle', 'binPlastic'],
  ['tub', 'binPlastic'],
];
export const shuffled = <T>(r: Rng, a: readonly T[]): T[] => {
  const o = [...a];
  for (let i = o.length - 1; i > 0; i--) {
    const k = Math.floor(r() * (i + 1));
    [o[i], o[k]] = [o[k]!, o[i]!];
  }
  return o;
};

export interface Good {
  what: Word;
  size: 'small' | 'big';
  price: number;
}
export interface Shopping {
  need: Word[];
  shelf: Good[];
  money: number;
}
const GOODS: readonly (readonly [Word, number])[] = [
  ['apples', 4],
  ['bananas', 3],
  ['milk', 5],
  ['rice', 7],
  ['eggs', 6],
  ['fish', 9],
  ['greens', 3],
];
/** A list of three things. Everything small fits, everything big does not: the child has to look at the prices. */
export function shopping(r: Rng): Shopping {
  const need = shuffled(r, GOODS).slice(0, 3),
    shelf: Good[] = need.flatMap(([what, p]) => {
      const price = p + Math.floor(r() * 2);
      return [
        { what, size: 'small' as const, price },
        { what, size: 'big' as const, price: price + 3 + Math.floor(r() * 3) },
      ];
    });
  shelf.push({ what: 'sweets', size: 'small', price: 3 }, { what: 'toy', size: 'small', price: 8 });
  const least = need.reduce((s, [w]) => s + shelf.find(g => g.what === w)!.price, 0);
  return { need: need.map(g => g[0]), shelf: shuffled(r, shelf), money: least + 4 };
}
export function basket(s: Shopping, chosen: readonly Good[]): { cost: number; missing: Word[]; left: number } {
  const cost = chosen.reduce((a, g) => a + g.price, 0);
  return { cost, left: s.money - cost, missing: s.need.filter(n => !chosen.some(g => g.what === n)) };
}
/** what the jobs pay */
export const PAY = { parcel: 14, change: 6, sort: 3, shopping: 20, park: 28, drive: 30, boat: 36, fly: 45 } as const;
