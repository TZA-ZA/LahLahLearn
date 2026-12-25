import { $$, REDUCED, lsGet } from '../core/dom.js';
import { teardowns } from '../core/routes.js';

export const mtFox = () => {
  const k = lsGet('lala_buddy');
  return k === 'cloud' ? 'cloud' : 'fox';
};

export function countUp(root, once) {
  const els = $$('[data-count]', root);
  if (!els.length) return;
  const fin = el => +el.dataset.count + (el.dataset.suf || '');
  const zero = el => {
    el.textContent = '0' + (el.dataset.suf || '');
  };
  const run = el => {
    const to = +el.dataset.count,
      suf = el.dataset.suf || '',
      tok = (el._ct = (el._ct || 0) + 1);
    if (REDUCED) {
      el.textContent = to + suf;
      return;
    }
    let s = null;
    const f = t => {
      if (el._ct !== tok) return;
      if (s === null) s = t;
      const p = Math.min(1, (t - s) / 1500),
        e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(to * e) + suf;
      if (p < 1 && el.isConnected) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  };
  try {
    const io = new IntersectionObserver(
      es =>
        es.forEach(e => {
          const el = e.target;
          if (e.isIntersecting) {
            if (once) {
              if (el._done) return;
              el._done = 1;
            }
            run(el);
          } else if (!once) {
            el._ct = (el._ct || 0) + 1;
            if (!REDUCED) zero(el);
          }
        }),
      { threshold: 0.4 },
    );
    els.forEach(e => io.observe(e));
    teardowns.push(() => io.disconnect());
  } catch (e) {
    els.forEach(el => (el.textContent = fin(el)));
  }
}
