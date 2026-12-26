import { pick } from '../core/dom.js';
import { TF } from '../account/onboarding.js';
import { P } from '../core/state.js';
import { PRAISE, TRYAGAIN } from './generators.js';

export const needs = () => {
  const f = TF();
  return { plain: f.steady, quick: f.quick, deaf: f.signs };
};

const needKey = () => {
  const n = needs();
  return n.plain ? 'plain' : n.quick ? 'quick' : null;
};

const COPY = {
  praise: {
    quick: ['Yes!', 'Nice one!', 'Got it!', 'Boom!'],
    plain: ['That is correct.', 'Well done.', 'Right answer.'],
  },
  tryx: { quick: 'Almost. Go again!', plain: 'Not this one, and that is okay. Next one.' },
  brk: { quick: 'Quick stretch? Pip will wait.', plain: 'A calm break now, or keep going. Both are fine.' },
  done: { quick: 'Done! Pick your next one.', plain: 'Finished. Next: Play or Home.' },
};

export const praiseTxt = () => {
  const k = needKey();
  return k ? pick(COPY.praise[k]) : pick(PRAISE[(P && P.tone) || 'gentle']);
};

export const tryTxt = () => {
  const k = needKey();
  return k ? COPY.tryx[k] : TRYAGAIN[(P && P.tone) || 'gentle'];
};

export const breakTxt = () => {
  const k = needKey();
  return k ? COPY.brk[k] : 'Want a calm break?';
};

export const doneTxt = () => {
  const k = needKey();
  return k ? COPY.done[k] : 'All done!';
};

export const stepTxt = (n, t) => (needKey() ? `<span class="stepn tn" aria-hidden="true">${n} of ${t}</span>` : '');
