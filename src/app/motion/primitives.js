import { TF } from '../account/onboarding.js';
import { calmOpen } from '../calm/state.js';
import { openCalm } from '../../features/calm/bridge';
import { $, $$, lsGet } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { guideClose, guideKey, guideOpen } from '../core/page-guide.js';
import { save, today } from '../core/progress.js';
import { FULL, kidMode } from '../core/router.js';
import { cur, teardowns } from '../core/routes.js';
import { G, session } from '../core/state.js';
import { calmMotion } from '../core/theme.js';

/* ===== Motion primitives, plain JS: wave, roll, scramble, loop, numbers, slider, scroll bar, blur, accordion ===== */
export const mpOn = () => !calmMotion();

export function mpScramble(el, dur = 1800, set = '. ') {
  if (!mpOn()) return;
  const fin = el.textContent,
    n = fin.length;
  let s = null;
  const f = t => {
    if (s === null) s = t;
    const p = Math.min(1, (t - s) / dur),
      k = Math.floor(p * n);
    el.textContent = [...fin].map((c, i) => (i < k || c === ' ' ? c : set[Math.floor(Math.random() * set.length)])).join('');
    if (p < 1 && el.isConnected) requestAnimationFrame(f);
    else el.textContent = fin;
  };
  requestAnimationFrame(f);
}

function mpLoop(el) {
  if (!mpOn() || el.dataset.mp) return;
  el.dataset.mp = '1';
  const ws = (el.dataset.w || '').split('|').filter(Boolean);
  if (ws.length < 2) return;
  let i = 0;
  const iv = setInterval(() => {
    if (!el.isConnected) {
      clearInterval(iv);
      return;
    }
    const a = el.animate(
      [
        { transform: 'none', opacity: 1, filter: 'blur(0)' },
        { transform: 'translateY(-18px) rotateX(-80deg)', opacity: 0, filter: 'blur(4px)' },
      ],
      { duration: 260, easing: 'ease-in' },
    );
    a.onfinish = () => {
      i = (i + 1) % ws.length;
      el.textContent = ws[i];
      el.animate(
        [
          { transform: 'translateY(18px) rotateX(80deg)', opacity: 0, filter: 'blur(4px)' },
          { transform: 'none', opacity: 1, filter: 'blur(0)' },
        ],
        { duration: 380, easing: 'cubic-bezier(.2,.9,.3,1.2)' },
      );
    };
  }, 2600);
  teardowns.push(() => clearInterval(iv));
}

function mpCount(el) {
  const t = el.textContent.trim();
  if (!/^\d+$/.test(t) || !mpOn() || el.dataset.mp) return;
  el.dataset.mp = '1';
  const to = +t;
  let s = null;
  const f = ts => {
    if (s === null) s = ts;
    const p = Math.min(1, (ts - s) / 1200),
      e = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(to * e);
    if (p < 1 && el.isConnected) requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
}

function mpSlide(el) {
  const t = el.textContent.trim();
  if (!/^\d{1,4}$/.test(t) || !mpOn() || el.dataset.mp) return;
  el.dataset.mp = '1';
  el.setAttribute('aria-label', t);
  el.innerHTML =
    '<span class="msn" aria-hidden="true">' +
    [...t]
      .map(
        () =>
          '<span class="msd"><span class="msc">' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => '<i>' + n + '</i>').join('') + '</span></span>',
      )
      .join('') +
    '</span>';
  const cols = $$('.msc', el);
  requestAnimationFrame(() =>
    requestAnimationFrame(() =>
      cols.forEach((c, i) => {
        c.style.transitionDelay = i * 0.08 + 's';
        c.style.transform = 'translateY(-' + +t[i] * 10 + '%)';
      }),
    ),
  );
}

