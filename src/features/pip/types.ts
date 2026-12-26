import type { Act } from '../hurt/matter';
import type { L, Three } from './text';

/** Something Pip asked and can check. */
export type Wait =
  | { kind: 'number'; answer: number; help: Three; show?: Three; tries?: number; game?: Game }
  | { kind: 'word'; answers: string[]; show: Three; help: Three; tries?: number; choices?: Choice[]; game?: Game }
  /** a yes or no: the text is what the child asks for by saying yes */
  | { kind: 'offer'; yes: string }
  /** Pip asked a small question that has no right answer */
  | { kind: 'chat' };
export interface Game {
  name: 'quiz' | 'riddle' | 'sums' | 'homework';
  round: number;
  right: number;
  /** harder after two right answers, easier after a wrong one */
  level: number;
  /** right answers one after the other; below zero: wrong ones */
  row: number;
  used: string[];
}
/** something to tap instead of typing */
export interface Choice {
  text: string;
  /** a picture in assets/things, without its ending */
  pic?: string;
  /** a colour, for questions about colours */
  dot?: string;
  /** any other picture, with its folder and its ending */
  img?: string;
  /** what is sent, when it is not the text */
  say?: string;
  /** a page to open */
  go?: string;
  /** an answer in the talk about being hurt (features/hurt/matter.ts) */
  act?: Act;
}
export interface Reply {
  text: string;
  /** 0 to 1 */
  sure: number;
  kind: 'sum' | 'word' | 'animal' | 'space' | 'place' | 'shape' | 'time' | 'fact' | 'talk' | 'calm' | 'game' | 'story' | 'none';
  /** what the talk is about now, for "why?", "tell me more" and "what do they eat?" */
  about?: string;
  wait?: Wait;
  /** answers to tap */
  choices?: Choice[];
  /** questions the child may want to ask next */
  next?: string[];
  tale?: Tale | null;
  /** the answer to a question in a game was right */
  right?: boolean;
}
/** the adventure we are in the middle of */
export interface Tale {
  step: number;
  place: number;
  thing: number;
  friend: number;
  sum: [number, number];
}
export interface Talk {
  lang: L;
  about: string | null;
  wait: Wait | null;
  told: string[];
  tale: Tale | null;
  /** the last thing Pip said, for "say it again" */
  last: string;
  /** the question of a game or a story that is still open, with its answers */
  open: { ask: string; choices?: Choice[] } | null;
}
export interface Kid {
  name: string;
  age: number;
  likes: string[];
  /** 0, 1 or 2: the class the child is in */
  level: number;
}
export const newTalk = (lang: L): Talk => ({ lang, about: null, wait: null, told: [], tale: null, last: '', open: null });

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
