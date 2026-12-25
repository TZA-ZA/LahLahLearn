import { sp } from '../core/buddy.js';
import { $, $$, REDUCED, esc } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { R, teardowns } from '../core/routes.js';
import { calmMotion } from '../core/theme.js';
import { countUp } from './mascots.js';
import { LP_STORIES, lpArt, storybook } from './story-art.js';
import { scrollVelocity } from './widgets.js';
import { tr } from '../i18n/translate.js';

export let LOGO_SRC;

function lpScene() {
  const cl = (x, y, s, c) =>
    `<g class="ly" data-f="${c}"><g class="lp-cloud ${s}" style="transform-origin:0 0"><g transform="translate(${x} ${y})"><use href="#lpc" class="lp-cl"/></g></g></g>`;
  const stars = Array.from({ length: 46 }, (_, i) => {
    const a = (i * 97) % 1440,
      b = (i * 53) % 420;
    return `<circle cx="${a}" cy="${b}" r="${(i % 3) * 0.6 + 1}" fill="#fff" opacity="${0.4 + (i % 4) * 0.15}"/>`;
  }).join('');
  return `<svg class="lp-scene" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><g id="lpc"><ellipse cx="90" cy="52" rx="90" ry="26"/><circle cx="62" cy="34" r="30"/><circle cx="112" cy="26" r="38"/><circle cx="150" cy="44" r="24"/></g>
   <radialGradient id="lpg"><stop offset="0" stop-color="#fff3a8" stop-opacity=".9"/><stop offset="1" stop-color="#fff3a8" stop-opacity="0"/></radialGradient></defs>
   <g class="lp-stars">${stars}</g>
   <g class="ly" data-f="6"><g class="lp-sun"><circle cx="1130" cy="210" r="170" fill="url(#lpg)"/><circle cx="1130" cy="210" r="64" fill="#ffe27a"/></g><g class="lp-moon"><circle cx="1130" cy="210" r="120" fill="url(#lpg)" opacity=".4"/><circle cx="1130" cy="210" r="58" fill="#fff6d2"/><circle cx="1112" cy="196" r="10" fill="#eadfae"/><circle cx="1148" cy="226" r="14" fill="#eadfae"/><circle cx="1140" cy="188" r="6" fill="#eadfae"/></g></g>
   ${cl(80, 150, 'a', 14)}${cl(560, 90, 'b', 20)}${cl(960, 330, 'c', 26)}
   <g class="ly" data-f="8"><g class="lp-rb" fill="none" stroke-linecap="round" stroke-width="22" opacity=".62"><path d="M330 640a390 390 0 0 1 780 0" stroke="#ff9f8f"/><path d="M356 640a364 364 0 0 1 728 0" stroke="#ffd36b"/><path d="M382 640a338 338 0 0 1 676 0" stroke="#9fe3b2"/><path d="M408 640a312 312 0 0 1 624 0" stroke="#9ccdf2"/><path d="M434 640a286 286 0 0 1 572 0" stroke="#c9b6f2"/></g></g>
   <g class="ly" data-f="10"><path d="M-220 590L0 560C200 480 430 520 650 568S1100 520 1440 560L1660 590V900H-220Z" fill="var(--lp-h1)"/></g>
   <g class="ly" data-f="18"><path d="M-220 680L0 650C240 580 520 620 760 660S1200 610 1440 650L1660 680V900H-220Z" fill="var(--lp-h2)"/><g fill="var(--lp-h3)" opacity=".8"><circle cx="240" cy="632" r="30"/><rect x="236" y="640" width="8" height="26"/><circle cx="1210" cy="628" r="38"/><rect x="1206" y="636" width="8" height="30"/><circle cx="1262" cy="644" r="24"/></g></g>
   <g class="ly" data-f="28"><path d="M-220 770L0 740C300 680 600 720 860 748S1280 708 1440 740L1660 770V900H-220Z" fill="var(--lp-h3)"/></g></svg>`;
}

function lpFront() {
  const fl = Array.from({ length: 62 }, (_, i) => {
    const x = -1300 + i * 66 + (i % 3) * 14,
      y = 112 + ((i * 37) % 50),
      c = ['#ffd45e', '#ff9ec0', '#fff', '#ffb08a'][i % 4];
    return `<g transform="translate(${x} ${y})"><path d="M0 0v34" stroke="#2f7a52" stroke-width="3"/><circle r="9" fill="${c}"/><circle r="3.5" fill="#f08a3c"/></g>`;
  }).join('');
  return `<svg class="lp-front" viewBox="0 0 1440 270" preserveAspectRatio="xMidYMax meet" overflow="visible" aria-hidden="true"><path d="M-1400 118C-1200 80 -900 108 -600 96S-200 84 0 110C240 70 520 100 760 118S1200 80 1440 100C1700 112 2000 84 2900 104V400H-1400Z" fill="var(--lp-h4)"/>${fl}</svg>`;
}

