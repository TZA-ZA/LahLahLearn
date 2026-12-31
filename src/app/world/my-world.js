import { $, $$, esc } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { today } from '../core/progress.js';
import { go } from '../core/router.js';
import { R } from '../core/routes.js';
import { G, P, session } from '../core/state.js';
import { tr } from '../i18n/translate.js';
import { curNext } from '../learn/course-state.js';
import { lvSimple } from '../learn/learn-page.js';
import { say } from '../voice/say.js';
import { cityOpen } from './city-bridge.js';

/* ---- My World opens after learning: one finished lesson each day unlocks 3D World and 3D Journey until midnight ---- */
export const QXM = {
  ok: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  no: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 7v6" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="17.5" r="1.8" fill="currentColor"/></svg>',
};

/* 3D World and 3D Journey open once a lesson is done that day, for every signed-in family, kids view or parent view */
const playGateOn = () => !!(session && P && G);

export const playLocked = () => playGateOn() && today().lessons < 1;

export function playGate() {
  const nx = (() => {
    try {
      return curNext();
    } catch (e) {
      return null;
    }
  })();
  const stp = (n, icn, t, on) =>
    `<li class="${on ? 'on' : ''}"><span class="pgl-n">${n}</span><span class="pgl-ic">${ic(icn, 22)}</span><b>${tr(t)}</b></li>`;
  $('#page').innerHTML = `<div class="wrap pg-lock"><div class="pgl-card">
   <svg class="pgl-svg" viewBox="0 0 260 150" aria-hidden="true"><defs><linearGradient id="pglSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7f0fb"/><stop offset="1" stop-color="#9fd6ee"/></linearGradient></defs>
    <rect x="0" y="0" width="260" height="150" rx="22" fill="url(#pglSea)"/><ellipse cx="120" cy="118" rx="86" ry="18" fill="#f1e1b6"/><ellipse cx="120" cy="112" rx="70" ry="12" fill="#a9d98f"/>
    <path d="M118 112c2-24 0-44-6-60" stroke="#8a6a46" stroke-width="7" fill="none" stroke-linecap="round"/><g fill="#5fae5b"><path d="M112 52c-16-10-34-8-44 2 14-2 28 0 44-2z"/><path d="M112 52c-4-16-18-26-32-24 12 6 22 14 32 24z"/><path d="M112 52c10-14 28-18 40-12-14 2-26 6-40 12z"/><path d="M112 52c16-4 32 4 38 16-12-6-24-10-38-16z"/></g>
    <g transform="translate(184 64)"><path d="M10 26v-10a14 14 0 0 1 28 0v10" fill="none" stroke="#7d8794" stroke-width="7" stroke-linecap="round"/><rect x="0" y="24" width="48" height="38" rx="9" fill="#f4b740"/><circle cx="24" cy="40" r="5" fill="#8a5a12"/><rect x="21.5" y="42" width="5" height="10" rx="2.5" fill="#8a5a12"/></g></svg>
   <h1>${tr('Learn first, then play')}</h1><p class="muted">${tr('Finish one lesson today and My World opens until tomorrow.')}</p>
   <ol class="pgl-steps">${stp(1, 'book', 'Do a lesson', 1)}${stp(2, 'lock', 'Earn the key', 0)}${stp(3, 'globe', 'Play in My World', 0)}</ol>
   <button class="btn pri lg" id="pglGo">${ic('play', 18)} ${nx ? esc(tr(nx.n)) : tr('Start a lesson')}</button><button class="btn ghost" data-go="dashboard">${tr('Back home')}</button></div></div>`;
  $('#pglGo').onclick = () => {
    go(nx ? 'learn-cu-' + nx.id : 'learn');
  };
}

function pageMyworld() {
  if (playLocked()) return playGate();
  const city = cityOpen();
  const opt = [
    [
      'explore-island',
      '3D World',
      'Walk the island trail with your buddy, play at each stop and decorate it with your treasures.',
      `<img src="assets/img/world3d.webp" alt="" loading="lazy" width="960" height="497">`,
      'var(--brand)',
    ],
    [
      'journey',
      '3D Journey',
      'Travel across 12 islands: drive, row a boat, swim, dive and fly a rocket, with learning games at 60 stops.',
      `<img src="assets/img/journey.webp" alt="" loading="lazy" width="960" height="497">`,
      '#2f7fc4',
    ],
    [
      'city',
      '3D City',
      city
        ? 'A real-looking town by the sea: go to school, work, save, then buy a car, a boat or a home. Learn the rules and drive, sail and fly.'
        : 'Opens in the Bloom class. Keep going with your lessons!',
      `<img src="assets/img/city.webp" alt="" loading="lazy" width="960" height="497">`,
      '#14539a',
    ],
  ];
  $('#page').innerHTML = `<div class="wrap mw${lvSimple() ? ' lv-s' : ''}">
   <header class="mw-hd"><span class="es-eb lv-w">My World</span><h1 class="lv-w">Where shall we go?</h1></header>
   <div class="mw-g">${opt.map(([k, n, d, art, c], i) => `<button class="mw-c${k === 'city' ? ' wide' + (city ? '' : ' shut') : ''}" data-go="${k}" style="--c:${c};--i:${i}" aria-label="${esc(n)}"><span class="mw-art">${art}<span class="mw-play" aria-hidden="true"><svg width="40" height="40" viewBox="0 0 24 24">${k === 'city' && !city ? '<path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>' : '<path d="M8 5l11 7-11 7z" fill="currentColor"/>'}</svg></span></span><span class="mw-t"><b>${esc(n)}</b><small class="lv-w">${esc(d)}</small></span></button>`).join('')}</div></div>`;
  $$('.mw-c').forEach(b => {
    let t = 0;
    b.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(t);
      t = setTimeout(() => {
        try {
          if (P && P.prefs.voice) say(b.getAttribute('aria-label'));
        } catch (x) {}
      }, 400);
    });
    b.addEventListener('pointerleave', () => clearTimeout(t));
  });
}

export function init() {
  R.myworld = pageMyworld;
}
