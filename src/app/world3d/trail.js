import { BUDDIES, BUD_NEED, budOpen, budStars, buddy, buddySVG, setBuddyPref } from '../core/buddy.js';
import { $, $$, esc, lsSet, toast, todayStr } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { save } from '../core/progress.js';
import { render } from '../core/router.js';
import { cur, teardowns } from '../core/routes.js';
import { G } from '../core/state.js';
import { themeHooks } from '../core/theme.js';
import { ISLDECO, RW, RWI, rwGet, rwHas, set_ISLDECO } from '../rewards/treasures.js';
import { sfxPop } from '../sound/effects.js';
import { BGM, bgmOn, bgmPlay, bgmStop } from '../sound/music.js';
import { WTOP } from '../world/goals-data.js';
import { set_ISLPOS } from './characters.js';
import { islandBuild } from './island.js';
import { loadThree } from './loader.js';
import { WTIME, X3tok, setX3tok, wtMode, x3T } from './palette.js';
import { x3Fail } from './stage.js';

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
      const t = WTOP[v % WTOP.length];
      out.push({ lm, go: 'world-' + t.id, n: t.n });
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

export function islandStart() {
  const tok = setX3tok(X3tok + 1);
  let S = null;
  bgmPlay();
  $('#page').classList.add('full');
  $('#page').innerHTML =
    `<div class="x3stage" id="x3st"><div class="x3v" id="x3v"><div class="x3load" id="x3load">Loading the island…</div></div>
   <div class="x3hud isltop"><div class="isl-l"><button class="btn sm glass x3back" data-go="myworld"><span style="display:inline-flex;transform:rotate(180deg)">${ic('arrow', 15)}</span> My World</button><button class="isl-ib glass" id="bgmbtn"></button><button class="isl-ib glass" id="buddybtn"></button><button class="isl-ib glass" id="wtbtn"></button><button class="isl-ib glass" id="decobtn"></button></div><div class="isl-c"></div><div class="islstars" id="islstw" aria-live="polite">${ic('star', 26)}<span class="isls-t"><span><b id="islst">0</b> / 5</span><small>Stars found</small></span></div></div>
   <div id="islp" aria-live="polite"></div>
   <div class="x3hud decop glass" id="decop" role="dialog" aria-label="Decorate my world" hidden></div>
   <div class="x3hud islmap" id="islmapw"><canvas id="islmap" role="img" aria-label="Map of the island. The arrow is you."></canvas><button class="islmap-b" id="islmapb" aria-label="Make the map bigger" aria-expanded="false">${ic('globe', 16)}</button></div>
   <div class="x3hud islhint"><div class="glass small muted" style="padding:8px 14px">WASD or arrow keys to walk · <kbd class="kcap">Space</kbd> to jump · <kbd class="kcap">E</kbd> to go in · <kbd class="kcap">M</kbd> for the map · Click the ground to go there</div></div>
   <div class="isljoy" id="isljoy" aria-label="Walk"><i></i></div>
   <div class="x3hud jnbar" id="jnbar"></div>
   <button class="isljump" id="isljump" aria-label="Jump" data-nosnd><span style="display:inline-flex;transform:rotate(-90deg)">${ic('arrow', 34)}</span><span>Jump</span></button></div>`;
  const hk = () => {
    if (S) set_ISLPOS(S.snap());
    render('explore', 'island');
  };
  themeHooks.push(hk);
  const bb = $('#bgmbtn'),
    bset = () => {
      const on = bgmOn();
      bb.innerHTML = ic('vol', 18);
      bb.style.opacity = on ? '1' : '.5';
      bb.setAttribute('aria-pressed', on ? 'true' : 'false');
      bb.setAttribute('aria-label', on ? 'Music on. Tap to turn the music off.' : 'Music off. Tap to turn the music on.');
      bb.title = on ? 'Music on' : 'Music off';
    };
  bset();
  const bdb = $('#buddybtn'),
    bdset = () => {
      const k = buddy(),
        nm = BUDDIES.find(b => b[0] === k)[1];
      bdb.innerHTML = buddySVG(k, 32);
      bdb.setAttribute('aria-label', 'Buddy: ' + nm + '. Tap to change.');
      bdb.title = 'Buddy: ' + nm;
    };
  bdset();
  const wb = $('#wtbtn'),
    wset = () => {
      const m = wtMode(),
        nm = WTIME.find(x => x[0] === m)[1];
      wb.innerHTML = ic(m === 'night' || (m === 'auto' && x3T() > 0.6) ? 'moon' : 'sun', 20) + '';
      wb.setAttribute('aria-label', 'Time of day: ' + nm + '. Tap to change.');
      wb.title = 'Time of day: ' + nm;
    };
  wset();
  wb.onclick = () => {
    const i = WTIME.findIndex(x => x[0] === wtMode()),
      nx = WTIME[(i + 1) % WTIME.length];
    lsSet('ll.wtime', nx[0]);
    wset();
    toast('Time of day: ' + nx[1]);
    hk();
  };
  const wtI = setInterval(() => {
    if (wtMode() === 'auto' && S && S.p && Math.abs(x3T() - (S.p.t || 0)) > 0.12) hk();
  }, 120000);
  teardowns.push(() => clearInterval(wtI));
  bdb.onclick = () => {
    const op = BUDDIES.filter(b => budOpen(b[0])),
      i = op.findIndex(b => b[0] === buddy()),
      nx = op[(i + 1) % op.length];
    if (op.length < 2) {
      const n = BUDDIES.filter(b => !budOpen(b[0])).sort((a, b) => BUD_NEED[a[0]] - BUD_NEED[b[0]])[0];
      toast(n ? n[1] + ' unlocks at ' + BUD_NEED[n[0]] + ' stars. You have ' + budStars() + '.' : 'Buddy: ' + buddy());
      return;
    }
    setBuddyPref(nx[0]);
    if (S && S.setBuddy) S.setBuddy(nx[0]);
    bdset();
    toast('Buddy: ' + nx[1]);
  };
  const dcb = $('#decobtn'),
    dp = $('#decop');
  dcb.innerHTML = ic('palette', 20);
  dcb.title = 'Decorate my world';
  dcb.setAttribute('aria-label', 'Decorate my world');
  dcb.setAttribute('aria-expanded', 'false');
  const dpDraw = () => {
    const r = rwGet(),
      by = t => RW.filter(x => x.t === t),
      tile = (x, on, sub, rm) => {
        const h = rwHas(x.id);
        return `<div class="dp-w"><button class="dp-b${h ? '' : ' lk'}${on ? ' on' : ''}" data-rw="${x.id}" ${h ? `aria-pressed="${!!on}"` : 'aria-disabled="true"'} aria-label="${esc(x.n + '. ' + (h ? sub : 'Locked. Find it on your learning path'))}">${RWI[x.id]}<span>${esc(x.n)}</span><small>${h ? sub : 'Locked'}</small></button>${rm ? `<button class="dp-rm" data-rm="${x.id}" aria-label="${esc('Put away ' + x.n)}">&times;</button>` : ''}</div>`;
      };
    dp.innerHTML = `<div class="dp-h"><b>Decorate my world</b><button class="dp-x" id="dpX" aria-label="Close">&times;</button></div>
     <p class="dp-s">Hats for ${esc(BUDDIES.find(b => b[0] === buddy())[1])}</p><div class="dp-g">${by('hat')
       .map(x => tile(x, r.hat === x.id, r.hat === x.id ? 'Wearing' : 'Wear'))
       .join('')}</div>
     <p class="dp-s">Little friend</p><div class="dp-g">${by('pal')
       .map(x => tile(x, r.pal === x.id, r.pal === x.id ? 'With you' : 'Call'))
       .join('')}</div>
     <p class="dp-s">Things to place</p><div class="dp-g">${by('decor')
       .map(x => tile(x, !!r.put[x.id], r.put[x.id] ? 'Move here' : 'Put here', !!r.put[x.id]))
       .join('')}</div>
     <p class="muted small" style="margin:0">Walk to a spot, then tap a thing to put it there. Find more treasures on your learning path.</p>`;
    $('#dpX').onclick = () => dpOpen(false);
    $$('[data-rm]', dp).forEach(
      b =>
        (b.onclick = () => {
          if (S && S.decoOff) S.decoOff(b.dataset.rm);
          dpDraw();
        }),
    );
    $$('[data-rw]', dp).forEach(
      b =>
        (b.onclick = () => {
          const x = RW.find(y => y.id === b.dataset.rw);
          if (!x) return;
          if (!rwHas(x.id)) {
            toast('Find this treasure on your learning path.');
            return;
          }
          if (!S) {
            toast('The island is still loading.');
            return;
          }
          if (x.t === 'hat') {
            r.hat = r.hat === x.id ? '' : x.id;
            save();
            S.wear();
          } else if (x.t === 'pal') {
            r.pal = r.pal === x.id ? '' : x.id;
            save();
            S.pal();
          } else {
            S.decoPut(x.id);
            toast(x.n + ' is here now.');
          }
          try {
            sfxPop();
          } catch (e) {}
          dpDraw();
          const again = $(`[data-rw="${x.id}"]`, dp);
          if (again) again.focus();
        }),
    );
  };
  const dpOpen = on => {
    dp.hidden = !on;
    dcb.setAttribute('aria-expanded', on ? 'true' : 'false');
    if (on) {
      dpDraw();
      $('#dpX').focus();
    } else dcb.focus();
  };
  dcb.onclick = () => dpOpen(dp.hidden);
  if (ISLDECO) {
    set_ISLDECO(false);
    dp.hidden = false;
    dcb.setAttribute('aria-expanded', 'true');
    dpDraw();
  }
  bb.onclick = () => {
    const on = !bgmOn();
    lsSet('lala_bgm', on ? '1' : '0');
    bset();
    if (on) bgmPlay();
    else if (BGM) BGM.pause();
  };
  teardowns.push(() => {
    bgmStop();
    setX3tok(X3tok + 1);
    const i = themeHooks.indexOf(hk);
    if (i >= 0) themeHooks.splice(i, 1);
    if (S) {
      set_ISLPOS(S.snap());
      S.dispose();
    }
  });
  Promise.all([loadThree(), import('../../features/meadow')])
    .then(([T, M]) => {
      if (tok !== X3tok || cur !== 'explore') return;
      const ld = $('#x3load');
      if (ld) ld.remove();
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