function lpTypewriter(el, text, delay = 1400, speed = 55) {
  let i = 0,
    t = 0,
    d = 0;
  if (calmMotion() || REDUCED) {
    el.textContent = text;
    el.classList.add('done');
    return () => {};
  }
  const go = () => {
    t = setInterval(() => {
      i++;
      el.firstChild ? (el.firstChild.nodeValue = text.slice(0, i)) : el.prepend(text.slice(0, i));
      if (i >= text.length) {
        clearInterval(t);
        el.classList.add('done');
      }
    }, speed);
  };
  el.textContent = '';
  d = setTimeout(go, delay);
  return () => {
    clearTimeout(d);
    clearInterval(t);
  };
}

function lpCursor() {
  if (!matchMedia('(hover:hover) and (pointer:fine)').matches) return () => {};
  const c = document.createElement('div');
  c.id = 'lpcur';
  c.innerHTML = '<i></i><b></b>';
  document.body.appendChild(c);
  const ring = $('i', c),
    dot = $('b', c);
  let x = 0,
    y = 0,
    rx = 0,
    ry = 0,
    dead = false,
    raf = 0;
  const mv = e => {
    x = e.clientX;
    y = e.clientY;
    ring.classList.add('on');
    const t = e.target.closest && e.target.closest('[data-cur]');
    if (t) {
      ring.classList.add('big');
      ring.textContent = t.dataset.cur;
    } else {
      ring.classList.remove('big');
      ring.textContent = '';
    }
  };
  window.addEventListener('pointermove', mv, { passive: true });
  const lp = () => {
    if (dead) return;
    rx += (x - rx) * 0.18;
    ry += (y - ry) * 0.18;
    ring.style.transform = `translate(${rx}px,${ry}px)`;
    dot.style.transform = `translate(${x}px,${y}px)`;
    raf = requestAnimationFrame(lp);
  };
  lp();
  return () => {
    dead = true;
    cancelAnimationFrame(raf);
    window.removeEventListener('pointermove', mv);
    c.remove();
  };
}

function lpMag(root) {
  const box = $('.lp-mg', root);
  if (!box) return () => {};
  const trk = $('.mg-t', box),
    cards = $$('.mg-c', box),
    bar = $('.lp-bar i', root),
    n = +box.dataset.n,
    flat = calmMotion();
  const sl = cards.map(c => $$('.mg-s', c)),
    mid = (sl[0].length - 1) / 2;
  const cl = (v, a, b) => Math.min(b, Math.max(a, v)),
    wr = (a, b, v) => {
      const r = b - a;
      return ((((v - a) % r) + r) % r) + a;
    };
  let W = 0,
    cw = 300,
    ch = 460,
    gap = 26,
    step = 0,
    L = 0,
    base = 0,
    x = 0,
    tx = 0,
    v = 0,
    sv = 0,
    bend = 0,
    drag = false,
    sx = 0,
    sx0 = 0,
    raf = 0,
    dead = false,
    vis = true,
    t0 = performance.now(),
    snapT = 0,
    still = 0;
  const size = () => {
    const idx = step ? (base - x) / step : 0;
    W = box.clientWidth;
    cw = cl(W * 0.27, 236, 330);
    gap = Math.max(16, cw * 0.09);
    step = cw + gap;
    L = n * step;
    base = W / 2 - cw / 2 - n * step;
    box.style.setProperty('--cw', cw + 'px');
    trk.style.gap = gap + 'px';
    const m = document.createElement('div');
    m.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;width:' + cw + 'px';
    $$('.mg-s:first-child .lp-card', cards[n] ? box : box)
      .slice(n, n * 2)
      .forEach(c => m.appendChild(c.cloneNode(true)));
    box.appendChild(m);
    ch = Math.ceil(Math.max(...$$('.lp-card', m).map(c => c.offsetHeight))) || 460;
    m.remove();
    box.style.setProperty('--ch', ch + 'px');
    box.style.height = ch + 96 + 'px';
    x = tx = base - idx * step;
    still = 0;
  };
  size();
  const snap = () => {
    tx = base + Math.round((tx - base) / step) * step;
  };
  const down = e => {
    if (e.button !== 0) return;
    drag = true;
    box.classList.add('drag');
    sx = e.clientX;
    sx0 = tx;
    clearTimeout(snapT);
    try {
      box.setPointerCapture(e.pointerId);
    } catch (_) {}
  };
  const move = e => {
    if (!drag) return;
    tx = sx0 + (e.clientX - sx) * 1.15;
    still = 0;
  };
  const up = e => {
    if (!drag) return;
    drag = false;
    box.classList.remove('drag');
    snap();
    still = 0;
    try {
      box.releasePointerCapture(e.pointerId);
    } catch (_) {}
  };
  const wheel = e => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    tx -= e.deltaX * 1.15;
    still = 0;
    clearTimeout(snapT);
    snapT = setTimeout(snap, 160);
  };
  const key = e => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      tx -= step;
      still = 0;
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      tx += step;
      still = 0;
    }
  };
  box.addEventListener('pointerdown', down);
  box.addEventListener('pointermove', move);
  box.addEventListener('pointerup', up);
  box.addEventListener('pointercancel', up);
  box.addEventListener('wheel', wheel, { passive: false });
  box.addEventListener('keydown', key);
  $$('[data-car]', root).forEach(
    b =>
      (b.onclick = () => {
        tx = base + Math.round((tx - base) / step) * step - +b.dataset.car * step;
        still = 0;
      }),
  );
  const io =
    'IntersectionObserver' in window
      ? new IntersectionObserver(es => {
          vis = es[0].isIntersecting;
          if (vis) still = 0;
        })
      : null;
  io && io.observe(box);
  const loop = now => {
    if (dead) return;
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.04, (now - t0) / 1000);
    t0 = now;
    if (!vis || dt <= 0) return;
    const px = x;
    for (let i = 0; i < 4; i++) {
      const h = dt / 4,
        a = (95 * (tx - x) - 24 * v) / 0.28;
      v += a * h;
      x += v * h;
    }
    const vel = (x - px) / dt;
    sv += (vel - sv) * Math.min(1, dt * 6);
    bend = flat ? 0 : cl(sv / 70, -100, 100);
    const idle = Math.abs(tx - x) < 0.05 && Math.abs(v) < 0.05 && Math.abs(bend) < 0.02;
    if (idle && still > 2) return;
    still = idle ? still + 1 : 0;
    const lx = wr(-L, 0, x);
    trk.style.transform = `translate3d(${lx}px,0,0)`;
    cards.forEach((c, a) => {
      const cc = lx + a * step + cw / 2,
        d = (cc - W / 2) / (W / 2),
        ad = Math.abs(d);
      c.style.transform = flat
        ? ''
        : `perspective(1200px) translateY(${cl(ad * 30, 0, 44)}px) rotateY(${cl(d * -62, -76, 76)}deg) rotateZ(${bend * 0.08}deg) scale(${cl(1 - ad * 0.15, 0.82, 1)})`;
      c.style.opacity = flat ? 1 : cl(1 - ad * 0.38, 0.48, 1);
      if (!flat && (Math.abs(bend) > 0.01 || c._b))
        sl[a].forEach((q, k) => {
          const o = k - mid;
          q.style.transform = `translateZ(${-Math.abs(bend) * Math.abs(o) * 0.18}px) rotateY(${bend * o * 0.22}deg) skewY(${bend * o * 0.014}deg)`;
        });
      c._b = Math.abs(bend) > 0.01;
    });
    const idx = wr(0, n, (base - x) / step);
    if (bar) bar.style.width = 20 + 80 * Math.min(1, (idx > n - 0.5 ? 0 : idx) / (n - 1)) + '%';
  };
  raf = requestAnimationFrame(loop);
  const rs = () => size();
  addEventListener('resize', rs);
  return () => {
    dead = true;
    cancelAnimationFrame(raf);
    removeEventListener('resize', rs);
    io && io.disconnect();
    clearTimeout(snapT);
  };
}

