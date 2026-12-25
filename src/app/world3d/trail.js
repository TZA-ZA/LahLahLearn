import { view } from '../../features/meadow/view';
import { buddy } from '../core/buddy.js';
import { $, todayStr } from '../core/dom.js';
import { save } from '../core/progress.js';
import { render } from '../core/router.js';
import { cur, teardowns } from '../core/routes.js';
import { G } from '../core/state.js';
import { themeHooks } from '../core/theme.js';
import { bgmPlay, bgmStop } from '../sound/music.js';
import { lineOf } from '../../features/kit/voice';
import { NAMES } from '../../features/ourworld/names';
import { set_ISLPOS } from './characters.js';
import { islandBuild } from './island.js';
import { loadThree } from './loader.js';
import { X3tok, setX3tok, wtMode, x3T } from './palette.js';

/* ===== My World is a daily trail, not free roaming =====
   Each trail day has 3 stops. The buddy walks to a stop by itself, the child plays that stop's game, then the next stop opens.
   One trail day can be finished per calendar day; the next one opens tomorrow. Nothing is lost by missing a day.
   G.jn = {done: trail days finished, i: stops finished on the open trail day, last: date the last trail day was finished} */
export const JN_N = 3;

const JN_L = ['num', 'shapes', 'read', 'look', 'world'];

const JN_G = {
  num: [
    ['count', 'Count the apples'],
    ['big', 'Bigger or smaller'],
    ['order', 'Number order'],
  ],
  shapes: [
    ['shapes', 'Find the shape'],
    ['colour', 'Colour hunt'],
    ['shadow', 'Match the shadow'],
  ],
  read: [
    ['spell', 'Build the word'],
    ['sound', 'Letter sounds'],
    ['opp', 'Opposites'],
  ],
  look: [['odd', 'Odd one out']],
};

export let JNRUN = null;

export let JNWIN = false;

export function jnGet() {
  if (!G.jn) G.jn = { done: 0, i: 0, last: '' };
  const j = G.jn;
  j.done = j.done || 0;
  j.i = j.i || 0;
  return j;
}

export const jnLocked = () => jnGet().last === todayStr();

export const jnDay = () => Math.max(1, jnGet().done + (jnLocked() ? 0 : 1));

export function jnStops(n) {
  const out = [];
  for (let k = JN_N * (n - 1); k < JN_N * n; k++) {
    const lm = JN_L[k % JN_L.length],
      v = Math.floor(k / JN_L.length);
    if (lm === 'world') {
      const ids = Object.keys(NAMES),
        id = ids[v % ids.length];
      out.push({ lm, go: 'world-' + id, n: lineOf(NAMES[id]) });
    } else {
      const g = JN_G[lm][v % JN_G[lm].length];
      out.push({ lm, go: 'explore-' + g[0], n: g[1] });
    }
  }
  return out;
}

/* called when a game or a world quiz is finished: counts only for the stop the child was sent to */
export function jnStopDone(route) {
  if (!JNRUN || JNRUN !== route) return false;
  JNRUN = null;
  if (jnLocked()) return false;
  const j = jnGet(),
    st = jnStops(jnDay())[j.i];
  if (!st || st.go !== route) return false;
  j.i++;
  if (j.i >= JN_N) {
    j.i = 0;
    j.done++;
    j.last = todayStr();
    JNWIN = true;
  }
  save();
  return true;
}

/* no 3D on this device: say so and offer something else */
function x3Fail() {
  document.documentElement.classList.remove('game');
  $('#page').classList.remove('full');
  $('#page').innerHTML =
    `<div class="wrap" style="max-width:560px"><div class="card stack" style="gap:12px;align-items:flex-start"><h3>3D is not available here</h3><p class="muted">Try another device. You can still practise.</p><div class="row"><button class="btn pri" data-go="learn-practice">Practice</button><button class="btn" data-go="room-play">Back</button></div></div></div>`;
}

export function islandStart() {
  const tok = setX3tok(X3tok + 1);
  let S = null;
  view.reset();
  bgmPlay();
  $('#page').classList.add('full');
  $('#page').innerHTML =
    `<div class="x3stage" id="x3st"><div class="x3v" id="x3v"><div class="x3load" id="x3load"><img src="assets/pip/${buddy()}-idle.webp" alt="" width="220" height="220"><b>Loading the island…</b></div></div></div>`;
  const again = () => {
    if (S) set_ISLPOS(S.snap());
    render('explore', 'island');
  };
  themeHooks.push(again);
  /* the sky follows the clock */
  const clock = setInterval(() => {
    if (wtMode() === 'auto' && S && S.p && Math.abs(x3T() - (S.p.t || 0)) > 0.12) again();
  }, 120000);
  teardowns.push(() => {
    clearInterval(clock);
    bgmStop();
    setX3tok(X3tok + 1);
    const i = themeHooks.indexOf(again);
    if (i >= 0) themeHooks.splice(i, 1);
    if (S) {
      set_ISLPOS(S.snap());
      S.dispose();
    }
  });
  Promise.all([loadThree(), import('../../features/meadow')])
    .then(([T, M]) => {
      if (tok !== X3tok || cur !== 'explore') return;
      $('#x3load')?.remove();
      try {
        S = islandBuild(T, M);
        if (import.meta.env.DEV) window.__isl = S;
      } catch (e) {
        console.error(e);
        x3Fail();
      }
    })
    .catch(() => {
      if (tok === X3tok) x3Fail();
    });
}

export function set_JNRUN(value) {
  return (JNRUN = value);
}
export function set_JNWIN(value) {
  return (JNWIN = value);
}
