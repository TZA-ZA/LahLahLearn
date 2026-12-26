/* The page-turning book of every story and every topic of Our World: a cover, pages that fold at the corner, and a voice
   that reads each page and turns it. The pictures of a story are short films. */
import { calmOpen } from '../calm/state.js';
import { $, $$, esc } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { P } from '../core/state.js';
import { tr } from '../i18n/translate.js';
import { setPipTalk } from '../pip/config.js';
import { sfxPop } from '../sound/effects.js';
import { WEMO, WTOP, wico } from '../world/goals-data.js';
import { tell } from '../../features/kit/voice';

/* the fold: the line halfway between the corner's rest and where it is; the flap is the page mirrored across it */
function bkFold(turn, w, h) {
  const x0 = turn.dir === 1 ? w : 0,
    page = [
      { x: x0, y: 0 },
      { x: x0 + w, y: 0 },
      { x: x0 + w, y: h },
      { x: x0, y: h },
    ];
  const dx = turn.at.x - turn.corner.x,
    dy = turn.at.y - turn.corner.y,
    l = Math.hypot(dx, dy);
  if (l < 0.5) return null;
  const n = { x: dx / l, y: dy / l },
    m = { x: (turn.corner.x + turn.at.x) / 2, y: (turn.corner.y + turn.at.y) / 2 };
  const clip = neg => {
    const side = p => {
      const d = (p.x - m.x) * n.x + (p.y - m.y) * n.y;
      return neg ? -d : d;
    };
    const o = [];
    for (let i = 0; i < 4; i++) {
      const a = page[i],
        b = page[(i + 1) % 4],
        da = side(a),
        db = side(b);
      if (da >= 0) o.push(a);
      if (da >= 0 !== db >= 0) {
        const t = da / (da - db);
        o.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      }
    }
    return o;
  };
  const poly = pts =>
    pts.length ? `polygon(${pts.map(p => `${(p.x - x0).toFixed(2)}px ${p.y.toFixed(2)}px`).join(',')})` : 'polygon(0 0)';
  const a = 1 - 2 * n.x * n.x,
    bc = -2 * n.x * n.y,
    dd = 1 - 2 * n.y * n.y,
    k = 2 * (m.x * n.x + m.y * n.y),
    e = a * x0 + k * n.x - x0,
    f = bc * x0 + k * n.y;
  return { front: poly(clip(false)), flap: poly(clip(true)), mx: `matrix(${a},${bc},${bc},${dd},${e},${f})`, pr: Math.min(1, l / (2 * w)) };
}

/* host: an empty element of the page. cfg: {title, pages, backLabel, onBack, read, onRead, endLabel, onEnd}. A page is a
   function that gives its HTML; `live` is false while the page is turning. Returns a function that closes the book. */