function lpStory(root) {
  const el = $('.lp-story', root);
  if (!el) return () => {};
  const words = $$('span', el);
  const on = () => {
    const r = el.getBoundingClientRect(),
      h = innerHeight,
      p = Math.max(0, Math.min(1, (h * 0.82 - r.top) / (r.height + h * 0.35)));
    const n = Math.round(p * words.length * 1.05);
    words.forEach((w, i) => w.classList.toggle('on', i < n));
  };
  window.addEventListener('scroll', on, { passive: true });
  on();
  return () => window.removeEventListener('scroll', on);
}

function lpParallax(hero) {
  const ly = $$('.ly', hero);
  let tx = 0,
    ty = 0,
    cx = 0,
    cy = 0,
    raf = 0,
    dead = false,
    idle = 0,
    t0 = performance.now();
  const mv = e => {
    tx = (e.clientX / innerWidth - 0.5) * 2;
    ty = (e.clientY / innerHeight - 0.5) * 2;
    idle = 0;
  };
  window.addEventListener('pointermove', mv, { passive: true });
  const lp = now => {
    if (dead) return;
    const dt = (now - t0) / 1000;
    t0 = now;
    idle += dt;
    if (idle > 3.2) {
      tx = Math.sin(now / 2400) * 0.5;
      ty = Math.cos(now / 3100) * 0.25;
    }
    cx += (tx - cx) * 0.06;
    cy += (ty - cy) * 0.06;
    ly.forEach(l => {
      const f = +l.dataset.f || 10;
      l.style.transform = `translate(${-cx * f * 1.6}px,${-cy * f * 0.7}px)`;
    });
    raf = requestAnimationFrame(lp);
  };
  if (!calmMotion()) raf = requestAnimationFrame(lp);
  return () => {
    dead = true;
    cancelAnimationFrame(raf);
    window.removeEventListener('pointermove', mv);
  };
}

