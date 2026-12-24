import { SET_REDRAW } from '../account/settings.js';
import { calmOpen } from '../billing/trial.js';
import { nfyAdd } from '../care/alerts.js';
import { careDraw } from '../care/overview.js';
import { pip } from '../core/buddy.js';
import { $, esc, toast } from '../core/dom.js';
import { save } from '../core/progress.js';
import { go } from '../core/router.js';
import { cur } from '../core/routes.js';
import { G, P, session } from '../core/state.js';
import { tr } from '../i18n/translate.js';
import { stopSay } from '../voice/playback.js';
import { say } from '../voice/say.js';

/* ---- Screen breaks: after a set amount of screen time the app pauses for a rest. Parents choose how often and how long. ---- */
const BRK_EVERY = [
  [10, '10 min'],
  [15, '15 min'],
  [20, '20 min'],
  [30, '30 min'],
  [45, '45 min'],
  [60, '1 hour'],
  [120, '2 hours'],
];

const BRK_LEN = [
  [5, '5 min'],
  [15, '15 min'],
  [30, '30 min'],
  [60, '1 hour'],
  [120, '2 hours'],
  [180, '3 hours'],
  [300, '5 hours'],
  [-1, 'Until tomorrow'],
];

const brkLenMs = c => {
  if (c.len > 0) return c.len * 60000;
  const t = new Date();
  t.setHours(24, 0, 0, 0);
  return t - Date.now();
};

const brkCfg = () => Object.assign({ on: false, every: 60, len: 15, unlock: true }, (P && P.brk) || {});

const brkState = () => (G ? G.brk || (G.brk = { u: 0, end: 0 }) : { u: 0, end: 0 });

export function breakSetHTML() {
  const c = brkCfg(),
    st = brkState(),
    left = Math.max(0, Math.ceil((st.end - Date.now()) / 60000)),
    leftS = left >= 60 ? Math.floor(left / 60) + ' h ' + (left % 60) + ' min' : left + ' min',
    nx = Math.max(0, Math.ceil(c.every - (st.u || 0) / 60));
  return `<section class="gr-sec" id="brkSec"><div class="gr-sh"><span class="gr-n">2</span><div><h3>Screen breaks</h3><p class="muted small">After some screen time, the app pauses so ${esc(P.name)} can rest their eyes and move. It starts again by itself when the break ends.</p></div></div>
   <label class="row" style="gap:14px;flex-wrap:nowrap;cursor:pointer"><input type="checkbox" id="brkOn" role="switch" ${c.on ? 'checked' : ''}><b>Use screen breaks</b></label>
   <div class="brk-sl"><label for="brkE"><b>Screen time before a break</b><output id="brkEo">${brkFmt(c.every)}</output></label><input type="range" id="brkE" min="0" max="${BRK_USE.length - 1}" step="1" value="${brkIdx(BRK_USE, c.every)}" aria-valuetext="${brkFmt(c.every)}"><div class="brk-ticks"><span>5 min</span><span>2 h</span></div></div>
   <div class="brk-sl"><label for="brkL"><b>Each break lasts</b><output id="brkLo">${brkFmt(c.len)}</output></label><input type="range" id="brkL" min="0" max="${BRK_REST.length - 1}" step="1" value="${brkIdx(BRK_REST, c.len)}" aria-valuetext="${brkFmt(c.len)}"><div class="brk-ticks"><span>5 min</span><span>Until tomorrow</span></div></div>
   <p class="muted small" style="margin:0">During a break the whole app for ${esc(P.name)} is paused. Only the grown-up area (Care Circle) still opens.</p>
   ${c.on && !(st.end > Date.now()) ? `<div class="brk-use"><div class="brk-bar"><i style="width:${Math.min(100, Math.round(((st.u || 0) / 60 / c.every) * 100))}%"></i></div><small class="muted">${Math.floor((st.u || 0) / 60)} of ${c.every} min used. Next break in about ${nx} min of screen time.</small></div>` : ''}
   <div class="row" style="gap:10px">${st.end > Date.now() ? `<span class="chip sun">On a break: ${leftS} left</span><button class="btn sm" id="brkEnd">End the break now</button>` : c.on ? `<button class="btn sm ghost" id="brkNow">Start a break now</button>` : ''}<span class="muted small" id="brkM" aria-live="polite"></span></div></section>`;
}

const BRK_USE = [5, 10, 15, 20, 25, 30, 40, 45, 60, 75, 90, 105, 120];

const BRK_REST = [5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240, 300, -1];

const brkIdx = (arr, v) => {
  let b = 0;
  arr.forEach((x, i) => {
    if (Math.abs(x - v) < Math.abs(arr[b] - v) || x === v) b = i;
  });
  return b;
};

const brkFmt = m =>
  m < 0 ? tr('Until tomorrow') : m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '');

