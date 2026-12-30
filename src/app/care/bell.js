import { shrink } from '../../shared/mouse';
import { dateLang } from '../i18n/translate.js';
import { NFK, nfyAdd, nfyAll, nfyList, nfyUnread } from './alerts.js';
import { hurtRows, remove as removeHurt } from '../../features/hurt/inbox';
import { $, $$, dstr, esc, todayStr } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { save, today } from '../core/progress.js';
import { kidMode } from '../core/router.js';
import { G, P, session } from '../core/state.js';

export function nfyBell(ring) {
  const b = $('#pcBell');
  if (!b) return;
  const n = nfyUnread(),
    d = $('.pc-dot', b);
  b.setAttribute('aria-label', n ? `Notifications, ${n} new` : 'Notifications');
  if (d) {
    d.textContent = n > 9 ? '9+' : String(n);
    d.hidden = !n;
  }
  if (ring && n) {
    b.classList.remove('ring');
    void b.offsetWidth;
    b.classList.add('ring');
  }
  if ($('#nfPop')) nfyPaint();
}

export function nfyAgo(t) {
  const s = (Date.now() - t) / 1000;
  if (s < 60) return 'now';
  if (s < 3600) return Math.floor(s / 60) + ' min';
  const d = new Date(t),
    td = new Date();
  if (d.toDateString() === td.toDateString()) return d.toLocaleTimeString(dateLang(), { hour: '2-digit', minute: '2-digit' });
  if (s < 6 * 86400) return d.toLocaleDateString(dateLang(), { weekday: 'short' });
  return d.toLocaleDateString(dateLang(), { day: 'numeric', month: 'short' });
}

/* watches progress every few seconds and turns changes into notifications, so no lesson code needs to know about them */
let NW = null;

function nfyWatch() {
  if (!G || !P || !session) return;
  const d = todayStr(),
    sec = G.mins[d] || 0,
    t = today();
  if (!NW || NW.g !== G) {
    NW = { g: G, les: G.lessons, games: t.games || 0, calm: G.calm, pts: G.pts, streak: G.streak, m5: Math.floor(sec / 300), d, lim: '' };
    const sk = 'll.in.' + (P.kid || P.name || 'k');
    let seen = null;
    try {
      seen = sessionStorage.getItem(sk);
    } catch (e) {}
    if (!seen) {
      try {
        sessionStorage.setItem(sk, '1');
      } catch (e) {}
      if (kidMode()) nfyAdd('in', `${P.name} logged in to learn.`);
    }
    return;
  }
  if (NW.d !== d) {
    NW.d = d;
    NW.m5 = 0;
    NW.games = t.games || 0;
  }
  const nm = P.name;
  G.dl = G.dl || {};
  G.ds = G.ds || {};
  if (G.lessons > NW.les) {
    const n = G.lessons - NW.les;
    G.dl[d] = (G.dl[d] || 0) + n;
    nfyAdd('lesson', `${nm} finished ${n > 1 ? n + ' lessons' : 'a lesson'}.`);
  }
  if ((t.games || 0) > NW.games) {
    G.dl[d] = (G.dl[d] || 0) + ((t.games || 0) - NW.games);
    nfyAdd('game', `${nm} finished a game.`);
  }
  if (G.pts > NW.pts) {
    G.ds[d] = (G.ds[d] || 0) + (G.pts - NW.pts);
    save();
  }
  const m5 = Math.floor(sec / 300);
  if (m5 > NW.m5) {
    nfyAdd('time', `${nm} has learned ${m5 * 5} minutes today.`);
  }
  if (G.calm > NW.calm) nfyAdd('calm', `${nm} took a calm break.`);
  if (G.streak > NW.streak && G.streak > 1) nfyAdd('streak', `${nm} is on a ${G.streak}-day learning streak.`);
  const lim = (P.limit || 0) + (P.bonus && P.bonus.d === d ? P.bonus.m : 0);
  if (P.limit && sec >= lim * 60 && NW.lim !== d) {
    NW.lim = d;
    if (!(G.nfy || []).some(n => n.k === 'limit' && dstr(new Date(n.t)) === d))
      nfyAdd('limit', `${nm} reached today's ${lim}-minute limit.`);
  }
  NW.les = G.lessons;
  NW.games = t.games || 0;
  NW.calm = G.calm;
  NW.pts = G.pts;
  NW.streak = G.streak;
  NW.m5 = m5;
}

