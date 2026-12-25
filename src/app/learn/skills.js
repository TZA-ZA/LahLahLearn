import { G } from '../core/state.js';

/** how often a skill was practised */
export const ev = k => (k === 'talk' ? G.speaks : G.st[k] ? G.st[k][0] : 0);

export const bump = k => {
  const t = G.st[k] || (G.st[k] = [0, 0]);
  t[0]++;
  t[1]++;
};
