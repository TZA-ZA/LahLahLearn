/* Turning the answers of a topic into tasks of a lesson. */
import { lineOf } from '../kit/voice';
import type { Opt, T3, Task } from '../lesson/types';
import { type Goal, GOALS } from './goals';
import type { Answer, Topic } from './topics';

export function option([pic, name]: Answer): Opt {
  const o: Opt = { text: name };
  if (pic.startsWith('s:')) o.scene = pic.slice(2);
  else if (/^[a-z]+$/.test(pic)) o.pic = pic;
  else if (pic) o.emo = pic;
  return o;
}
export const questions = (x: Topic): Task[] =>
  x.ask.map(a => ({ k: 'pick', q: a.q, hint: typeof a.h === 'number' ? x.cards[a.h]?.text : a.h, opts: a.a.map(option) }));

const WHICH: T3 = ['Which goal is this?', 'Ini matlamat yang mana?', '这是哪一个目标？'];
const both = (a: T3, b: T3): T3 => [a[0] + ' ' + b[0], a[1] + ' ' + b[1], a[2] + b[2]];
/** Five questions about the goals, each with two others that are easy to tell apart. */
export function goalQuestions(random: () => number = Math.random, total = 5): Task[] {
  const mixed = [...GOALS].map(g => ({ g, r: random() })).sort((a, b) => a.r - b.r);
  const as = (g: Goal): Opt => option([g.pic, g.name]);
  return mixed.slice(0, total).map(({ g }, i) => {
    const others = mixed.map(m => m.g).filter(o => o !== g && o.pic !== g.pic);
    const k = (i * 2 + total) % others.length;
    return { k: 'pick', q: both(g.line, WHICH), hint: g.can, opts: [as(g), as(others[k]!), as(others[(k + 1) % others.length]!)] };
  });
}
/** The name in the child's language. */
export const nameOf = (x: { name: T3 }): string => lineOf(x.name);
