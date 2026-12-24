import { pick } from '../core/dom.js';
import { P } from '../core/state.js';
import { PRAISE, TRYAGAIN } from './generators.js';

export const needs = () => {
  const d = (typeof P !== 'undefined' && P && P.diffs) || [];
  return { autism: d.includes('autism'), adhd: d.includes('adhd'), dys: d.includes('dyslexia'), deaf: d.includes('hearing') };
};

const needKey = () => {
  const n = needs();
  return n.autism ? 'autism' : n.adhd ? 'adhd' : n.dys ? 'dys' : null;
};

const COPY = {
  praise: {
    adhd: ['Yes!', 'Nice one!', 'Got it!', 'Boom!'],
    autism: ['That is correct.', 'Well done.', 'Right answer.'],
    dys: ['Good job.', 'Well done.', 'Nice work.'],
  },
  tryx: { adhd: 'Almost. Go again!', autism: 'Not this one, and that is okay. Next one.', dys: 'Good try. Look again, slowly.' },
  brk: { adhd: 'Quick stretch? Pip will wait.', autism: 'A calm break now, or keep going. Both are fine.', dys: 'Want a calm rest?' },
  done: { adhd: 'Done! Pick your next one.', autism: 'Finished. Next: Play or Home.', dys: 'All done!' },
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
