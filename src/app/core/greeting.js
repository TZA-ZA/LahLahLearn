import { calmOpen } from '../billing/trial.js';
import { pip } from './buddy.js';
import { $, esc } from './dom.js';
import { ic } from './icons.js';
import { P } from './state.js';
import { stopSay } from '../voice/playback.js';
import { say } from '../voice/say.js';

export let greetPending = true;

export function greetWord(d) {
  const hr = (d || new Date()).getHours();
  return hr >= 5 && hr < 12 ? 'Good morning' : hr >= 12 && hr < 17 ? 'Good afternoon' : hr >= 17 && hr < 21 ? 'Good evening' : 'Good night';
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
    if (typeof say === 'function' && !calmOpen) say('Hi ' + P.name + ', welcome to LahLahLearn. ' + w + '!');
  } catch (e) {}
}

export function setGreetPending(value) {
  return (greetPending = value);
}
