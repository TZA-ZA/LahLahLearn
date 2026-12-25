import type { L, Three } from './text';

/** Something Pip asked and can check. */
export type Wait =
  | { kind: 'number'; answer: number; help: Three; game?: Game }
  | { kind: 'word'; answers: string[]; show: Three; help: Three; game?: Game }
  | { kind: 'offer'; yes: string; no?: string };
export interface Game {
  name: 'quiz' | 'riddle' | 'sums';
  round: number;
  right: number;
  /** harder after two right answers, easier after a wrong one */
  level: number;
}
export interface Reply {
  text: string;
  /** 0 to 1 */
  sure: number;
  kind: 'sum' | 'word' | 'animal' | 'space' | 'place' | 'shape' | 'time' | 'fact' | 'talk' | 'calm' | 'game' | 'none';
  /** what the talk is about now, for "why?", "tell me more" and "what do they eat?" */
  about?: string;
  wait?: Wait;
}
export interface Talk {
  lang: L;
  about: string | null;
  wait: Wait | null;
  told: string[];
}
export interface Kid {
  name: string;
  age: number;
  likes: string[];
}

/** pick a language and fill in {names} */
export function fill(l: L, t: Three, v: Record<string, string | number> = {}): string {
  let s: string = t[l];
  for (const k in v) s = s.replaceAll(`{${k}}`, String(v[k]));
  return s;
}
let turn = 0;
/** a different one each time, without rolling dice */
export const take = <T>(list: readonly T[]): T => list[turn++ % list.length]!;
export const roll = (n: number): number => Math.floor(Math.random() * n);
