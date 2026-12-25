/* The three classes, and what happens when a lesson or a class test is finished. */
import { nfyAdd } from '../../app/care/alerts.js';
import { curGet } from '../../app/learn/course-state.js';
import { RW_AT, rwChest, rwFor, rwGive } from '../../app/rewards/treasures.js';
import { award, child, progress, save, today, todayStr, touchDay } from '../kit/app';
import { t } from '../kit/i18n';
import type { Area, T3, Unit } from './types';
import { BLOOM } from './units/bloom';
import { SEED } from './units/seed';
import { SPROUT } from './units/sprout';
import { setLoves } from './units/words';

setLoves(() => (child()?.interests as string[] | undefined) ?? []);

export interface Class {
  id: 'seed' | 'sprout' | 'bloom';
  name: T3;
  line: T3;
  units: Unit[];
}
export const CLASSES: Class[] = [
  {
    id: 'seed',
    name: ['Seed class', 'Kelas Benih', '种子班'],
    line: ['First words, counting and my day.', 'Perkataan pertama, mengira dan hari saya.', '第一批单词、数数和我的一天。'],
    units: SEED,
  },
  {
    id: 'sprout',
    name: ['Sprout class', 'Kelas Tunas', '嫩芽班'],
    line: ['Sentences, sums, money and time.', 'Ayat, kira-kira, wang dan masa.', '句子、算术、钱和时间。'],
    units: SPROUT,
  },
  {
    id: 'bloom',
    name: ['Bloom class', 'Kelas Mekar', '花开班'],
    line: ['Reading, real life and our world.', 'Membaca, kehidupan harian dan dunia kita.', '阅读、生活和我们的世界。'],
    units: BLOOM,
  },
];
export const AREAS: Record<Area, T3> = {
  social: ['Feelings and friends', 'Sosioemosi', '社交与情绪'],
  body: ['Body and wellbeing', 'Fizikal dan kesejahteraan diri', '身体与健康'],
  values: ['Values and citizenship', 'Kerohanian, nilai dan kewarganegaraan', '价值观与公民意识'],
  language: ['Language and reading', 'Bahasa dan literasi', '语言与读写'],
  create: ['Creativity', 'Kreativiti dan estetika', '创意与美感'],
  think: ['Thinking and numbers', 'Kognitif', '认知与数学'],
};
export const TEST_Q = 10;
export const TEST_PASS = 8;

interface Course {
  lv: number;
  done: Record<string, boolean>;
  best: Record<string, number>;
  grad: boolean;
  /** first tries that were right, how many there were, and the day */
  mark?: Record<string, [number, number, string]>;
}
export interface Prize {
  id: string;
  n: string;
  t: 'hat' | 'pal' | 'decor';
}
export const course = (): Course => curGet() as Course;
export const isDone = (id: string): boolean => !!course().done[id];
export const markOf = (id: string): [number, number, string] | undefined => course().mark?.[id];
export const find = (id: string): { u: Unit; lv: number; at: number } | null => {
  for (let lv = 0; lv < CLASSES.length; lv++) {
    const at = CLASSES[lv]!.units.findIndex(u => u.id === id);
    if (at >= 0) return { u: CLASSES[lv]!.units[at]!, lv, at };
  }
  return null;
};
export const nextIn = (lv: number): Unit | undefined => CLASSES[lv]!.units.find(u => !isDone(u.id));
/** Steps open one after another. Everything in a class that is already finished stays open. */
export const isOpen = (id: string): boolean => {
  const f = find(id);
  if (!f) return false;
  return f.lv < course().lv || isDone(id) || (f.lv === course().lv && nextIn(f.lv)?.id === id);
};
export const chestAt = (lv: number, n: number): { x: Prize; st: 'open' | 'ready' | 'lock' } | null => {
  const at = Object.keys(RW_AT).find(k => (RW_AT as Record<string, number>)[k] === n);
  return at ? (rwChest(lv, at) as { x: Prize; st: 'open' | 'ready' | 'lock' } | null) : null;
};

/* finished work always counts for the day, for the streak and for the parents' report */
function count(): void {
  const g = progress()!;
  (today() as { lessons: number }).lessons++;
  g.lessons++;
  touchDay();
}
/** letters traced here count on the writing page too */
export const letterDone = (ch: string): void => {
  const g = progress() as unknown as { write?: Record<string, number> };
  (g.write ??= {})[ch] = 1;
};
const keepMark = (id: string, right: number, all: number): void => {
  const c = course();
  c.mark = { ...c.mark, [id]: [right, all, todayStr()] };
};
export function finishLesson(u: Unit, right: number, all: number): Prize | null {
  const f = find(u.id)!;
  count();
  award(1);
  keepMark(u.id, right, all);
  course().done[u.id] = true;
  save();
  const chest = [3, 6].map(n => chestAt(f.lv, n)).find(x => x?.st === 'ready');
  return chest ? chest.x : null;
}
export function finishPractice(right: number): void {
  const g = progress() as unknown as { prac?: number };
  count();
  g.prac = (g.prac ?? 0) + 1;
  if (right) award(1);
  save();
}
export function finishTest(lv: number, right: number): { passed: boolean; prize: Prize | null } {
  const c = course(),
    cls = CLASSES[lv]!;
  count();
  if (right) award(1);
  c.best[cls.id] = Math.max(c.best[cls.id] ?? 0, right);
  const passed = right >= TEST_PASS;
  let prize: Prize | null = null;
  if (passed) {
    nfyAdd('test', t('{name} passed the {cls} test ({n} of {m}).', { name: child()?.name ?? '', cls: cls.name[0], n: right, m: TEST_Q }));
    const x = rwFor(lv, 'test') as Prize | undefined;
    if (x && rwGive(x.id)) prize = x;
    if (lv === c.lv) {
      if (lv < CLASSES.length - 1) c.lv = lv + 1;
      else c.grad = true;
    }
  }
  save();
  return { passed, prize };
}
