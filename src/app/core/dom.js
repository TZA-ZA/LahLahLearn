import { LIGHT_ONLY } from '../../shared/older';
import { save } from './progress.js';
import { P, session } from './state.js';
import { applyA11y, themeSync } from './theme.js';
import { musSync } from '../sound/music.js';

export const $ = (s, r = document) => r.querySelector(s);

export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const ri = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;

export const pick = a => a[Math.floor(Math.random() * a.length)];

export const shuffle = a => {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export const avg = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);

export const dstr = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

export const todayStr = () => dstr(new Date());

export const yesterStr = () => dstr(new Date(Date.now() - 864e5));

export const fmt = s => {
  s = Math.max(0, Math.floor(s));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
};

export const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

export const FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;

const DEV_KEYS = [
  'll.theme',
  'll.style',
  'lala_buddy',
  'll.wtime',
  'll.voice',
  'll.uisnd',
  'll.singm',
  'll.mute',
  'll.music',
  'll.lang',
  'll.cur',
  'll.am',
  'lala_bgm',
  'll.planTest',
];

let DEV_T = 0;

function devNote(k, v) {
  try {
    if (!DEV_KEYS.includes(k) || typeof P === 'undefined' || !P || typeof session === 'undefined' || !session) return;
    P.prefs = P.prefs || {};
    const d = (P.prefs.dev = P.prefs.dev || {});
    if (d[k] === v) return;
    if (v == null) delete d[k];
    else d[k] = v;
    clearTimeout(DEV_T);
    DEV_T = setTimeout(() => {
      try {
        save(true);
      } catch (e) {}
    }, 400);
  } catch (e) {}
}

export const lsGet = k => {
  try {
    return localStorage.getItem(k);
  } catch (e) {
    return null;
  }
};

export const lsSet = (k, v) => {
  try {
    localStorage.setItem(k, v);
  } catch (e) {}
  devNote(k, v);
};

export const lsDel = k => {
  try {
    localStorage.removeItem(k);
  } catch (e) {}
  devNote(k, null);
};

/* after logging in (or opening the app), put this child's saved settings back on this device */
export let DEV_DONE = '';

export function devRestore() {
  if (!session || !P) return;
  const id = (P.kid || P.name || '') + '';
  if (DEV_DONE === id) return;
  DEV_DONE = id;
  const d = P.prefs && P.prefs.dev;
  if (!d) return;
  let ch = false;
  DEV_KEYS.forEach(k => {
    if (k in d && localStorage.getItem(k) !== d[k]) {
      try {
        localStorage.setItem(k, d[k]);
      } catch (e) {}
      ch = true;
    }
  });
  if (ch) {
    try {
      const t = d['ll.theme'];
      if (LIGHT_ONLY) document.documentElement.dataset.theme = 'light';
      else if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
      else delete document.documentElement.dataset.theme;
    } catch (e) {}
    try {
      const st = d['ll.style'];
      if (st) document.documentElement.dataset.style = st;
    } catch (e) {}
    try {
      applyA11y();
    } catch (e) {}
    try {
      themeSync();
    } catch (e) {}
    try {
      musSync();
    } catch (e) {}
  }
}

export function toast(m) {
  const t = $('#toast');
  t.textContent = m;
  t.classList.add('on');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('on'), 3200);
}

export function set_DEV_DONE(value) {
  return (DEV_DONE = value);
}
