import { calmOpen } from '../calm/state.js';
import { pip } from './buddy.js';
import { $, esc } from './dom.js';
import { ic } from './icons.js';
import { P } from './state.js';
import { LANG, tr } from '../i18n/translate.js';
import { stopSay } from '../voice/playback.js';
import { say } from '../voice/say.js';

export let greetPending = true;

/* the right greeting for the hour. Malay has one for noon, one for the afternoon and one for the evening */
const WORDS = {
  en: [[5, 'Good morning'], [12, 'Good afternoon'], [17, 'Good evening'], [21, 'Good night']],
  ms: [[5, 'Selamat pagi'], [12, 'Selamat tengah hari'], [14, 'Selamat petang'], [19, 'Selamat malam']],
  zh: [[5, '早上好'], [12, '下午好'], [18, '晚上好']],
}; // prettier-ignore
export function greetWord(d, lang = LANG) {
  const hr = (d || new Date()).getHours(),
    w = WORDS[lang] || WORDS.en;
  return (hr < 5 ? w[w.length - 1] : w.filter(x => hr >= x[0]).pop())[1];
}

export function greetShow() {
  const old = $('#greet');
  if (old) old.remove();
  const w = greetWord(),
    el = document.createElement('div');
  el.id = 'greet';
  el.className = 'greet';
  el.setAttribute('role', 'status');
  el.innerHTML = `<div class="greet-c"><div class="greet-p" aria-hidden="true">${pip(110)}</div><h2 class="greet-t">${esc(w)}!</h2><p class="greet-h">Hi ${esc(P.name)}, welcome to LahLahLearn</p><button class="btn pri lg">Let us go ${ic('arrow', 18)}</button></div>`;
  document.body.appendChild(el);
  const shut = () => {
    if (!el.isConnected) return;
    el.classList.add('out');
    setTimeout(() => el.remove(), 400);
    stopSay();
  };
  el.onclick = shut;
  $('button', el).focus();
  setTimeout(shut, 6500);
  try {
    if (typeof say === 'function' && !calmOpen) say(w + '! ' + tr('Welcome to LahLahLearn.'));
  } catch (e) {}
}

export function setGreetPending(value) {
  return (greetPending = value);
}