function lpTilt(el) {
  const st = $('.st', el);
  if (!st) return () => {};
  const mv = e => {
    const r = el.getBoundingClientRect(),
      x = (e.clientX - r.left) / r.width - 0.5,
      y = (e.clientY - r.top) / r.height - 0.5;
    st.style.transform = `rotateY(${x * 6}deg) rotateX(${-y * 5}deg) scale(1.02)`;
    $$('[data-d]', st).forEach(n => (n.style.transform = `translate(${x * -+n.dataset.d}px,${y * -+n.dataset.d * 0.6}px)`));
  };
  const lv = () => {
    st.style.transform = '';
    $$('[data-d]', st).forEach(n => (n.style.transform = ''));
  };
  el.addEventListener('pointermove', mv);
  el.addEventListener('pointerleave', lv);
  return () => {
    el.removeEventListener('pointermove', mv);
    el.removeEventListener('pointerleave', lv);
  };
}

const LP_MQ = ['Counting', 'Colours', 'Feelings', 'Letters', 'Patterns', 'Shapes', 'Hand signs', 'Kindness'];

/* ---- Story pictures become ready-made images. Their crayon/paper look comes from SVG turbulence filters, which the browser recalculates on the CPU every time a card moves - and the carousel shows 105 copies that are always moving, which was the main cause of the intro page lag. So each picture is drawn once into a bitmap (with its handwriting font embedded) and reused. ---- */
const LP_ART = { svg: [], png: [], baking: null, isl: null, islSvg: null };

/* the "small island" picture on the intro page (same treatment: drawn once into a bitmap; its little parallax layers are flattened, the whole card still tilts) */
const ISL_ART = () =>
  storybook(
    `<svg viewBox="0 0 800 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><radialGradient id="ig-sea" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="#9ee0ec"/><stop offset="1" stop-color="#5fb4d0" stop-opacity="0"/></radialGradient><radialGradient id="ig-top" cx=".42" cy=".3" r=".75"><stop offset="0" stop-color="#b8e48a"/><stop offset=".6" stop-color="#86c65c"/><stop offset="1" stop-color="#5f9e45"/></radialGradient><linearGradient id="ig-cliff" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b98a5e"/><stop offset=".55" stop-color="#8d6544"/><stop offset="1" stop-color="#5f4532"/></linearGradient><radialGradient id="ig-ball" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#ffb3a6"/><stop offset=".45" stop-color="#e8604f"/><stop offset="1" stop-color="#a8392d"/></radialGradient><radialGradient id="ig-ball2" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#ffe2a8"/><stop offset=".5" stop-color="#f2a531"/><stop offset="1" stop-color="#b8701a"/></radialGradient><linearGradient id="ig-cone" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8fd49c"/><stop offset=".55" stop-color="#4fa565"/><stop offset="1" stop-color="#2f7444"/></linearGradient><radialGradient id="ig-crown" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#8fcf6a"/><stop offset=".6" stop-color="#4f9a3e"/><stop offset="1" stop-color="#2f6a2c"/></radialGradient><radialGradient id="ig-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff3b0" stop-opacity=".95"/><stop offset="1" stop-color="#fff3b0" stop-opacity="0"/></radialGradient><linearGradient id="ig-star" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2a0"/><stop offset="1" stop-color="#f0b429"/></linearGradient><filter id="ig-soft"><feGaussianBlur stdDeviation="6"/></filter><filter id="ig-sh" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter></defs><g data-d="6"><ellipse cx="560" cy="470" rx="420" ry="70" fill="url(#ig-sea)"/><g stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".55" fill="none"><path d="M230 470q20-6 40 0"/><path d="M820 478q20-6 40 0"/><path d="M300 500q24-6 48 0"/><path d="M760 505q24-6 48 0"/></g><ellipse cx="560" cy="462" rx="320" ry="40" fill="#2c6a7f" opacity=".25" filter="url(#ig-soft)"/></g><g data-d="10"><path d="M250 400q0 52 40 64 120 34 270 34t270-34q40-12 40-64z" fill="url(#ig-cliff)"/><g fill="#6f4f38" opacity=".35"><path d="M300 420l14 30 10-26z"/><path d="M470 440l10 34 14-30z"/><path d="M680 436l12 32 12-28z"/></g><ellipse cx="560" cy="400" rx="310" ry="74" fill="url(#ig-top)"/><path d="M290 410q120 40 270 40t270-40" stroke="#4e8a3a" stroke-width="5" fill="none" opacity=".45"/><path d="M330 420q80-30 170-14t140-6 120-10" stroke="#ead8a8" stroke-width="16" fill="none" stroke-linecap="round" opacity=".9"/><path d="M330 420q80-30 170-14t140-6 120-10" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-dasharray="2 14" opacity=".7"/><g fill="#fff" opacity=".9"><circle cx="400" cy="380" r="3"/><circle cx="412" cy="386" r="2.5" fill="#ffd36a"/><circle cx="720" cy="392" r="3" fill="#f6a8c0"/><circle cx="732" cy="384" r="2.5"/><circle cx="640" cy="430" r="3" fill="#c7b4f2"/><circle cx="350" cy="404" r="2.5" fill="#ffd36a"/></g></g><g data-d="16"><ellipse cx="318" cy="380" rx="34" ry="8" fill="#2f5a25" opacity=".35" filter="url(#ig-sh)"/><rect x="312" y="320" width="12" height="60" rx="5" fill="#6b4a32"/><circle cx="318" cy="306" r="36" fill="url(#ig-crown)"/><circle cx="296" cy="324" r="24" fill="url(#ig-crown)"/><circle cx="342" cy="322" r="22" fill="url(#ig-crown)"/><ellipse cx="850" cy="384" rx="26" ry="7" fill="#2f5a25" opacity=".35" filter="url(#ig-sh)"/><rect x="846" y="340" width="9" height="44" rx="4" fill="#6b4a32"/><path d="M850 270l30 52h-60z M850 300l34 56h-68z" fill="url(#ig-cone)"/></g><g data-d="24"><ellipse cx="452" cy="404" rx="38" ry="9" fill="#2f5a25" opacity=".4" filter="url(#ig-sh)"/><circle cx="452" cy="366" r="38" fill="url(#ig-ball)"/><ellipse cx="438" cy="350" rx="12" ry="8" fill="#fff" opacity=".45"/><ellipse cx="560" cy="402" rx="44" ry="9" fill="#2f5a25" opacity=".4" filter="url(#ig-sh)"/><path d="M560 300l44 98q-44 14-88 0z" fill="url(#ig-cone)"/><ellipse cx="560" cy="398" rx="44" ry="8" fill="#3a8a52"/><ellipse cx="662" cy="404" rx="42" ry="9" fill="#2f5a25" opacity=".4" filter="url(#ig-sh)"/><path d="M630 346l34-14 34 14v44l-34 14-34-14z" fill="#5c8fd0"/><path d="M630 346l34 14 34-14-34-14z" fill="#9cc2f0"/><path d="M664 360v44l34-14v-44z" fill="#3f6fae"/><g transform="translate(647 385) skewY(22)"><text x="0" y="0" font-size="26" font-weight="700" fill="#fff" text-anchor="middle" font-family="Fredoka,Nunito,sans-serif">A</text></g><ellipse cx="790" cy="408" rx="28" ry="7" fill="#2f5a25" opacity=".4" filter="url(#ig-sh)"/><circle cx="790" cy="382" r="24" fill="url(#ig-ball2)"/><ellipse cx="782" cy="372" rx="7" ry="5" fill="#fff" opacity=".5"/><ellipse cx="730" cy="430" rx="22" ry="6" fill="#2f5a25" opacity=".35" filter="url(#ig-sh)"/><rect x="712" y="396" width="36" height="34" rx="8" fill="#e8588a"/><rect x="712" y="396" width="36" height="12" rx="6" fill="#f58db0"/><text x="730" y="424" font-size="18" font-weight="700" fill="#fff" text-anchor="middle" font-family="Fredoka,Nunito,sans-serif">3</text></g><g data-d="34"><circle cx="606" cy="232" r="46" fill="url(#ig-glow)"/><path d="M606 206l7.6 15.4 17 2.5-12.3 12 2.9 16.9-15.2-8-15.2 8 2.9-16.9-12.3-12 17-2.5z" fill="url(#ig-star)" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><g fill="#fff"><circle cx="560" cy="210" r="2"/><circle cx="650" cy="200" r="2.5"/><circle cx="640" cy="262" r="1.8"/></g></g><g data-d="40" fill="#fff"><g opacity=".9"><ellipse cx="660" cy="120" rx="64" ry="18"/><circle cx="640" cy="108" r="22"/><circle cx="676" cy="102" r="28"/></g><g opacity=".7"><ellipse cx="500" cy="80" rx="44" ry="13"/><circle cx="510" cy="70" r="18"/></g></g></svg>`,
    { w: 2.2, wob: 4 },
  );

