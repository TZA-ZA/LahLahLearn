import type { Make, Opt, T3, Task, Txt } from './types';

export const rnd = (n: number): number => Math.floor(Math.random() * n);
export const between = (a: number, b: number): number => a + rnd(b - a + 1);
export function mix<T>(list: readonly T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}
export const some = <T>(list: readonly T[], n: number): T[] => mix(list).slice(0, n);
export const one = <T>(list: readonly T[]): T => list[rnd(list.length)]!;
/** n numbers near x, x first */
export function near(x: number, n: number, lo = 0, hi = 99): number[] {
  const pool = [x - 2, x - 1, x + 1, x + 2, x + 3, x - 3].filter(y => y >= lo && y <= hi && y !== x);
  return [x, ...some(pool, n - 1)];
}
const num = (n: number): Opt => ({ text: String(n), say: String(n) });
export const numbers = (x: number, lo = 0, hi = 99): Opt[] => near(x, 3, lo, hi).map(num);

/** A question from a list of [question, right, wrong, wrong, picture?, hint?] */
export type Row = [q: T3, right: T3, wrong: T3, wrong2: T3, pic?: string, hint?: T3];
export const quiz = (rows: Row[]): Make => {
  let left: Row[] = [];
  return () => {
    if (!left.length) left = mix(rows);
    const [q, ...x] = left.pop()!,
      pic = x[3];
    return {
      k: 'pick',
      q,
      show: pic ? (pic.startsWith('s:') ? { scene: pic.slice(2) } : pic.startsWith('f:') ? { film: pic.slice(2) } : { pic }) : undefined,
      opts: [x[0], x[1], x[2]].map(text => ({ text })),
      hint: x[4],
    };
  };
};
export const pick = (q: Txt, opts: Opt[], more: Partial<Extract<Task, { k: 'pick' }>> = {}): Task => ({ k: 'pick', q, opts, ...more });
export const fill = (x: T3, v: Record<string, Txt>): T3 =>
  [0, 1, 2].map(i =>
    Object.entries(v).reduce((s, [k, y]) => s.replaceAll(`{${k}}`, typeof y === 'string' ? y : y[i]!), x[i]!),
  ) as unknown as T3;
