import { store } from '../../features/kit/app';
import { mergeText } from '../../features/offline/merge';
import { WEAR_KEY, wearing } from '../../features/wardrobe/wear';
import { nfyAdd } from '../care/alerts.js';
import { CLOUD, cloudLive } from '../cloud/client.js';
import { $, toast } from '../core/dom.js';
import { flush, save, saveT, today } from '../core/progress.js';
import { ic } from '../core/icons.js';
import { R, teardowns } from '../core/routes.js';
import { G, P, session } from '../core/state.js';
import { award, touchDay } from '../family/stars.js';
import { tr } from '../i18n/translate.js';
import { playGate, playLocked } from './my-world.js';

/* The 3D Journey is its own page (journey/index.html) shown full screen inside the app, so calm breaks, time limits and the grown-up lock still work.
   It tells us when a stop is finished, and the child gets stars here too. */
export let JR_ON = false;

/* The Lost Starlight Crown: ask the server who found it, and claim it for this child (first in the world wins) */
async function jrTreasure(type) {
  const f = $('#jrF'),
    send = m => {
      try {
        if (f && f.contentWindow) f.contentWindow.postMessage(Object.assign({ source: 'lahlah-app' }, m), location.origin);
      } catch (e) {}
    };
  const rt = type === 'treasure-found' ? 'treasure-result' : 'treasure-status';
  if (!(typeof cloudLive === 'function' && cloudLive()) || !P || !P.kid) {
    send({ type: rt, offline: true });
    return;
  }
  try {
    if (type === 'treasure-ask') {
      const r = await CLOUD.sb.rpc('treasure_status', { p_child: P.kid });
      if (r.error) throw r.error;
      send(Object.assign({ type: rt }, r.data || {}));
      return;
    }
    jrKeep();
    clearTimeout(saveT);
    await flush();
    const nm =
      P.prefs && P.prefs.lb
        ? String(P.firstName || P.name || '')
            .trim()
            .split(/\s+/)[0]
        : 'A young explorer';
    let r = await CLOUD.sb.rpc('treasure_claim', { p_child: P.kid, p_name: nm });
    if (r.error && /last island/i.test(r.error.message || '')) {
      await new Promise(z => setTimeout(z, 2500));
      jrKeep();
      clearTimeout(saveT);
      await flush();
      r = await CLOUD.sb.rpc('treasure_claim', { p_child: P.kid, p_name: nm });
    }
    if (r.error) throw r.error;
    const v = r.data || {};
    send({ type: rt, won: !!v.won, name: v.name, at: v.at });
    if (v.won) {
      award(100);
      save();
      nfyAdd('game', `${P.name} found the Lost Starlight Crown in the 3D Journey, first in the whole world!`);
    }
  } catch (e) {
    console.warn('treasure', e);
    send({ type: rt, error: true });
  }
}

const JR_KEY = 'lahlah.journey.v2';

/* leaderboard prizes are game items: a ride and gems in the 3D Journey */
export const LB_PRIZE = [
  ['Gold', 'Unicorn ride + 50 gems', '🦄', 'r-unicorn', 50],
  ['Silver', 'Horse ride + 30 gems', '🐎', 'r-horse', 30],
  ['Bronze', 'Pony ride + 15 gems', '🐴', 'r-pony', 15],
];

const monthKey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');

export function lbRemember(me) {
  if (!G) return;
  G.lbRank = G.lbRank || {};
  const k = monthKey();
  const r = me && me.val > 0 ? me.rank : 0;
  if (G.lbRank[k] !== r) {
    G.lbRank[k] = r;
    save();
  }
}

function jrGrant(item, gems) {
  if (!G) return false;
  let st;
  try {
    st = JSON.parse(G.journey || localStorage.getItem(JR_KEY) || '{}') || {};
  } catch (e) {
    st = {};
  }
  st.owned = st.owned || {};
  st.seenNew = st.seenNew || {};
  if (item) {
    st.owned[item] = 1;
    st.seenNew[item] = 1;
  }
  st.gems = (st.gems || 0) + (gems || 0);
  const v = JSON.stringify(st);
  G.journey = v;
  try {
    localStorage.setItem(JR_KEY, v);
  } catch (e) {}
  save(true);
  return true;
}

