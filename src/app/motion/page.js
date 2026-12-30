import { calmMotion } from '../core/theme.js';

export function init() {
  /* ---- Minimal scroll bar: a slim rail on the right, centred vertically, on every page ---- */
  (function toTop() {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'totop';
    b.setAttribute('aria-label', 'Back to top');
    b.title = 'Back to top';
    b.innerHTML =
      '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 19V5M5.5 11.5L12 5l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    document.body.appendChild(b);
    b.onclick = () => {
      try {
        scrollTo({ top: 0, behavior: calmMotion() ? 'auto' : 'smooth' });
      } catch (e) {
        scrollTo(0, 0);
      }
    };
    let raf = 0;
    const upd = () => {
      raf = 0;
      const h = document.documentElement.scrollHeight - innerHeight;
      b.classList.toggle('on', scrollY > Math.min(600, innerHeight * 0.8) && h > 200);
      const k = h > 0 ? Math.min(1, scrollY / h) : 0;
      b.style.setProperty('--p', (k * 100).toFixed(1));
    };
    addEventListener(
      'scroll',
      () => {
        if (!raf) raf = requestAnimationFrame(upd);
      },
      { passive: true },
    );
    addEventListener('resize', upd);
    addEventListener('hashchange', () => setTimeout(upd, 80));
    upd();
  })();
  (function miniScroll() {
    const rail = document.createElement('div');
    rail.className = 'msb';
    rail.setAttribute('aria-hidden', 'true');
    rail.innerHTML = '<i></i>';
    document.body.appendChild(rail);
    const th = rail.firstChild;
    let hideT = 0,
      drag = null,
      raf = 0;
    const H = () => rail.clientHeight;
    const sync = () => {
      raf = 0;
      const de = document.documentElement,
        max = Math.max(0, de.scrollHeight - innerHeight);
      if (max < 40) {
        rail.classList.remove('on');
        return;
      }
      rail.classList.add('on');
      const h = Math.max(22, H() * Math.min(1, innerHeight / de.scrollHeight)),
        y = (H() - h) * (scrollY / max);
      th.style.height = h + 'px';
      th.style.transform = `translateY(${y}px)`;
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(sync);
      rail.classList.add('act');
      clearTimeout(hideT);
      hideT = setTimeout(() => {
        if (!drag) rail.classList.remove('act');
      }, 1400);
    };
    addEventListener('scroll', wake, { passive: true });
    addEventListener('resize', wake);
    try {
      new ResizeObserver(wake).observe(document.body);
    } catch (e) {
      setInterval(sync, 1500);
    }
    const toY = cy => {
      const r = rail.getBoundingClientRect(),
        de = document.documentElement,
        max = de.scrollHeight - innerHeight,
        h = th.getBoundingClientRect().height,
        p = (cy - r.top - (drag ? drag.off : h / 2)) / Math.max(1, r.height - h);
      scrollTo(0, Math.max(0, Math.min(1, p)) * max);
    };
    rail.addEventListener('pointerdown', e => {
      const tr = th.getBoundingClientRect();
      drag = { off: e.clientY >= tr.top && e.clientY <= tr.bottom ? e.clientY - tr.top : tr.height / 2 };
      rail.classList.add('drag', 'act');
      try {
        rail.setPointerCapture(e.pointerId);
      } catch (_) {}
      toY(e.clientY);
      e.preventDefault();
    });
    rail.addEventListener('pointermove', e => {
      if (drag) toY(e.clientY);
    });
    const end = () => {
      drag = null;
      rail.classList.remove('drag');
      wake();
    };
    rail.addEventListener('pointerup', end);
    rail.addEventListener('pointercancel', end);
    addEventListener('hashchange', () => setTimeout(wake, 80));
    setTimeout(wake, 400);
  })();
}
