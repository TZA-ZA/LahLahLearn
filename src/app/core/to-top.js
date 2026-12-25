import { calmMotion } from './theme.js';

export function init() {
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
    document.documentElement.classList.toggle('down', scrollY > 24);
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
}