/* on the first visit of a new month, hand out last month's prize if the child finished in the top 3 */
export function lbPrizeCheck() {
  if (!G || !P || !G.lbRank) return;
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - 1);
  const pk = monthKey(d),
    r = G.lbRank[pk];
  if (!r || r > 3 || (G.lbGot || {})[pk]) return;
  const pz = LB_PRIZE[r - 1];
  G.lbGot = Object.assign({}, G.lbGot, { [pk]: r });
  jrGrant(pz[3], pz[4]);
  try {
    nfyAdd('game', `${P.name} finished #${r} on last month's leaderboard and won a ${pz[1].toLowerCase()} in the 3D Journey.`);
  } catch (e) {}
  setTimeout(() => {
    try {
      toast(tr('Leaderboard prize!') + ' ' + pz[2] + ' ' + tr(pz[1]) + ' ' + tr('is waiting in the 3D Journey.'));
    } catch (e) {}
  }, 2500);
}

/* what the game last handed over: anything newer in G came from another device and is kept too */
let jrWas = '';

export function jrKeep() {
  try {
    if (!G) return;
    const v = localStorage.getItem(JR_KEY);
    if (v && v.length < 200000 && v !== jrWas && v !== G.journey) {
      G.journey = G.journey && jrWas && G.journey !== jrWas ? mergeText(jrWas, v, G.journey) : v;
      jrWas = v;
      save();
    }
  } catch (e) {}
}

function pageJourney() {
  if (playLocked()) return playGate();
  try {
    if (G && G.journey) localStorage.setItem(JR_KEY, G.journey);
    else if (G) localStorage.removeItem(JR_KEY);
    jrWas = (G && G.journey) || '';
  } catch (e) {}
  store.set(WEAR_KEY, wearing());
  JR_ON = true;
  document.body.classList.add('jr-full');
  $('#page').innerHTML =
    `<div class="jr-wrap"><iframe id="jrF" aria-label="3D Journey" src="journey/index.html" allow="autoplay; fullscreen; gamepad; accelerometer; gyroscope" allowfullscreen></iframe>
   <button class="jr-back" data-go="myworld" aria-label="Back to My World">${ic('arrow', 26)}</button></div>`;
  let off = null,
    here = true;
  import('../../features/together/journey').then(m => here && (off = m.relay($('#jrF')))).catch(e => console.warn(e));
  teardowns.push(() => {
    here = false;
    if (off) off();
  });
  setTimeout(() => {
    try {
      $('#jrF').focus();
    } catch (e) {}
  }, 300);
}

export function set_JR_ON(value) {
  return (JR_ON = value);
}

export function init() {
  R.journey = pageJourney;
  setInterval(() => {
    if (JR_ON) jrKeep();
  }, 30000);
  window.addEventListener('pagehide', () => {
    if (JR_ON) jrKeep();
  });
  // during a calm break the Journey waits too
  addEventListener('ll:calm', e =>
    $('#jrF')?.contentWindow?.postMessage({ source: 'lahlah-app', type: 'hold', on: e.detail.on }, location.origin),
  );
  window.addEventListener('message', e => {
    const d = e.data;
    if (!d || d.source !== 'lahlah-journey' || (e.origin !== location.origin && location.protocol !== 'file:')) return;
    if (!session || !P || !G) return;
    try {
      setTimeout(jrKeep, 800);
      if (d.type === 'stop-complete') {
        const st = Math.max(1, Math.min(3, +d.stars || 1));
        award(st * 2);
        today().games++;
        touchDay();
        save();
        if (d.first)
          nfyAdd(
            'game',
            `${P.name} finished stop ${d.number} (${d.name || 'a game'}) in the 3D Journey with ${st} star${st > 1 ? 's' : ''}.`,
          );
      } else if (d.type === 'journey-complete') {
        award(30);
        save();
        nfyAdd('game', `${P.name} finished a whole 3D Journey!`);
      } else if (d.type === 'treasure-ask' || d.type === 'treasure-found') jrTreasure(d.type);
      else if (d.type === 'intro' || d.type === 'cover') $('.jr-wrap')?.classList.toggle(d.type, !!d.on);
      else if (d.type === 'map-piece') {
        nfyAdd('game', `${P.name} found map piece ${d.piece} of 4 in the 3D Journey.`);
      }
    } catch (x) {}
  });
}
