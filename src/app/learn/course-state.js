import { todayStr } from '../core/dom.js';
import { G, P } from '../core/state.js';
import { CURR } from './curriculum.js';

export function curGet() {
  if (!G.cur) {
    let lv = 0;
    if (P && typeof P.cl === 'number') lv = P.cl;
    else if (P) lv = P.read === 'sent' ? 1 : 0;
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
