import { calmOpen } from '../billing/trial.js';
import { $, toast } from '../core/dom.js';
import { save } from '../core/progress.js';
import { cur } from '../core/routes.js';
import { G, P, session } from '../core/state.js';
import { calmMotion } from '../core/theme.js';
import { award, starTxt } from '../family/stars.js';
import { tr } from '../i18n/translate.js';
import { LEARNP } from '../safety/helpers.js';
import { sfxStar } from '../sound/effects.js';
import { say } from '../voice/say.js';

/* ===== Star Rush: combo, confetti and a little bonus for every run of right answers ===== */
let combo = 0;

let rushN = 0;

let lastPtr = [innerWidth / 2, innerHeight / 2];

export function confettiAt(x, y, n = 22) {
  if (calmMotion()) return;
  const cols = ['#f2c14e', '#e0765c', '#5faa80', '#6ab0e0', '#e583ad', '#a98be0'],
    f = document.createDocumentFragment();
  for (let k = 0; k < n; k++) {
    const p = document.createElement('i');
    p.className = 'cf';
    const a = Math.random() * Math.PI * 2,
      d = 60 + Math.random() * 120;
    p.style.cssText = `left:${x}px;top:${y}px;background:${cols[k % cols.length]};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 50}px;--r:${Math.random() * 720 - 360}deg`;
    f.appendChild(p);
    setTimeout(() => p.remove(), 1100);
  }
  document.body.appendChild(f);
}

function rushSync() {
  const _o = $('#rush');
  if (_o) _o.remove();
  return;
  let el = $('#rush');
  if (!session || !G || combo < 1 || calmOpen || !LEARNP.includes(cur)) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('div');
    el.id = 'rush';
    el.className = 'rush';
    el.setAttribute('role', 'status');
    el.setAttribute('data-notr', '');
    document.body.appendChild(el);
  }
  el.innerHTML = `<span class="rush-f" aria-hidden="true">🔥</span><b>${combo}</b><span class="rush-l">in a row</span><span class="rush-m" aria-hidden="true">${Array.from({ length: 10 }, (_, k) => `<i class="${k < rushN ? 'on' : ''}"></i>`).join('')}</span>`;
  el.classList.remove('bump');
  void el.offsetWidth;
  el.classList.add('bump');
}

export function comboHit(ok) {
  if (!G || !session) return;
  if (!ok) {
    combo = 0;
    rushSync();
    return;
  }
  combo++;
  rushN++;
  confettiAt(lastPtr[0], lastPtr[1], combo >= 5 ? 30 : 16);
  if (combo === 3 || combo % 5 === 0) {
    const t = combo >= 10 ? 'Super star!' : combo >= 5 ? 'Amazing!' : 'Nice run!';
    const b = document.createElement('div');
    b.className = 'combo-pop';
    b.setAttribute('data-notr', '');
    b.textContent = tr(t) + ' ×' + combo;
    document.body.appendChild(b);
    setTimeout(() => b.remove(), 1400);
    if (P && P.prefs.voice) say(tr(t));
  }
  if (rushN >= 10) {
    rushN = 0;
    award(5);
    save();
    confettiAt(innerWidth / 2, innerHeight / 3, 60);
    toast(tr('Star Rush!') + ' ' + starTxt());
    sfxStar(8, true);
  }
  rushSync();
}

export function init() {
  addEventListener(
    'pointerdown',
    e => {
      lastPtr = [e.clientX, e.clientY];
    },
    true,
  );
}
