/* What a child has finished outside the lessons: feelings, talks, daily routines, things made. Stars come once. */
import { todayStr } from '../core/dom.js';
import { save } from '../core/progress.js';
import { G } from '../core/state.js';
import { award, touchDay } from '../family/stars.js';

export const growG = () => {
  const g = G.grow || (G.grow = { emo: {}, talk: {}, life: {} });
  if (!g.mk) g.mk = {};
  return g;
};

/** daily routines start fresh every day */
export function growDone(kind, id) {
  const g = growG();
  if (kind === 'life') return !!g.life[todayStr()]?.[id];
  return !!g[kind][id];
}

/** Returns true the first time. */
export function growMark(kind, id, pts) {
  const g = growG(),
    d = todayStr();
  if (growDone(kind, id)) {
    save();
    return false;
  }
  if (kind === 'life') {
    (g.life[d] = g.life[d] || {})[id] = 1;
    const days = Object.keys(g.life).sort();
    while (days.length > 14) delete g.life[days.shift()];
  } else g[kind][id] = d;
  award(pts);
  touchDay();
  save();
  return true;
}