function lpArtSvg(i) {
  if (!LP_ART.svg[i]) {
    const s = LP_STORIES[i];
    let t = lpArt(i, s[3], s[4]);
    if (!/^<svg[^>]*xmlns=/.test(t)) t = t.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    LP_ART.svg[i] = t;
  }
  return LP_ART.svg[i];
}

async function lpArtFont() {
  try {
    const r = await fetch('assets/fonts/patrick-hand-latin-400-normal.woff2');
    if (!r.ok) return '';
    const b = new Uint8Array(await r.arrayBuffer());
    let s = '';
    for (let k = 0; k < b.length; k += 0x8000) s += String.fromCharCode.apply(null, b.subarray(k, k + 0x8000));
    return `<style>@font-face{font-family:'Patrick Hand';src:url(data:font/woff2;base64,${btoa(s)}) format('woff2')}</style>`;
  } catch (e) {
    return '';
  }
}

function lpIslSvg() {
  if (!LP_ART.islSvg) {
    let t = ISL_ART();
    if (!/^<svg[^>]*xmlns=/.test(t)) t = t.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    LP_ART.islSvg = t;
  }
  return LP_ART.islSvg;
}

async function lpBakeOne(svg, font, w, hh) {
  const svgUrl = URL.createObjectURL(new Blob([svg.replace(/^(<svg[^>]*>)/, '$1' + font)], { type: 'image/svg+xml' }));
  try {
    const im = new Image();
    im.src = svgUrl;
    await im.decode();
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = hh;
    cv.getContext('2d').drawImage(im, 0, 0, w, hh);
    const blob = await new Promise(r => cv.toBlob(r, 'image/webp', 0.92));
    if (!blob) throw 0;
    URL.revokeObjectURL(svgUrl);
    return URL.createObjectURL(blob);
  } catch (e) {
    return svgUrl;
  } /* can't bake here: still show it as a plain image (much cheaper than live filters) */
}