/* the bell's panel: a stack of cards that fans out on hover or tap; swipe or press x to clear one */
let nfyOpenAll = false;

export function nfyToggle(force) {
  const ex = $('#nfPop');
  if (ex && force !== true) {
    nfyClose();
    return;
  }
  if (ex) return;
  const b = $('#pcBell');
  if (!b) return;
  const pop = document.createElement('div');
  pop.id = 'nfPop';
  pop.className = 'nf-pop';
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', 'Notifications');
  b.parentElement.appendChild(pop);
  b.setAttribute('aria-expanded', 'true');
  nfyOpenAll = false;
  nfyPaint();
  if (G) {
    G.nfyR = Date.now();
    save();
  }
  setTimeout(() => {
    const d = $('.pc-dot', b);
    if (d) d.hidden = true;
    b.setAttribute('aria-label', 'Notifications');
  }, 600);
  const out = e => {
    if (!pop.contains(e.target) && !b.contains(e.target)) nfyClose();
  };
  const key = e => {
    if (e.key === 'Escape') {
      nfyClose();
      b.focus();
    }
  };
  setTimeout(() => {
    document.addEventListener('pointerdown', out, true);
    document.addEventListener('keydown', key);
  }, 0);
  pop._off = () => {
    document.removeEventListener('pointerdown', out, true);
    document.removeEventListener('keydown', key);
  };
  requestAnimationFrame(() => pop.classList.add('in'));
}

export function nfyClose() {
  const p = $('#nfPop');
  if (!p) return;
  p._off && p._off();
  p.remove();
  const b = $('#pcBell');
  if (b) b.setAttribute('aria-expanded', 'false');
}

