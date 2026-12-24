import { $, $$ } from '../core/dom.js';
import { calmMotion } from '../core/theme.js';

export function init() {
  /* ---- Apple-style dock: icons grow as the pointer passes over them (desktop) ---- */
  (function macDock() {
    const fine = (() => {
      try {
        return matchMedia('(hover:hover) and (pointer:fine)').matches;
      } catch (e) {
        return false;
      }
    })();
    const dk = $('#dock');
    if (!dk || !fine) return;
    dk.classList.add('mac');
    const BASE = 46,
      MAX = 78,
      DIST = 150,
      sz = new WeakMap();
    let mx = null,
      raf = 0;
    const tick = () => {
      raf = 0;
      let busy = false;
      $$('.dk', dk).forEach(b => {
        const r = b.getBoundingClientRect(),
          cx = r.left + r.width / 2;
        const tgt = mx == null || calmMotion() ? BASE : BASE + (MAX - BASE) * Math.max(0, 1 - Math.abs(mx - cx) / DIST);
        const o = sz.get(b) || { s: BASE, v: 0 };
        const a = 150 * (tgt - o.s) - 12 * o.v;
        o.v += a * 0.016;
        o.s += o.v * 0.016;
        if (Math.abs(tgt - o.s) < 0.05 && Math.abs(o.v) < 0.05) {
          o.s = tgt;
          o.v = 0;
        } else busy = true;
        sz.set(b, o);
        b.style.setProperty('--s', o.s.toFixed(2) + 'px');
      });
      if (busy) raf = requestAnimationFrame(tick);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    dk.addEventListener('pointermove', e => {
      mx = e.clientX;
      kick();
    });
    dk.addEventListener('pointerleave', () => {
      mx = null;
      kick();
    });
  })();
}