function lpArtBake() {
  if (LP_ART.baking) return LP_ART.baking;
  return (LP_ART.baking = (async () => {
    const font = await lpArtFont();
    for (let i = 0; i < LP_STORIES.length; i++) {
      if (!LP_ART.png[i]) LP_ART.png[i] = await lpBakeOne(lpArtSvg(i), font, 800, 620);
      document.querySelectorAll(`img[data-lpart="${i}"]`).forEach(e => (e.src = LP_ART.png[i]));
      await new Promise(r => setTimeout(r, 0));
    }
    if (!LP_ART.isl) LP_ART.isl = await lpBakeOne(lpIslSvg(), font, 1600, 1040);
    document.querySelectorAll('img[data-lpisl]').forEach(e => (e.src = LP_ART.isl));
  })());
}

function pageWelcome() {
  const word = t => {
    t = tr(t);
    const cjk = /[\u4e00-\u9fff]/.test(t);
    return (cjk ? [...t] : t.split(' ')).map(w => `<span>${esc(w)}</span>`).join(cjk ? '' : ' ');
  };
  const rows = [
    ['01', 'Calm', 'Soft colours, slow movement and quiet sound. Nothing jumps out at a child.', 'heart'],
    ['02', 'Clear', 'One idea on each screen, with big buttons and pictures for every word.', 'shape'],
    ['03', 'Kind', 'We praise effort. A child never sees a failure, a score or a red cross.', 'star'],
  ];
  /* each story's art is split into 7 slices x 3 looping copies for the coverflow effect below - compute it once per story instead of 21x, since storybook() is CPU-heavy and was the main cause of the slow first paint.
     the 21 copies (7 slices x 3 loop copies) still each need to SHOW the art, so rather than inlining the ~90-node SVG markup 105 times (5 stories x 21 = thousands of extra DOM nodes to parse/layout at load), we define each story's art once as an SVG <symbol> and every slice just <use>s it - same pixels, a fraction of the DOM nodes */
  const lpArtUse = i =>
    `<img data-lpart="${i}" alt="" aria-hidden="true" draggable="false"${LP_ART.png[i] ? ` src="${LP_ART.png[i]}"` : ''}>`;
  $('#page').innerHTML = `<div class="lp">
   <section class="lp-hero" id="lphero" aria-label="Welcome">${lpScene()}
    <div class="lp-copy"><span class="lp-chip"><i></i><span>${tr('Made for every kind of')}</span> <span class="mpl" data-w="${['learner', 'child', 'family', 'classroom'].map(x => tr(x)).join('|')}">${tr('learner')}</span></span>
     <h1 class="lp-h1"><span class="l1">${sp('Learning at', 100)}</span><em class="l2">${sp('their own pace.', 380)}</em></h1>
     <div class="lp-cta"><button class="btn pri lg mag" data-go="auth-register">Register ${ic('arrow', 18)}</button><button class="btn lg mag" data-go="auth-login">Log in</button></div>
    </div>
    <svg class="lp-spark" viewBox="0 0 100 100" aria-hidden="true"><g>${[
      [8, 22, 1],
      [92, 18, 0.8],
      [14, 64, 0.7],
      [88, 58, 1],
      [30, 10, 0.6],
      [70, 8, 0.7],
    ]
      .map(
        ([x, y, s], i) =>
          `<path class="sk" style="--d:${i * 0.7}s" transform="translate(${x} ${y}) scale(${s * 0.14})" d="M0-10L2.6-3.2 10 0 2.6 3.2 0 10-2.6 3.2-10 0-2.6-3.2z"/>`,
      )
      .join('')}</g></svg>
    <button class="lp-pip" id="lppip" aria-label="Say hello to Pip, Fox and Cloud"><img src="assets/pip/fox-idle.webp" width="440" height="440" alt="" draggable="false"><img src="assets/pip/pip-idle.webp" width="440" height="440" alt="" draggable="false" fetchpriority="high"><img src="assets/pip/cloud-idle.webp" width="440" height="440" alt="" draggable="false"></button>
    <div class="lp-bub" id="lpbub" data-notr aria-live="polite"></div><div class="lp-yay" id="lpyay" aria-hidden="true">Yay!</div>
    ${lpFront()}
    <div class="lp-scroll" aria-hidden="true"><i></i>Scroll</div>
   </section>
   <div class="lp-sv" id="lpsv" aria-hidden="true"></div>
   <section class="lp-sec"><div class="lp-w"><div class="lp-k">Our story</div><p class="lp-story">${word('Every child learns in their own way. We build calm, kind places to learn at their own pace — no rush, no scores, just small steps and a friend beside you.')}</p>
    <div class="lp-stat rv" style="margin-top:clamp(34px,6vw,70px)"><div><b data-count="5" data-suf=" min">0 min</b><span>Short lessons, built for focus</span></div><div><b data-count="71">0</b><span>Hand signs to learn and practise</span></div><div><b data-count="12">0</b><span>Gentle questions at set-up</span></div><div><b data-count="3">0</b><span>Choices on screen, at most</span></div></div></div></section>
   <section class="lp-sec" style="padding-top:0" id="lpstories"><div class="lp-w"><div class="lp-k">What inspired us</div><h2 class="lp-h2 rv">Stories behind every feature.</h2><p class="lp-p rv" style="margin-top:16px">These are the moments we kept thinking about while we built LahLahLearn.</p></div>
    <div class="lp-mg" data-cur="Drag" data-n="${LP_STORIES.length}" tabindex="0" role="region" aria-label="Stories behind every feature. Drag, scroll sideways or use the arrow keys."><div class="mg-t">${[0, 1, 2].map(cp => LP_STORIES.map((s, i) => `<article class="mg-c" ${cp !== 1 ? 'aria-hidden="true"' : ''}>${cp === 1 ? `<span class="sr">${s[0]}. ${s[1]}</span>` : ''}<div class="mg-r">${[0, 1, 2, 3, 4, 5, 6].map(k => `<div class="mg-s" style="--i:${k}" aria-hidden="true"><div class="lp-card"><div class="art">${lpArtUse(i)}</div><div class="tx"><span class="no">STORY 0${i + 1}</span><h3>${s[0]}</h3><p>${s[1]}</p><span class="to">${ic('arrow', 16)} ${s[2]}</span></div></div></div>`).join('')}</div></article>`).join('')).join('')}</div></div>
    <div class="lp-w"><div class="lp-car-ui"><div class="lp-bar"><i></i></div><div class="lp-arr"><button data-car="-1" aria-label="Previous"><span style="display:inline-flex;transform:rotate(180deg)">${ic('arrow', 20)}</span></button><button data-car="1" aria-label="Next">${ic('arrow', 20)}</button></div></div></div></div></div></section>
   <section class="lp-sec" style="padding-top:clamp(36px,5vw,72px)"><div class="lp-w"><div class="lp-k">What we believe</div><h2 class="lp-h2 rv" style="margin-bottom:clamp(28px,5vw,56px)">Three ideas, in everything we make.</h2>
    <div class="lp-bel">${rows.map(r => `<div class="lp-row rv"><span class="n">${r[0]}</span><h3>${r[1]}</h3><p>${r[2]}</p><span class="ic">${ic(r[3], 24)}</span></div>`).join('')}</div></div></section>
   <section class="lp-sec" style="padding-top:0"><div class="lp-w"><div class="lp-isl rv" id="lpisl"><div class="st"><img class="lpisl-img" data-lpisl alt="" aria-hidden="true" draggable="false"${LP_ART.isl ? ` src="${LP_ART.isl}"` : ''}></div>
    <div class="in"><span class="lp-k" style="color:#2f6a46">My World</span><h2 class="lp-h2">A small island to explore.</h2><p class="lp-p">A new trail every day: three stops, each with a 3D game for numbers, shapes, letters or our world.</p><div class="lp-pills"><span>Numbers and sizes</span><span>Shapes and colours</span><span>Letters and words</span><span>Look and remember</span></div><div><button class="btn pri lg mag" data-go="auth-register">Start exploring ${ic('arrow', 18)}</button></div></div></div></div></section>
   <section class="lp-sec" style="padding-top:0"><div class="lp-w"><div class="lp-k">Meet the crew</div><h2 class="lp-h2 rv" style="margin-bottom:clamp(28px,5vw,52px)">Friends who learn beside you.</h2>
    <div class="lp-crew"><div class="lp-cm rv"><div class="im" id="lpcpip"><img src="assets/pip/pip-idle.webp" width="440" height="440" alt="" loading="lazy" draggable="false"></div><h3>Pip</h3><p>Our leafy guide, always by your side.</p></div><div class="lp-cm rv" style="--d:1"><div class="im" id="lpcfox"><img src="assets/pip/fox-idle.webp" width="440" height="440" alt="" loading="lazy" draggable="false"></div><h3>Fox</h3><p>A cosy little fox who loves a good story.</p></div><div class="lp-cm rv" style="--d:2"><div class="im" id="lpccld"><img src="assets/pip/cloud-idle.webp" width="440" height="440" alt="" loading="lazy" draggable="false"></div><h3>Cloud</h3><p>A sleepy cloud bunny who is great at calm breaks.</p></div></div></div></section>
   <section class="lp-sec" style="padding-top:0"><div class="lp-w"><div class="lp-two"><div><div class="lp-k">For grown-ups</div><h2 class="lp-h2 rv">One calm view for everyone who cares.</h2></div><div class="stack" style="gap:22px"><p class="lp-p rv">The Care Circle turns daily play into clear goals that parents, teachers and therapists can all see. No tests. No scores. Just progress.</p><div class="row rv"><button class="btn pri lg mag" data-go="home">How it works ${ic('arrow', 18)}</button><button class="btn lg mag" data-go="pricing">Plans</button></div></div></div></div></section>
   <section class="lp-sec" style="padding-top:0"><div class="lp-w"><div class="lp-end rv" id="lpend"><svg class="le-rb" viewBox="0 0 800 400" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-width="26"><path d="M50 400a350 350 0 0 1 700 0" stroke="#ff9f8f"/><path d="M84 400a316 316 0 0 1 632 0" stroke="#ffd36b"/><path d="M118 400a282 282 0 0 1 564 0" stroke="#9fe3b2"/><path d="M152 400a248 248 0 0 1 496 0" stroke="#9ccdf2"/><path d="M186 400a214 214 0 0 1 428 0" stroke="#c9b6f2"/></g></svg><svg class="le-sp" viewBox="0 0 100 100" aria-hidden="true">${[
     [10, 20, 1],
     [88, 16, 0.8],
     [22, 62, 0.7],
     [78, 56, 0.9],
     [40, 10, 0.6],
     [62, 12, 0.7],
     [50, 38, 0.5],
   ]
     .map(
       ([x, y, k], i) =>
         `<path class="sk" style="--d:${i * 0.6}s" transform="translate(${x} ${y}) scale(${k * 0.13})" d="M0-10L2.6-3.2 10 0 2.6 3.2 0 10-2.6 3.2-10 0-2.6-3.2z"/>`,
     )
     .join(
       '',
     )}</svg><h2 class="le-h"><span>Every child</span> <span>can do this.</span></h2><p style="margin:0;opacity:.92;max-width:38ch">Start free. Learn at a calm, kind pace.</p><button class="btn sun lg mag" data-go="auth-register">Register ${ic('arrow', 18)}</button><div class="pp2 l" id="lpe1"><img src="assets/img/fox-hello.webp" alt="" draggable="false"></div><div class="pp2 l2" id="lpe3"><img src="assets/img/pip-hello.webp" alt="" draggable="false"></div><div class="pp2 r2" id="lpe4"><img src="assets/img/pip-hello.webp" alt="" draggable="false"></div><div class="pp2 r" id="lpe2"><img src="assets/img/cloud-hello.webp" alt="" draggable="false"></div></div>
    <div class="lp-foot"><div class="lpf-b"><span>&copy; ${new Date().getFullYear()} LahLahLearn. Calm learning for every child.</span><a class="ft-mail" href="mailto:lahlahlearn@gmail.com"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7l8 6 8-6"/></svg>lahlahlearn@gmail.com</a></div><nav><button data-go="home">About</button><button data-go="pricing">Plans</button><button data-go="terms">Terms</button><button data-go="privacy">Privacy</button><button data-cookies>Cookies</button><button data-go="auth-login">Log in</button></nav></div></div></section></div>`;
  lpArtBake();
  const hero = $('#lphero'),
    bub = $('#lpbub'),
    yay = $('#lpyay'),
    pp = $('#lppip');
  /* the 4 small Pip/Fox/Cloud figures in the closing banner (lpe1-4) are purely decorative - giving each its own cursor-tracking animation loop just for a background flourish was a big chunk of the page's idle CPU cost, so they stay as still illustrations */
  const offs = [
    lpParallax(hero),
    lpCursor(),
    lpMag($('.lp')),
    lpStory($('.lp')),
    lpTilt($('#lpisl')),
    lpTypewriter(bub, tr('Hi, I am Pip! Tap me to say hello.')),
    scrollVelocity($('#lpsv'), {
      texts: [
        LP_MQ.slice(0, 4)
          .map(w => tr(w))
          .join('    ·    ') + '    ·    ',
        LP_MQ.slice(4)
          .map(w => tr(w))
          .join('    ·    ') + '    ·    ',
      ],
      velocity: 42,
      skewWithVelocity: 0,
      scaleWithVelocity: 0,
      draggable: true,
      fontSize: 80,
      fontWeight: 700,
      numCopies: 6,
      damping: 50,
      stiffness: 400,
      separator: '',
      gap: 0,
    }),
  ];
  /* a tap: Pip jumps for joy, then stands still again */
  const me = pp.children[1];
  let glad = 0;
  pp.onclick = () => {
    clearTimeout(glad);
    if (!REDUCED) me.src = 'assets/pip/pip-cheer.webp';
    glad = setTimeout(() => (me.src = 'assets/pip/pip-idle.webp'), 1500);
    yay.classList.remove('on');
    void yay.offsetWidth;
    yay.classList.add('on');
  };
  offs.push(() => clearTimeout(glad));
  countUp($('.lp'));
  const end = $('#lpend');
  if (end) {
    const io = new IntersectionObserver(
      es =>
        es.forEach(e => {
          if (!e.isIntersecting) return;
          end.classList.add('go');
          io.disconnect();
        }),
      { threshold: 0.3 },
    );
    io.observe(end);
    offs.push(() => io.disconnect());
  }
  teardowns.push(() =>
    offs.forEach(f => {
      try {
        f();
      } catch (e) {}
    }),
  );
}

export function init() {
  LOGO_SRC = (document.querySelector('.sp-logo') || {}).src || '';
  R.welcome = pageWelcome;
}
