/* How the newer parts of the app fit themselves to a child. Everything comes from the parent's answers when the child was added. */
import { TF } from '../account/onboarding.js';
import { P } from '../core/state.js';

const has = (list, ...x) => (list || []).some(k => x.includes(k));

/** short: fewer questions. plain: short, plain sentences. calm: a break is offered sooner. quiet: Pip talks only when somebody taps. */
export function way(k) {
  if (!P) return false;
  const t = P.traits || {},
    f = TF(),
    sens = t.sens || P.sens;
  return {
    short: has(t.energy, 'restless', 'distracted', 'impulsive') || f.quick,
    plain: f.steady || f.signs || f.shows,
    calm: has(t.react, 'tantrum', 'irritable', 'meltdown', 'hit'),
    quiet: has(sens, 'sound'),
    soft: has(sens, 'light', 'busy'),
  }[k];
}

export { qCount } from '../account/onboarding.js';

/** Earlier versions wrote a guess into the profile, such as "autism". The answers are enough to help a child, so the guess goes. */
export function noGuess(p) {
  if (p) delete p.diffs;
  return p;
}
