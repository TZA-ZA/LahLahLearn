import { shrink } from '../../shared/mouse';
import { $, $$, esc } from '../core/dom.js';
import { calmMotion } from '../core/theme.js';
import { tr } from '../i18n/translate.js';

/* ---- ScrollVelocity (vanilla port): rows of text that drift and speed up with page scroll; drag to scrub ---- */
export function scrollVelocity(root, o = {}) {
  if (!root) return () => {};
  const { texts = [], velocity = 100, numCopies = 6, damping = 50, stiffness = 400, separator = '', draggable = true } = o;
  root.innerHTML = texts
    .map(
      (t, i) =>
        `<div class="sv-row${i % 2 ? ' alt' : ''}"><div class="sv-tr">${Array.from({ length: numCopies }, () => `<span>${esc(tr(t))}${separator}</span>`).join('')}</div></div>`,
    )
    .join('');
  const rows = $$('.sv-row', root).map((r, i) => ({
    r,
    tr: $('.sv-tr', r),
    x: 0,
    w: 0,
    dir: i % 2 ? -1 : 1,
    base: i % 2 ? -velocity : velocity,
    drag: false,
    sx: 0,
    x0: 0,
  }));
  const measure = () =>
    rows.forEach(o => {
      o.w = o.tr.scrollWidth / numCopies || 1;
      o.x = -o.w * 0.5;
    });
  measure();
  const wrap = (v, w) => {
    const m = ((v % w) + w) % w;
    return m - w;
  };
  let dead = false,
    raf = 0,
    last = performance.now(),
    ly = scrollY,
    s = 0,
    sv = 0;
  const still = calmMotion();
  const paint = () =>
    rows.forEach(o => {
      o.tr.style.transform = `translate3d(${wrap(o.x, o.w)}px,0,0)`;
    });
  paint();
  const offs = [];
  if (draggable)
    rows.forEach(o => {
      const dn = e => {
        o.drag = true;
        o.sx = e.clientX;
        o.x0 = o.x;
        o.r.classList.add('drag');
        try {
          o.r.setPointerCapture(e.pointerId);
        } catch (_) {}
      };
      const mv = e => {
        if (!o.drag) return;
        o.x = o.x0 + (e.clientX - o.sx) / shrink();
        paint();
      };
      const up = () => {
        if (!o.drag) return;
        o.drag = false;
        o.r.classList.remove('drag');
      };
      o.r.addEventListener('pointerdown', dn);
      o.r.addEventListener('pointermove', mv);
      o.r.addEventListener('pointerup', up);
      o.r.addEventListener('pointercancel', up);
      offs.push(() => {
        o.r.removeEventListener('pointerdown', dn);
        o.r.removeEventListener('pointermove', mv);
        o.r.removeEventListener('pointerup', up);
        o.r.removeEventListener('pointercancel', up);
      });
    });
  const rs = () => {
    measure();
    paint();
  };
  addEventListener('resize', rs);
  offs.push(() => removeEventListener('resize', rs));
  if (!still) {
    const loop = now => {
      if (dead) return;
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (dt <= 0) return;
      const raw = (scrollY - ly) / dt;
      ly = scrollY;
      for (let k = 0; k < 4; k++) {
        const h = dt / 4,
          a = stiffness * (raw - s) - damping * sv;
        sv += a * h;
        s += sv * h;
      }
      const vf = Math.max(-2.5, Math.min(2.5, (s / 1000) * 2.5));
      rows.forEach(o => {
        if (vf < -0.02) o.dir = -1;
        else if (vf > 0.02) o.dir = 1;
        if (o.drag) return;
        let d = o.dir * o.base * dt;
        d += o.dir * d * vf;
        o.x += d;
      });
      paint();
    };
    raf = requestAnimationFrame(loop);
  }
  return () => {
    dead = true;
    cancelAnimationFrame(raf);
    offs.forEach(f => {
      try {
        f();
      } catch (e) {}
    });
  };
}

/* ---- Care Circle: calm, grown-up layout with the section wheel ---- */
let careWheel = null;

export function careUnpro() {
  document.body.classList.remove('carepro');
  if (careWheel) {
    try {
      careWheel.destroy();
    } catch (e) {}
    careWheel = null;
  }
}
