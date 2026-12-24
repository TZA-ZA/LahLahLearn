import { noEmo, withIcons } from '../art/icons.js';
import { $ } from '../core/helpers.js';
import { MODE } from '../core/play-styles.js';
import { speak } from '../sound/audio.js';
import { closePops } from './drawer.js';

/* ================= little UI helpers ================= */
export function toast(m, ms) {
  const t = $('#toast');
  t.innerHTML = withIcons(m, 22);
  t.classList.add('on');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('on'), ms || 2800);
}

export function banner(big, small, ms) {
  const b = $('#banner');
  if (MODE().k.words === 0) small = '';
  b.innerHTML = withIcons(big, 56) + (small ? `<small>${withIcons(small, 26)}</small>` : '');
  b.classList.remove('on');
  void b.offsetWidth;
  b.classList.add('on');
  clearTimeout(banner.t);
  banner.t = setTimeout(() => b.classList.remove('on'), ms || 2200);
}

export function floatText(txt, x, y, col) {
  const e = document.createElement('div');
  e.className = 'fl';
  e.innerHTML = withIcons(txt, 30);
  e.style.left = x + 'px';
  e.style.top = y + 'px';
  if (col) e.style.color = col;
  document.body.appendChild(e);
  setTimeout(() => e.remove(), 1000);
}

export function bump(sel) {
  const e = $(sel);
  if (!e) return;
  e.classList.remove('bump');
  void e.offsetWidth;
  e.classList.add('bump');
}

export function flash() {
  const f = $('#flash');
  f.classList.remove('on');
  f.classList.toggle('soft', !!MODE().gentle);
  void f.offsetWidth;
  f.classList.add('on');
}

export const BUB = { text: '', until: 0 };

export function say(text, ms, voice) {
  if (voice) speak(voice === true ? text : voice);
  if (MODE().k.words === 0) return;
  BUB.text = text;
  BUB.until = performance.now() + (ms || 3000);
  const b = $('#bub');
  b.textContent = noEmo(text);
  b.hidden = false;
}

/* one modal at a time: rewards, results and reveals wait in a queue */
const QUEUE = [];

export let qBusy = false;

export let afterQueue = null;

export function enqueue(fn) {
  QUEUE.push(fn);
  if (!qBusy) runQueue();
}

export function runQueue() {
  const f = QUEUE.shift();
  if (!f) {
    qBusy = false;
    const a = afterQueue;
    afterQueue = null;
    if (a) a();
    return;
  }
  qBusy = true;
  try {
    f(() => setTimeout(runQueue, 120));
  } catch (e) {
    console.error(e);
    qBusy = false;
    runQueue();
  }
}

export const modalOpen = () => !$('#ov').hidden || !$('#mapov').hidden;

export function showOv(html) {
  closePops();
  const o = $('#ov');
  o.innerHTML = html;
  o.hidden = false;
  const f = o.querySelector('[data-focus]') || o.querySelector('button');
  if (f)
    setTimeout(() => {
      try {
        f.focus({ preventScroll: true });
      } catch (e) {}
    }, 50);
  return o;
}

export function hideOv() {
  const o = $('#ov');
  o.hidden = true;
  o.innerHTML = '';
}

export function setAfterQueue(value) {
  return (afterQueue = value);
}
