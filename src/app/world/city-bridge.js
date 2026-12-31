import { mergeText } from '../../features/offline/merge';
import { nfyAdd } from '../care/alerts.js';
import { $, esc } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { save, today } from '../core/progress.js';
import { R, teardowns } from '../core/routes.js';
import { G, P, session } from '../core/state.js';
import { award, touchDay } from '../family/stars.js';
import { tr } from '../i18n/translate.js';
import { curGet } from '../learn/course-state.js';
import { hear, say } from '../voice/say.js';
import { stopSay } from '../voice/playback.js';
import { playGate, playLocked } from './my-world.js';

/* The 3D City is its own page (city/index.html) shown full screen inside the app, like the 3D Journey, so calm breaks, time
   limits and the grown-up lock still work. It opens when a child has reached the Bloom class. */
export let CT_ON = false;

export function set_CT_ON(value) {
  return (CT_ON = value);
}

/* the third class: Seed, Sprout, Bloom */
const CITY_FROM = 2;

export const cityOpen = () => {
  try {
    return curGet().lv >= CITY_FROM;
  } catch (e) {
    return false;
  }
};

const KEY = 'lahlah.city.v1';

/* what the city last handed over: anything newer in G came from another device and is kept too */
let was = '';

export function cityKeep() {
  try {
    if (!G) return;
    const v = localStorage.getItem(KEY);
    if (v && v.length < 60000 && v !== was && v !== G.city) {
      G.city = G.city && was && G.city !== was ? mergeText(was, v, G.city) : v;
      was = v;
      save();
    }
  } catch (e) {}
}

/* Not yet: the child sees how far it is, and the way there */
function cityGate() {
  const lv = curGet().lv,
    step = (n, name, on) => `<li class="${on ? 'on' : ''}"><span class="pgl-n">${on ? ic('check', 18) : n}</span><b>${tr(name)}</b></li>`;
  $('#page').innerHTML = `<div class="wrap pg-lock"><div class="pgl-card ct-lock">
   <img src="assets/img/city.webp" alt="" width="960" height="497">
   <h1>${tr('The 3D City opens at Bloom')}</h1><p class="muted">${tr('Finish your lessons and class tests. In the Bloom class you get the key to the city.')}</p>
   <ol class="pgl-steps">${step(1, 'Seed', lv > 0)}${step(2, 'Sprout', lv > 1)}${step(3, 'Bloom', false)}</ol>
   <button class="btn pri lg" data-go="learn">${ic('play', 18)} ${esc(tr('Go to my lessons'))}</button><button class="btn ghost" data-go="myworld">${tr('Back to My World')}</button></div></div>`;
}

function pageCity() {
  if (playLocked()) return playGate();
  if (!cityOpen()) return cityGate();
  try {
    if (G && G.city) localStorage.setItem(KEY, G.city);
    else if (G) localStorage.removeItem(KEY);
    was = (G && G.city) || '';
  } catch (e) {}
  CT_ON = true;
  document.body.classList.add('jr-full');
  $('#page').innerHTML =
    `<div class="jr-wrap"><iframe id="ctF" aria-label="${esc(tr('3D City'))}" src="city/index.html" allow="autoplay; fullscreen; gamepad" allowfullscreen></iframe>
   <button class="jr-back" data-go="myworld" aria-label="Back to My World">${ic('arrow', 26)}</button></div>`;
  teardowns.push(() => {
    try {
      stopSay();
    } catch (e) {}
  });
  setTimeout(() => {
    try {
      $('#ctF').focus();
    } catch (e) {}
  }, 300);
}

/* a sentence of its own for each licence, so every language can say it properly */
const PAPERS = {
  drive: n => `${n} learned the rules of the road and got the driving licence in the 3D City.`,
  sail: n => `${n} learned the rules of the sea and got the boat licence in the 3D City.`,
  fly: n => `${n} learned how a plane flies and got the pilot licence in the 3D City.`,
};

function done(what) {
  award(2);
  today().games++;
  touchDay();
  save();
  if (Object.hasOwn(PAPERS, what)) nfyAdd('game', PAPERS[what](P.name));
}

export function init() {
  R.city = pageCity;
  setInterval(() => {
    if (CT_ON) cityKeep();
  }, 30000);
  window.addEventListener('pagehide', () => {
    if (CT_ON) cityKeep();
  });
  // during a calm break the city waits too
  addEventListener('ll:calm', e =>
    $('#ctF')?.contentWindow?.postMessage({ source: 'lahlah-app', type: 'hold', on: e.detail.on }, location.origin),
  );
  window.addEventListener('message', e => {
    const d = e.data,
      f = $('#ctF');
    if (!d || d.source !== 'lahlah-city' || e.origin !== location.origin || !f || e.source !== f.contentWindow) return;
    if (!session || !P || !G) return;
    try {
      if (d.type === 'saved') cityKeep();
      else if (d.type === 'say') {
        const text = String(d.text || '').slice(0, 600);
        if (d.asked) hear(text);
        else if (P.prefs && P.prefs.voice) say(text);
      } else if (d.type === 'quiet') stopSay();
      else if (d.type === 'done') done(String(d.what || ''));
      else if (d.type === 'bought' && d.what === 'home') nfyAdd('game', `${P.name} saved up and bought a home in the 3D City.`);
    } catch (x) {}
  });
}
