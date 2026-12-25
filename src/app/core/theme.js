import { $, $$, FINE, REDUCED, lsGet, lsSet } from './dom.js';
import { ic } from './icons.js';
import { P } from './state.js';
import { styleMenu } from './style-menu.js';
import { LIGHT_ONLY } from '../../shared/older';

const night = matchMedia('(prefers-color-scheme: dark)');

/** What the family chose, or else what the phone or computer is set to. The page always carries the answer. */
export function applyTheme() {
  const s = lsGet('ll.theme');
  document.documentElement.dataset.theme = LIGHT_ONLY ? 'light' : s === 'light' || s === 'dark' ? s : night.matches ? 'dark' : 'light';
}

export const isDark = () => document.documentElement.dataset.theme === 'dark';

export function setTheme(v) {
  if (LIGHT_ONLY) return;
  lsSet('ll.theme', v);
  applyTheme();
  themeSync();
}

export function themeSync() {
  // the bar of the browser takes the colour of the page
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  if (bg) $('meta[name="theme-color"]')?.setAttribute('content', bg);
  $('#themebtn').innerHTML = ic(isDark() ? 'sun' : 'moon');
  $('#themebtn').hidden = LIGHT_ONLY;
  themeHooks.forEach(f => {
    try {
      f();
    } catch (e) {}
  });
}

export const themeHooks = [];

export const STYLES = [
  ['sunmoon', 'Sun & Moon', 'Sun, moon and rainbow', ['#2f8a5b', '#a9d9f3', '#ffe27a', '#1b2358']],
  ['classic', 'Classic', 'Simple and calm', ['#3f7a58', '#f6f8f1', '#ffd884', '#ec8068']],
  ['meadow', 'Meadow', 'Sky, hills and clouds', ['#2f8a5b', '#8ecbf0', '#ffd45e', '#92d27c']],
  ['candy', 'Candy Cloud', 'Pink, peach and sparkles', ['#c0407c', '#ffbfdc', '#ffd36b', '#a8e6b6']],
  ['lagoon', 'Lagoon', 'Aqua, sand and bubbles', ['#0f7f96', '#72d2ea', '#ffd37a', '#f5e4b2']],
];

export const styleKey = () => {
  const v = document.documentElement.dataset.style;
  return STYLES.some(x => x[0] === v) ? v : 'classic';
};

export function setStyle(v) {
  document.documentElement.dataset.style = v;
  lsSet('ll.style', v);
  themeSync();
  styleMenu();
}

export const satVal = p => {
  p = p || {};
  let v = p.sat;
  if (v === 'low') v = 55;
  else if (v === 'high') v = 150;
  else if (v === 'mid' || v == null) v = p.soft ? 55 : 100;
  v = +v;
  return isFinite(v) ? Math.max(20, Math.min(200, Math.round(v))) : 100;
};

export function applySat(p, v) {
  v = v == null ? satVal(p) : v;
  /* 100 means the colours as they are: no filter, so nothing has to be drawn twice */
  document.documentElement.style.filter = [v !== 100 && `saturate(${(v / 100).toFixed(2)})`, p && p.contrast && 'contrast(1.16)']
    .filter(Boolean)
    .join(' ');
  document.documentElement.dataset.sat = v < 100 ? 'low' : v > 100 ? 'high' : 'mid';
}

export function applyA11y() {
  const p = (P && P.prefs) || {};
  document.body.classList.toggle('dys', !!p.dys);
  document.body.classList.toggle('big', !!p.big);
  document.body.classList.toggle('noanim', !!p.calm);
  applySat(p);
  document.documentElement.dataset.contrast = p.contrast ? '1' : '0';
}

export const calmMotion = () => REDUCED || !!(P && P.prefs && P.prefs.calm);

let IO = null;

export function reveal(root) {
  if (!calmMotion())
    $$('.rv', root).forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.top > innerHeight * 0.92) {
        el.classList.add('pre');
        IO.observe(el);
      }
    });
  setTimeout(() => $$('.pre', root).forEach(e => e.classList.remove('pre')), 3500);
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      $$('.meter>i[data-w]', root).forEach(i => (i.style.width = i.dataset.w + '%'));
      $$('circle[data-ring]', root).forEach(c => {
        const L = +c.getAttribute('r') * 2 * Math.PI;
        c.style.strokeDashoffset = L * (1 - c.dataset.ring / 100);
      });
    }),
  );
}

export function init() {
  {
    const v = lsGet('ll.style');
    document.documentElement.dataset.style = STYLES.some(x => x[0] === v) ? v : 'classic';
  }
  applyTheme();
  night.addEventListener?.('change', () => {
    applyTheme();
    themeSync();
  });
  IO = new IntersectionObserver(
    es =>
      es.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.remove('pre');
          IO.unobserve(e.target);
        }
      }),
    { threshold: 0.12 },
  );
  if (FINE)
    addEventListener(
      'pointermove',
      e => {
        const c = e.target.closest && e.target.closest('.card.glow');
        if (c) {
          const r = c.getBoundingClientRect();
          c.style.setProperty('--mx', e.clientX - r.left + 'px');
          c.style.setProperty('--my', e.clientY - r.top + 'px');
        }
      },
      { passive: true },
    );
}
