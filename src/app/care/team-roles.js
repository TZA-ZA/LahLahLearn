import { $, $$ } from '../core/dom.js';

export const TM_HINT = {
  parent: 'Another parent or carer gets the same full portal as you.',
  teacher: 'Can see progress, strengths and reports, and add shared notes.',
  therapist: 'Can see progress and strengths, add notes and offer check-up times.',
};

export function tmPick(b) {
  $$('#tmr .cg-a').forEach(x => {
    x.classList.toggle('on', x === b);
    x.setAttribute('aria-checked', x === b);
  });
  const h = $('#tmrh');
  if (h) h.textContent = TM_HINT[b.dataset.r] || '';
}