export function flipBook(host, cfg) {
  const pages = cfg.pages,
    chev = d =>
      `<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  host.innerHTML = `<div class="wrap bk-wrap"><div class="bk-top"><button class="btn kq-back" id="bkBack"><span style="display:inline-flex;transform:rotate(180deg)">${ic('arrow', 20)}</span> ${tr('Back')}</button><h2>${esc(cfg.title)}</h2>
   <button class="btn sm bk-rd" id="bkRd">${ic('vol', 16)} <span></span></button></div>
   <div class="bk-frame" id="bkF"><div class="bk-shift" id="bkS"><div class="bk${cfg.films ? ' film' : ''}" id="bk"></div></div></div>
   <div class="bk-nav"><button class="bk-nb" id="bkP" aria-label="${tr('Previous page')}">${chev('M10 4 6 8l4 4')}</button><span id="bkC" class="tn" aria-live="polite"></span><button class="bk-nb" id="bkN" aria-label="${tr('Next page')}">${chev('m6 4 4 4-4 4')}</button></div>${cfg.endLabel ? `<div class="bk-end" id="bkEnd" hidden><button class="btn pri lg" id="bkEndB">${esc(cfg.endLabel)} ${ic('arrow', 18)}</button></div>` : ''}</div>`;
  const F = $('#bkF'),
    S = $('#bkS'),
    B = $('#bk');
  let single = false,
    spread = 0,
    turn = null,
    size = { w: 0, h: 0 },
    anim = 0,
    committing = false,
    press = null,
    dead = false,
    readOn = cfg.read !== false,
    rdId = 0,
    heading = null;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const spreads = () => (single ? pages.length : Math.floor(pages.length / 2) + 1);
  const layers = (sp, dir) => {
    if (single) {
      if (dir === 1) return { right: pages[sp + 1], turning: pages[sp], back: () => '' };
      if (dir === -1) return { right: pages[sp], back: pages[sp - 1] };
      return { right: pages[sp] };
    }
    const L = s => (s > 0 ? pages[2 * s - 1] : undefined),
      Rr = s => pages[2 * s];
    if (!dir) return { left: L(sp), right: Rr(sp) };
    const t = sp + dir;
    return dir === 1
      ? { left: L(sp), right: Rr(t), turning: Rr(sp), back: L(t) }
      : { left: L(t), right: Rr(sp), turning: L(sp), back: Rr(t) };
  };
  const paper = (side, html, live = false, cls = '') =>
    `<div class="bk-pp ${side} ${cls}"><div class="bk-in${cls.includes('flap') ? ' mir' : ''}">${html ? html(live) : ''}</div><span class="bk-gut"></span></div>`;
  let els = {};
  const build = () => {
    if (dead || !B.isConnected) return;
    const ly = layers(spread, turn && turn.dir);
    B.innerHTML =
      (ly.left !== undefined ? paper('left', ly.left, !turn) : '') +
      (ly.right !== undefined ? paper('right', ly.right, !turn) : '') +
      (turn && ly.turning !== undefined ? paper(turn.dir === 1 ? 'right' : 'left', ly.turning, false, 'turn') : '') +
      (turn && ly.back !== undefined ? `<div class="bk-sh">${paper(turn.dir === 1 ? 'right' : 'left', ly.back, false, 'flap')}</div>` : '');
    $$('video', B).forEach(v => {
      v.muted = true;
      v.play().catch(() => {});
    });
    els = { turn: $('.bk-pp.turn', B), flap: $('.bk-pp.flap', B), sh: $('.bk-sh', B) };
    const shift = single
      ? -50
      : (() => {
          const l = layers(heading ?? spread);
          return l.left === undefined ? -25 : l.right === undefined ? 25 : 0;
        })();
    S.style.transform = `translateX(${shift}%)`;
    const first = single ? spread + 1 : Math.max(1, 2 * spread),
      last = single ? spread + 1 : Math.min(pages.length, 2 * spread + 1);
    $('#bkC').textContent = `${first === last ? first : first + '–' + last} / ${pages.length}`;
    $('#bkP').setAttribute('aria-disabled', spread === 0);
    $('#bkN').setAttribute('aria-disabled', spread === spreads() - 1);
    const ce = $('#bkEnd');
    if (ce) ce.hidden = spread !== spreads() - 1;
  };
  const paintFold = () => {
    if (!turn) return;
    const f = bkFold(turn, size.w, size.h);
    if (!f) {
      if (els.turn) els.turn.style.clipPath = '';
      if (els.flap) els.flap.style.visibility = 'hidden';
      return;
    }
    if (els.turn) els.turn.style.clipPath = f.front;
    if (els.flap) {
      els.flap.style.visibility = '';
      els.flap.style.clipPath = f.flap;
      els.flap.style.transform = f.mx;
    }
    if (els.sh) els.sh.style.filter = `drop-shadow(0 ${2 + f.pr * 6}px ${6 + f.pr * 10}px rgba(0,0,0,${0.12 + (1 - f.pr) * 0.1}))`;
  };
  const setTurn = t => {
    const restructure = !turn !== !t || (turn && t && turn.dir !== t.dir);
    turn = t;
    if (restructure) build();
    paintFold();
  };
  const measure = () => {
    const n = F.clientWidth < 560;
    if (n !== single) {
      single = n;
      spread = n ? Math.max(0, 2 * spread - 1) : Math.ceil(spread / 2);
      F.classList.toggle('one', n);
    }
    size = { w: B.clientWidth / 2, h: B.clientHeight };
    build();
  };
  const ro = new ResizeObserver(() => {
    if (!turn) measure();
  });
  ro.observe(F);
  const can = d => (d === 1 ? spread < spreads() - 1 : spread > 0);
  const corner = (d, y) => ({ x: d === 1 ? 2 * size.w : 0, y: y < size.h / 2 ? 0 : size.h });
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    easeOut = t => 1 - Math.pow(1 - t, 3);
  const run = (from, to, complete) => {
    cancelAnimationFrame(anim);
    const s0 = from.at,
      lift = complete ? size.h * 0.14 * (from.corner.y === 0 ? 1 : -1) : 0,
      dur = complete ? 600 : 320,
      t0 = performance.now(),
      nx = spread + from.dir;
    committing = complete;
    if (complete) {
      heading = nx;
      stopRead();
    }
    const f = now => {
      if (dead) return;
      const t = Math.min(1, (now - t0) / dur),
        e = complete ? ease(t) : easeOut(t);
      setTurn({ ...from, at: { x: s0.x + (to.x - s0.x) * e, y: s0.y + (to.y - s0.y) * e + Math.sin(Math.PI * e) * lift } });
      if (t < 1) {
        anim = requestAnimationFrame(f);
        return;
      }
      anim = 0;
      committing = false;
      heading = null;
      if (complete) spread = nx;
      turn = null;
      build();
      if (complete) {
        sfxPop();
        readSpread();
      }
    };
    anim = requestAnimationFrame(f);
  };
  const goDir = d => {
    if (!can(d) || !size.w || committing) return;
    if (reduce) {
      spread += d;
      build();
      readSpread();
      return;
    }
    const c = corner(d, size.h);
    run({ dir: d, corner: c, at: { x: c.x - d, y: c.y - 1 } }, { x: c.x - d * 2 * size.w, y: c.y }, true);
  };
  const loc = e => {
    const r = B.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const reach = (p, c) => {
    const within = (p, c2, r) => {
      const dx = p.x - c2.x,
        dy = p.y - c2.y,
        l = Math.hypot(dx, dy);
      return l <= r ? p : { x: c2.x + (dx / l) * r, y: c2.y + (dy / l) * r };
    };
    return within(within(p, { x: size.w, y: c.y }, size.w), { x: size.w, y: c.y === 0 ? size.h : 0 }, Math.hypot(size.w, size.h));
  };
  B.onpointerdown = e => {
    if (e.button !== 0 || !size.w || committing || e.target.closest('button')) return;
    e.preventDefault();
    const p = loc(e),
      back = single && p.x < size.w * 1.3,
      d = p.x >= size.w && !back ? 1 : -1;
    if (!can(d)) return;
    if (reduce) {
      goDir(d);
      return;
    }
    cancelAnimationFrame(anim);
    anim = 0;
    try {
      B.setPointerCapture(e.pointerId);
    } catch (_) {}
    if (single && d === -1) {
      press = { s: p, drag: false, back: true };
      return;
    }
    press = { s: p, drag: false };
    const c = turn && turn.dir === d ? turn.corner : corner(d, p.y);
    setTurn({ dir: d, corner: c, at: turn && turn.dir === d ? turn.at : c });
  };
  B.onpointermove = e => {
    const p = loc(e);
    if (press && press.back) {
      press.drag = press.drag || Math.hypot(p.x - press.s.x, p.y - press.s.y) > 4;
      return;
    }
    if (press && turn) {
      if (!press.drag && Math.hypot(p.x - press.s.x, p.y - press.s.y) < 4) return;
      press.drag = true;
      setTurn({ ...turn, at: reach(p, turn.corner) });
      return;
    }
    if (e.pointerType === 'mouse' && !anim && !reduce) {
      const d = p.x >= size.w ? 1 : -1,
        c = corner(d, p.y),
        near = can(d) && Math.hypot(p.x - c.x, p.y - c.y) < 64;
      if (!near) {
        if (turn) run(turn, turn.corner, false);
        return;
      }
      const tx = p.x - c.x,
        ty = p.y - c.y,
        l = Math.max(1, Math.hypot(tx, ty)),
        lf = Math.min(34, l * 0.6 + 14);
      setTurn({ dir: d, corner: c, at: reach({ x: c.x + (tx / l) * lf, y: c.y + (ty / l) * lf }, c) });
    }
  };
  B.onpointerup = B.onpointercancel = () => {
    const pr = press;
    press = null;
    if (pr && pr.back) {
      if (!pr.drag) goDir(-1);
      return;
    }
    if (!pr || !turn) return;
    const crossed = turn.dir === 1 ? turn.at.x < size.w : turn.at.x > size.w,
      complete = pr.drag ? crossed : true;
    run(turn, complete ? { x: turn.corner.x - turn.dir * 2 * size.w, y: turn.corner.y } : turn.corner, complete);
  };
  B.onpointerleave = () => {
    if (!press && turn && !anim) run(turn, turn.corner, false);
  };
  $('#bkP').onclick = () => goDir(-1);
  $('#bkN').onclick = () => goDir(1);
  const keys = e => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goDir(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goDir(-1);
    }
  };
  document.addEventListener('keydown', keys);
  /* the app's voice reads, the page being read is lit up */
  let quiet = null;
  const stopRead = () => {
    rdId++;
    quiet?.();
    quiet = null;
    $$('.bk-t.rd', B).forEach(x => x.classList.remove('rd'));
    setPipTalk(0);
  };
  function readSpread() {
    stopRead();
    if (!readOn || dead || calmOpen) return;
    const id = rdId;
    const ts = $$('.bk-pp:not(.turn):not(.flap) .bk-t', B).sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
    let i = 0;
    const next = () => {
      if (id !== rdId || dead) return;
      $$('.bk-t.rd', B).forEach(x => x.classList.remove('rd'));
      if (i >= ts.length) {
        setPipTalk(0);
        if (can(1))
          setTimeout(() => {
            if (id === rdId && readOn && !dead && !turn && !calmOpen && !document.hidden) goDir(1);
          }, 2400);
        return;
      }
      const el = ts[i++];
      el.classList.add('rd');
      setPipTalk(1);
      quiet = tell(el.dataset.say || el.textContent, () => setTimeout(next, 500));
    };
    setTimeout(next, 450);
  }
  const showRead = () => {
    const b = $('#bkRd');
    b.classList.toggle('on', readOn);
    b.setAttribute('aria-pressed', readOn);
    $('span', b).textContent = tr(readOn ? 'Reading to me' : 'Read to me');
  };
  $('#bkRd').onclick = () => {
    readOn = !readOn;
    cfg.onRead?.(readOn);
    showRead();
    if (readOn) readSpread();
    else stopRead();
  };
  $('#bkBack').onclick = cfg.onBack;
  const onCalm = e => {
    if (dead) return;
    if (e.detail && e.detail.on) stopRead();
    else if (readOn && !turn)
      setTimeout(() => {
        if (!dead && !calmOpen) readSpread();
      }, 500);
  };
  addEventListener('ll:calm', onCalm);
  const eb = $('#bkEndB');
  if (eb) eb.onclick = cfg.onEnd;
  showRead();
  measure();
  const first = setTimeout(readSpread, 300);
  return () => {
    if (dead) return;
    clearTimeout(first);
    stopRead();
    dead = true;
    removeEventListener('ll:calm', onCalm);
    cancelAnimationFrame(anim);
    ro.disconnect();
    document.removeEventListener('keydown', keys);
    host.innerHTML = '';
  };
}

/* ---- the pages ---- */
const bkName = () => (P && (P.firstName || String(P.name || '').split(' ')[0])) || '';

/* the front: a picture in a frame, a line of small print and the title */
export const coverPage = (art, over, title, c) => () =>
  `<div class="bk-cover" style="--bc:${c}"><div class="bk-cv-art">${art}</div><p class="bk-lv">${esc(over)}</p><h2 class="bk-t" data-say="${esc(title + '.')}">${esc(title)}</h2><p class="bk-hint">${tr('Tap the corner to turn the page')}</p></div>`;
export const backPage = (words, c) => () =>
  `<div class="bk-cover bk-back" style="--bc:${c}"><p class="bk-fin">${bkName() ? esc(tr(`Well done, ${bkName()}!`)) : tr('Well done!')}</p><p class="bk-hint">${esc(tr(words))}</p></div>`;
export const wordPage = (art, words, i) => live =>
  `<div class="bk-pg">${art(live)}<p class="bk-t" data-say="${esc(words)}">${esc(words)}</p><span class="bk-no">${i + 1}</span></div>`;

const WBG = ['#d8efe4', '#fde8cf', '#dcebfa', '#f6e0ea', '#e7e4fb', '#fff1c4'];

/* a topic of Our World as a book */
export function worldPages(t) {
  const k = WTOP.indexOf(t),
    bg = WBG[k % WBG.length],
    c = ['#3f7a58', '#c47a2c', '#2f7fb0', '#b8507a', '#6a59c4', '#9a7a14'][k % 6],
    pic = WEMO[t.id];
  const art = s =>
    `<div class="bk-art" style="background:${bg}">${pic ? `<span class="bk-emo" aria-hidden="true">${pic}</span>` : ''}<span class="bk-ico${pic ? ' sm' : ''}" aria-hidden="true">${ic(s, 64)}</span></div>`;
  return [
    coverPage(
      `<div class="bk-art" style="background:${bg}">${pic ? `<span class="bk-emo">${pic}</span>` : `<span class="bk-ico">${wico(t.ic, 120)}</span>`}</div>`,
      tr('Our world'),
      tr(t.n),
      c,
    ),
    ...t.slides.map((s, i) => wordPage(() => art(s[0]), tr(s[1]), i)),
    backPage('Ready for a quick quiz?', c),
  ];
}