function mpSlider(box) {
  const tr0 = $('.t', box);
  if (!tr0 || box.dataset.mp) return;
  box.dataset.mp = '1';
  box.classList.add('mpsl');
  box.insertAdjacentHTML('beforeend', mpBlur('left') + mpBlur('right'));
  if (!mpOn()) return;
  tr0.style.animation = 'none';
  let x = 0,
    v = 60,
    hov = false,
    last = 0;
  box.addEventListener('pointerenter', () => (hov = true));
  box.addEventListener('pointerleave', () => (hov = false));
  const f = t => {
    if (!tr0.isConnected) return;
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
    last = t;
    const tgt = hov ? 20 : 60;
    v += (tgt - v) * Math.min(1, dt * 6);
    const w = tr0.scrollWidth / 4;
    x = (x + v * dt) % w;
    tr0.style.transform = 'translateX(' + -x + 'px)';
    requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
}

const mpBlur = d => `<div class="pblur ${d}" aria-hidden="true"><i></i><i></i><i></i><i></i></div>`;

export function mpAction(b) {
  if (!b) return;
  const orig = b.onclick;
  if (!orig) return;
  b.onclick = e => {
    if (b.dataset.busy) return;
    if (!mpOn()) {
      orig.call(b, e);
      return;
    }
    b.dataset.busy = '1';
    const html = b.innerHTML;
    b.style.width = b.offsetWidth + 'px';
    b.classList.add('mpa');
    b.innerHTML = '<span class="mpa-bar"><i></i></span>';
    setTimeout(() => {
      if (!b.isConnected) return;
      orig.call(b, e);
      b.innerHTML = '<span class="mpa-ok">' + ic('check', 18) + '</span>';
      setTimeout(() => {
        b.innerHTML = html;
        b.classList.remove('mpa');
        b.style.width = '';
        delete b.dataset.busy;
      }, 1500);
    }, 700);
  };
}

export function mpUndo(b, run) {
  let n = 5,
    iv = 0;
  const h0 = b.innerHTML;
  const draw = () => {
    b.innerHTML = '<span class="mpu-u">' + ic('x', 14) + ' Undo</span><span class="mpu-n">' + n + '</span>';
  };
  b.onclick = () => {
    if (iv) {
      clearInterval(iv);
      iv = 0;
      b.classList.remove('mpu');
      b.innerHTML = h0;
      return;
    }
    n = 5;
    b.classList.add('mpu');
    draw();
    iv = setInterval(() => {
      if (!b.isConnected) {
        clearInterval(iv);
        return;
      }
      n--;
      if (n <= 0) {
        clearInterval(iv);
        run();
      } else draw();
    }, 1000);
  };
}

function mpAcc(d) {
  if (d.dataset.mp) return;
  d.dataset.mp = '1';
  const s = $('summary', d),
    b = $('.accb', d);
  if (!s || !b) return;
  s.addEventListener('click', e => {
    if (!mpOn()) return;
    e.preventDefault();
    if (b.getAnimations().length) return;
    if (d.open) {
      const h = b.offsetHeight,
        a = b.animate(
          [
            { height: h + 'px', opacity: 1 },
            { height: '0px', opacity: 0 },
          ],
          { duration: 240, easing: 'ease-in' },
        );
      b.style.overflow = 'hidden';
      a.onfinish = () => {
        d.open = false;
        b.style.overflow = '';
      };
    } else {
      d.open = true;
      const h = b.offsetHeight;
      b.style.overflow = 'hidden';
      const a = b.animate(
        [
          { height: '0px', opacity: 0 },
          { height: h + 'px', opacity: 1 },
        ],
        { duration: 520, easing: 'cubic-bezier(.34,1.45,.64,1)' },
      );
      a.onfinish = () => {
        b.style.overflow = '';
      };
    }
  });
}

let mpSP = 0;

let mpSPt = 0;

function mpScrollBar() {
  let el = $('#scrollp');
  if (!el) {
    el = document.createElement('div');
    el.id = 'scrollp';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<i></i>';
    document.body.appendChild(el);
    const bl = document.createElement('div');
    bl.id = 'pbbot';
    bl.className = 'pblur bottom';
    bl.setAttribute('aria-hidden', 'true');
    bl.innerHTML = '<i></i><i></i><i></i><i></i>';
    document.body.appendChild(bl);
    const upd = () => {
      const h = document.documentElement,
        m = h.scrollHeight - innerHeight;
      mpSPt = m > 40 ? Math.min(1, scrollY / m) : 0;
      el.classList.toggle('on', m > 200);
    };
    addEventListener('scroll', upd, { passive: true });
    addEventListener('resize', upd);
    const f = () => {
      mpSP += (mpSPt - mpSP) * 0.18;
      el.firstChild.style.transform = 'scaleX(' + mpSP.toFixed(4) + ')';
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
    el._u = upd;
  }
  setTimeout(el._u, 200);
  setTimeout(el._u, 1200);
  $('#pbbot').hidden = cur === 'explore' || !session;
}

export function mpEnhance() {
  try {
    mpScrollBar();
    $$('.lp-mq').forEach(mpSlider);
    $$('.mpl').forEach(mpLoop);
    $$('details.acc').forEach(mpAcc);

    $$('.cc-ring b.tn').forEach(mpSlide);
    $$('.kpis .tn').forEach(mpCount);
    $$('.plan.hot:not(:has(.bt))').forEach(c => c.insertAdjacentHTML('afterbegin', '<span class="bt" aria-hidden="true"></span>'));
  } catch (e) {}
}

export function guideSync() {
  guideClose();
  const o = $('#guidebtn');
  if (o) o.remove();
  {
    const cf = $('#calmfab');
    if (cf) cf.remove();
  }
  {
    const q0 = $('#qtool');
    if (q0) q0.remove();
  }
  if (!session || !G || FULL.includes(cur) || calmOpen) return;
  const k = guideKey();
  if (!k) return;
  const qt = document.createElement('div');
  qt.id = 'qtool';
  qt.className = 'qtool';
  qt.innerHTML = '<div class="qt-bar" role="toolbar" aria-label="Quick help"></div>';
  document.body.appendChild(qt);
  const bar = $('.qt-bar', qt);
  if (TF().big && kidMode() && !$('#calmfab')) {
    const c = document.createElement('button');
    c.id = 'calmfab';
    c.className = 'calmfab';
    c.setAttribute('aria-label', 'I need a calm break');
    c.innerHTML = ic('heart', 20) + '<span>Calm</span>';
    c.onclick = () => {
      G.breaks++;
      today().breaks++;
      save();
      openCalm();
    };
    bar.appendChild(c);
  }
  const b = document.createElement('button');
  b.id = 'guidebtn';
  b.className = 'guidebtn';
  b.setAttribute('aria-label', 'Help from Pip');
  b.setAttribute('aria-expanded', 'false');
  b.setAttribute('data-notr', '');
  b.textContent = '?';
  b.onclick = () => {
    $('#guidepop') ? guideClose() : guideOpen(k);
  };
  bar.appendChild(b);
  if (!lsGet('ll.g.' + k) && ['learn', 'lesson', 'game', 'island', 'play', 'study'].includes(k))
    setTimeout(() => {
      if (guideKey() === k && !calmOpen && !$('#guidepop')) guideOpen(k);
    }, 900);
}