function nfyPaint() {
  const pop = $('#nfPop');
  if (!pop) return;
  const list = nfyAll().slice(0, 20),
    n = list.length;
  pop.innerHTML = `<div class="nf-hd"><b>Notifications <span class="tn">${n}</span></b>${n > 1 ? `<button class="nf-tg" id="nfAll" aria-expanded="${nfyOpenAll}">${nfyOpenAll ? 'Show less' : 'Show all'}</button>` : ''}</div>
   ${
     n
       ? `<ol class="nf-st" id="nfSt" aria-label="Notifications">${list
           .map((it, i) => {
             const k = NFK[it.k] || NFK.lesson;
             return `<li class="nf-li" data-id="${it.id}" style="z-index:${n - i}"><div class="nf-sw"><article class="nf-c" tabindex="0" data-k="${it.k}" aria-label="${esc(k[1] + ': ' + it.m)}"><span class="nf-i" aria-hidden="true">${ic(k[0], 16)}</span><span class="nf-tx"><span class="nf-r"><b>${esc(k[1])}</b><time>${nfyAgo(it.t)}</time></span><span class="nf-m">${esc(it.m)}</span></span><button class="nf-x" aria-label="Dismiss: ${esc(it.m)}">${ic('x', 12)}</button></article></div></li>`;
           })
           .join('')}</ol>
   <div class="nf-ft"><button class="nf-tg" id="nfClr">Clear all</button></div>`
       : `<p class="nf-empty">You're all caught up. You'll see a note here when ${esc(P ? P.name : 'your child')} logs in, logs out, finishes a lesson, or learns for another 5 minutes.</p>`
   }`;
  if (!n) return;
  const st = $('#nfSt'),
    lis = $$('.nf-li', st);
  const layout = () => {
    const hs = lis.map(l => l.offsetHeight || 76),
      open =
        nfyOpenAll ||
        (pop.matches(':hover') && matchMedia('(hover:hover)').matches) ||
        (pop.contains(document.activeElement) && document.activeElement !== $('#nfAll'));
    const exp = open && n > 1;
    let y = 0;
    lis.forEach((l, i) => {
      let ty,
        sc = 1,
        op = 1;
      if (exp) {
        ty = y;
        y += hs[i] + 8;
      } else {
        sc = 1 - Math.min(i, 3) * 0.05;
        ty = hs[0] + Math.min(i, 2) * 10 - hs[i] * sc;
        op = i > 2 ? 0 : 1;
        if (i === 0) ty = 0;
      }
      l.style.transform = `translateY(${ty}px) scale(${sc})`;
      l.style.opacity = op;
      l.style.pointerEvents = !exp && i > 0 ? 'none' : '';
      l.classList.toggle('muted', !exp && i > 0);
    });
    st.style.height = (exp ? y - 8 : hs[0] + Math.min(n - 1, 2) * 10) + 'px';
  };
  layout();
  pop.onpointerenter = pop.onpointerleave = () => setTimeout(layout, 0);
  pop.onfocusin = pop.onfocusout = () => setTimeout(layout, 0);
  const all = $('#nfAll');
  if (all)
    all.onclick = () => {
      nfyOpenAll = !nfyOpenAll;
      all.textContent = nfyOpenAll ? 'Show less' : 'Show all';
      all.setAttribute('aria-expanded', nfyOpenAll);
      layout();
    };
  $('#nfClr').onclick = () => {
    const hurt = hurtRows().map(r => r.id);
    if (hurt.length) void removeHurt(hurt);
    if (G) {
      G.nfy = [];
      save();
    }
    nfyPaint();
  };
  const kill = (li, dir) => {
    const id = li.dataset.id,
      sw = $('.nf-sw', li);
    sw.style.transition = 'transform .22s cubic-bezier(.23,1,.32,1),opacity .22s';
    sw.style.transform = `translateX(${dir * 110}%)`;
    sw.style.opacity = 0;
    setTimeout(() => {
      if (id.startsWith('h:')) void removeHurt([id.slice(2)]);
      else if (G) {
        G.nfy = nfyList().filter(x => x.id !== id);
        save();
      }
      nfyPaint();
      const f = $('.nf-c');
      if (f) f.focus({ preventScroll: true });
    }, 200);
  };
  lis.forEach(li => {
    const sw = $('.nf-sw', li),
      card = $('.nf-c', li);
    $('.nf-x', li).onclick = e => {
      e.stopPropagation();
      kill(li, 1);
    };
    card.onkeydown = e => {
      if ((e.key === 'Delete' || e.key === 'Backspace') && !e.repeat) {
        e.preventDefault();
        kill(li, 1);
      }
    };
    card.onclick = () => {
      if (!nfyOpenAll && n > 1 && !li.style.pointerEvents) {
        nfyOpenAll = true;
        if (all) {
          all.textContent = 'Show less';
          all.setAttribute('aria-expanded', 'true');
        }
        layout();
      }
    };
    let dn = null;
    sw.onpointerdown = e => {
      if (e.target.closest('button')) return;
      dn = { x: e.clientX, y: e.clientY, ax: null, s: [] };
      sw.style.transition = 'none';
    };
    sw.onpointermove = e => {
      if (!dn) return;
      const z = shrink(),
        dx = (e.clientX - dn.x) / z,
        dy = (e.clientY - dn.y) / z;
      if (dn.ax === null) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        dn.ax = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        if (dn.ax === 'x')
          try {
            sw.setPointerCapture(e.pointerId);
          } catch (_) {}
      }
      if (dn.ax !== 'x') return;
      dn.s.push([e.timeStamp, dx]);
      if (dn.s.length > 8) dn.s.shift();
      sw.style.transform = `translateX(${dx}px)`;
      sw.style.opacity = Math.max(0.3, 1 - Math.abs(dx) / 240);
    };
    const up = e => {
      if (!dn) return;
      const d = dn;
      dn = null;
      if (d.ax !== 'x') {
        sw.style.transform = '';
        return;
      }
      const dx = (e.clientX - d.x) / shrink(),
        a = d.s[0],
        b = d.s[d.s.length - 1],
        v = a && b && b[0] > a[0] ? (b[1] - a[1]) / (b[0] - a[0]) : 0;
      if (Math.abs(dx) > 90 || (Math.abs(v) > 0.5 && Math.sign(v) === Math.sign(dx))) {
        kill(li, dx > 0 ? 1 : -1);
      } else {
        sw.style.transition = 'transform .35s cubic-bezier(.3,1.4,.5,1),opacity .3s';
        sw.style.transform = '';
        sw.style.opacity = '';
      }
    };
    sw.onpointerup = sw.onpointercancel = up;
  });
}

export function init() {
  setInterval(() => {
    try {
      nfyWatch();
    } catch (e) {}
  }, 2500);
}
