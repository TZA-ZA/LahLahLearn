import { todayStr } from '../core/dom.js';
import { G, P } from '../core/state.js';
import { CURR } from './curriculum.js';

export const CUR_Q = 5;

export const CUR_PASS = 4;

export const EXAM_Q = 10;

export const EXAM_PASS = 8;

/* where a new child starts, from the sign-up answers (everyday questions, not a test) */
export function curRead(a) {
  return a.sentence === 'yes' ? 'sent' : a.words && a.words !== 'none' ? 'words' : a.abc && a.abc !== 'none' ? 'letters' : 'pre';
}

export function curPlace(a) {
  const abc = { none: 0, some: 1, all: 2 }[a.abc] ?? 0,
    wd = { none: 0, few: 1, many: 2 }[a.words] ?? 0,
    se = { no: 0, help: 1, yes: 2 }[a.sentence] ?? 0,
    wo = { no: 0, little: 1, lots: 2 }[a.world] ?? 0;
  if (se === 2 && wd === 2 && wo >= 1) return 2;
  if (abc === 2 && wd >= 1) return 1;
  return 0;
}

export function curGet() {
  if (!G.cur) {
    let lv = 0;
    if (P && typeof P.cl === 'number') lv = P.cl;
    else if (P) {
      const r = P.read || (P.traits || {}).read;
      lv = r === 'sent' ? 1 : 0;
    }
    G.cur = { lv, done: {}, best: {}, grad: false };
  }
  G.cur.done = G.cur.done || {};
  G.cur.best = G.cur.best || {};
  return G.cur;
}

export const curLv = () => CURR[curGet().lv] || CURR[0];

export const curName = () => curLv().n;

export function curUnitDone(u) {
  const c = curGet();
  if (u.k === 'write') {
    const w = G.write || {};
    if (u.letters.every(l => w[l])) c.done[u.id] = true;
  }
  return !!c.done[u.id];
}

export function curNext() {
  const lv = curLv();
  return lv.units.find(u => !curUnitDone(u)) || null;
}

/** the lesson that was finished today, or null. With several it is the one furthest along the path */
export function curToday() {
  const mark = curGet().mark || {},
    day = todayStr();
  return (
    CURR.flatMap(c => c.units)
      .filter(u => mark[u.id] && mark[u.id][2] === day)
      .pop() || null
  );
}