export function breakSetBind() {
  const sec = $('#brkSec');
  if (!sec) return;
  const upd = k => {
    P.brk = Object.assign(brkCfg(), k);
    save(true);
    const m = $('#brkM');
    if (m) m.textContent = tr('Saved.');
  };
  $('#brkOn').onchange = e => {
    upd({ on: e.target.checked });
    (SET_REDRAW || careDraw)();
  };
  const sl = (id, arr, key) => {
    const r = $('#' + id),
      o = $('#' + id + 'o');
    if (!r) return;
    const show = () => {
      const v = arr[+r.value];
      o.textContent = brkFmt(v);
      r.setAttribute('aria-valuetext', brkFmt(v));
      r.style.setProperty('--p', (+r.value / (arr.length - 1)) * 100 + '%');
    };
    show();
    r.oninput = show;
    r.onchange = () => {
      upd({ [key]: arr[+r.value] });
      const st = brkState(),
        ev = brkCfg().every;
      if (key === 'every' && st.u >= ev * 60) st.u = Math.max(0, ev * 60 - 30);
      const us = $('.brk-use small'),
        bar = $('.brk-bar i');
      if (us)
        us.textContent = tr(
          `${Math.floor((st.u || 0) / 60)} of ${ev} min used. Next break in about ${Math.max(0, Math.ceil(ev - (st.u || 0) / 60))} min of screen time.`,
        );
      if (bar) bar.style.width = Math.min(100, Math.round(((st.u || 0) / 60 / ev) * 100)) + '%';
    };
  };
  sl('brkE', BRK_USE, 'every');
  sl('brkL', BRK_REST, 'len');
  const bn = $('#brkNow');
  if (bn)
    bn.onclick = () => {
      const c = brkCfg(),
        st = brkState();
      st.u = 0;
      st.tot = brkLenMs(c);
      st.end = Date.now() + st.tot;
      save(true);
      toast(tr('Break started. It shows on the child screens.'));
      (SET_REDRAW || careDraw)();
    };
  const e = $('#brkEnd');
  if (e)
    e.onclick = () => {
      const st = brkState();
      st.end = 0;
      st.u = 0;
      save(true);
      const o = $('#brkov');
      if (o) o.remove();
      (SET_REDRAW || careDraw)();
      toast(tr('The break is over.'));
    };
}

const BRK_SKIP = [
  'welcome',
  'auth',
  'onboard',
  'pick',
  'who',
  'care',
  'profile',
  'pricing',
  'privacy',
  'terms',
  'refunds',
  'cookies',
  'home',
  'team',
];

let brkLast = 0;

function breakTick() {
  const now = Date.now(),
    dt = brkLast ? Math.min(5, Math.round((now - brkLast) / 1000)) : 1;
  brkLast = now;
  if (!session || !G || !P || document.hidden) return;
  const c = brkCfg(),
    st = brkState();
  if (!c.on) {
    if (st.end) st.end = 0;
    return;
  }
  if (st.end > Date.now()) {
    breakShow();
    return;
  }
  if (BRK_SKIP.includes(cur) || calmOpen) return;
  st.u = (st.u || 0) + dt;
  if (st.u % 15 < dt) save();
  if (st.u >= c.every * 60) {
    st.u = 0;
    st.tot = brkLenMs(c);
    st.end = Date.now() + st.tot;
    save(true);
    try {
      nfyAdd('time', `${P.name} started a screen break (${(BRK_LEN.find(x => x[0] === c.len) || [0, c.len + ' min'])[1]}).`);
    } catch (e) {}
    breakShow();
  }
}

function breakShow() {
  const st = brkState();
  let ov = $('#brkov');
  if (!(st.end > Date.now()) || BRK_SKIP.includes(cur)) {
    if (ov) ov.remove();
    return;
  }
  const c = brkCfg(),
    left = Math.max(0, st.end - Date.now()),
    tot = st.tot || brkLenMs(c) || 1,
    hh = Math.floor(left / 3600000),
    mm = Math.floor(left / 60000) % 60,
    ss = Math.floor(left / 1000) % 60;
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'brkov';
    ov.className = 'brkov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', 'Screen break');
    ov.innerHTML = `<div class="brk-card"><div class="brk-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="10"/><circle class="brk-arc" cx="60" cy="60" r="52" fill="none" stroke="#ffd23f" stroke-width="10" stroke-linecap="round" stroke-dasharray="326.7" transform="rotate(-90 60 60)"/></svg><b id="brkT"></b></div>
     <h2>${tr('Screen break')}</h2><p>${tr('Rest your eyes. The app comes back by itself.')}</p>
     <div class="brk-tips">${[
       ['👀', 'Look far away'],
       ['🙆', 'Stretch'],
       ['💧', 'Drink water'],
       ['🚶', 'Walk around'],
     ]
       .map(([e, t], i) => `<div style="--i:${i}"><span>${e}</span><small>${tr(t)}</small></div>`)
       .join('')}</div>
     <div class="brk-pip" aria-hidden="true">${pip(80)}<span class="brk-z">z z z</span></div>
     <button class="btn ghost" id="brkG">${tr('A grown-up can end the break')}</button></div>`;
    document.body.appendChild(ov);
    $('#brkG', ov).onclick = () => {
      ov.remove();
      go('care');
    };
    try {
      stopSay();
    } catch (e) {}
    try {
      say(tr('Time for a screen break. Rest your eyes and stretch.'));
    } catch (e) {}
  }
  $('#brkT', ov).textContent = (hh ? hh + ':' + String(mm).padStart(2, '0') : mm) + ':' + String(ss).padStart(2, '0');
  $('.brk-arc', ov).style.strokeDashoffset = (326.7 * (1 - left / tot)).toFixed(1);
}

export function init() {
  setInterval(() => {
    try {
      breakTick();
      if ($('#brkov')) breakShow();
    } catch (e) {}
  }, 1000);
}
