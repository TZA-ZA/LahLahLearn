import { $, esc } from '../core/dom.js';
import { withPage } from '../core/overlay.js';
import { save } from '../core/progress.js';
import { go } from '../core/router.js';
import { G, P } from '../core/state.js';
import { curGet, curUnitDone } from '../learn/course-state.js';
import { CURR } from '../learn/curriculum.js';
import { sfxStar } from '../sound/effects.js';
import { say } from '../voice/say.js';

/* ===== Journey and treasures =====
   Each class is a path of stepping stones. Steps open one at a time, in order; the class test opens when every step is done.
   Treasure chests on the path give things for My World: hats for the buddy, a little friend, decorations to place.
   Kept calm on purpose: no timers, nothing is ever lost, and stars stay capped at 5 a day.
   G.rw = {got:{id:time}, put:{decorId:[x,z,rot]}, hat:id|'', pal:id|''} */
export const RWI = {
  chest:
    '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M7 21c0-7 5-11 11-11h12c6 0 11 4 11 11v3H7z" fill="#b9793f"/><rect x="7" y="22" width="34" height="17" rx="3" fill="#9a5f2c"/><rect x="7" y="20" width="34" height="5" fill="#f2c14e"/><rect x="20" y="10" width="8" height="29" fill="#f2c14e"/><rect x="19.5" y="19" width="9" height="10" rx="2.5" fill="#ffd978" stroke="#d9a32f" stroke-width="1.4"/><circle cx="24" cy="23.5" r="1.7" fill="#8a5a12"/></svg>',
  'hat-party':
    '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 7l13 31H11z" fill="#e583ad"/><path d="M19.4 18h9.2l2.5 6H16.9zM14.4 30h19.2l2.5 6H11.9z" fill="#ffd978"/><ellipse cx="24" cy="38.5" rx="14.5" ry="3.6" fill="#7fb7e6"/><circle cx="24" cy="7" r="4" fill="#f2c14e"/></svg>',
  'd-balloons':
    '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 27c2 5 6 9 9 16M24 24v19M34 27c-2 5-6 9-9 16" stroke="#8a8f8a" stroke-width="1.6" fill="none" stroke-linecap="round"/><ellipse cx="13" cy="17" rx="8" ry="10" fill="#e0765c"/><ellipse cx="35" cy="17" rx="8" ry="10" fill="#7fb7e6"/><ellipse cx="24" cy="13" rx="8.5" ry="10.5" fill="#f2c14e"/><ellipse cx="21" cy="9" rx="2.2" ry="3.2" fill="#fff" opacity=".55"/></svg>',
  'd-rainbow':
    '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M5 37a19 19 0 0138 0" fill="none" stroke="#e0765c" stroke-width="5"/><path d="M10 37a14 14 0 0128 0" fill="none" stroke="#f2c14e" stroke-width="5"/><path d="M15 37a9 9 0 0118 0" fill="none" stroke="#5cbf7f" stroke-width="5"/><ellipse cx="8" cy="38" rx="7" ry="4.5" fill="#eef4f8"/><ellipse cx="40" cy="38" rx="7" ry="4.5" fill="#eef4f8"/></svg>',
  'hat-flower':
    '<svg viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="24" cy="25" rx="17" ry="9" fill="none" stroke="#5cbf7f" stroke-width="4"/><g fill="#e583ad"><circle cx="8" cy="23" r="5"/><circle cx="40" cy="23" r="5"/><circle cx="24" cy="34" r="5.5"/></g><g fill="#ffd978"><circle cx="15" cy="31" r="4.5"/><circle cx="33" cy="31" r="4.5"/></g><g fill="#fff"><circle cx="8" cy="23" r="1.8"/><circle cx="40" cy="23" r="1.8"/><circle cx="24" cy="34" r="2"/></g><g fill="#e0765c"><circle cx="15" cy="31" r="1.6"/><circle cx="33" cy="31" r="1.6"/></g></svg>',
  'd-windmill':
    '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M18 43l3-22h6l3 22z" fill="#f6e3c0"/><rect x="21.5" y="34" width="5" height="9" rx="2.5" fill="#b9793f"/><g fill="#e0765c"><path d="M24 20L10 8l6-3z"/><path d="M24 20l14-12 3 6z"/><path d="M24 20l14 12-6 3z"/><path d="M24 20L10 32l-3-6z"/></g><circle cx="24" cy="20" r="3.2" fill="#f2c14e"/></svg>',
  'pal-butterfly':
    '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M23 24C17 10 6 9 6 18c0 7 9 9 17 6z" fill="#b79df0"/><path d="M25 24c6-14 17-15 17-6 0 7-9 9-17 6z" fill="#b79df0"/><path d="M23 25c-8 1-13 7-9 12 4 4 8-3 9-12z" fill="#e583ad"/><path d="M25 25c8 1 13 7 9 12-4 4-8-3-9-12z" fill="#e583ad"/><rect x="22.4" y="17" width="3.2" height="20" rx="1.6" fill="#3a2f55"/><path d="M23 18c-1-4-3-6-5-7M25 18c1-4 3-6 5-7" stroke="#3a2f55" stroke-width="1.5" fill="none" stroke-linecap="round"/><circle cx="13" cy="17" r="2.4" fill="#fff" opacity=".7"/><circle cx="35" cy="17" r="2.4" fill="#fff" opacity=".7"/></svg>',
  'hat-crown':
    '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M7 36L5 15l10 9 9-14 9 14 10-9-2 21z" fill="#f2c14e"/><rect x="7" y="33" width="34" height="7" rx="2" fill="#d9a32f"/><circle cx="24" cy="36.5" r="2.4" fill="#e0765c"/><circle cx="14" cy="36.5" r="2" fill="#7fb7e6"/><circle cx="34" cy="36.5" r="2" fill="#5cbf7f"/><circle cx="5" cy="14" r="2.6" fill="#ffd978"/><circle cx="24" cy="9" r="2.8" fill="#ffd978"/><circle cx="43" cy="14" r="2.6" fill="#ffd978"/></svg>',
  'd-fountain':
    '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 9c-7 0-10 5-10 11M24 9c7 0 10 5 10 11M24 7v14" stroke="#7fc8ee" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M15 23c0 4 4 7 9 7s9-3 9-7z" fill="#b9c4cc"/><ellipse cx="24" cy="23" rx="9" ry="2.6" fill="#cfe9f7"/><rect x="21.5" y="29" width="5" height="7" fill="#a5b1ba"/><path d="M7 36c0 5 7 8 17 8s17-3 17-8z" fill="#b9c4cc"/><ellipse cx="24" cy="36" rx="17" ry="4.5" fill="#7fc8ee"/></svg>',
  'd-trophy':
    '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="17" y="34" width="14" height="5" rx="1.5" fill="#b9793f"/><rect x="13" y="39" width="22" height="5" rx="2" fill="#9a5f2c"/><path d="M24 3l5.3 10.8 11.9 1.7-8.6 8.4 2 11.8L24 30.1l-10.6 5.6 2-11.8-8.6-8.4 11.9-1.7z" fill="#f2c14e"/><path d="M24 9l3.4 6.9 7.6 1.1-5.5 5.4 1.3 7.6L24 26.4z" fill="#ffd978"/></svg>',
};

export const RW = [
  { id: 'hat-party', n: 'Party hat', t: 'hat', lv: 0, at: 'c1' },
  { id: 'd-balloons', n: 'Balloons', t: 'decor', lv: 0, at: 'c2' },
  { id: 'd-rainbow', n: 'Rainbow arch', t: 'decor', lv: 0, at: 'test' },
  { id: 'hat-flower', n: 'Flower crown', t: 'hat', lv: 1, at: 'c1' },
  { id: 'd-windmill', n: 'Windmill', t: 'decor', lv: 1, at: 'c2' },
  { id: 'pal-butterfly', n: 'Butterfly friend', t: 'pal', lv: 1, at: 'test' },
  { id: 'hat-crown', n: 'Golden crown', t: 'hat', lv: 2, at: 'c1' },
  { id: 'd-fountain', n: 'Fountain', t: 'decor', lv: 2, at: 'c2' },
  { id: 'd-trophy', n: 'Star statue', t: 'decor', lv: 2, at: 'test' },
];

export const RW_AT = { c1: 3, c2: 6 };

/* a chest opens after this many steps of the class */
export const JR_O = [0, -1, 0, 1];

export const JR_STAR =
  '<svg width="36" height="36" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z" fill="currentColor"/></svg>';

export let RWNEW = null;

export let ISLDECO = false;

export function rwGet() {
  if (!G.rw) G.rw = { got: {}, put: {}, hat: '', pal: '' };
  const r = G.rw;
  r.got = r.got || {};
  r.put = r.put || {};
  return r;
}

export const rwHas = id => !!rwGet().got[id];

export const rwFor = (lv, at) => RW.find(x => x.lv === lv && x.at === at);

export const rwKind = x => (x.t === 'hat' ? 'Hat for your buddy' : x.t === 'pal' ? 'Little friend' : 'For My World');

export function rwGive(id) {
  const r = rwGet(),
    x = RW.find(y => y.id === id);
  if (!x || r.got[id]) return false;
  r.got[id] = Date.now();
  if (x.t === 'hat' && !r.hat) r.hat = id;
  if (x.t === 'pal' && !r.pal) r.pal = id;
  save();
  return true;
}

export function rwChest(lvI, at) {
  const lv = CURR[lvI],
    x = rwFor(lvI, at);
  if (!lv || !x) return null;
  return { x, st: rwHas(x.id) ? 'open' : lv.units.slice(0, RW_AT[at]).every(curUnitDone) ? 'ready' : 'lock' };
}

/* a child placed straight into a higher class, or one who passed a test before treasures existed, still gets those treasures */
export function rwSync() {
  const c = curGet(),
    nw = [];
  RW.forEach(x => {
    if (!rwHas(x.id) && (x.lv < c.lv || (c.grad && x.at === 'test')) && rwGive(x.id)) nw.push(x);
  });
  return nw;
}

export function rwShow(xs, then) {
  const ov = $('#overlay');
  if (!ov || !xs || !xs.length) return;
  const prev = document.activeElement;
  const off = () => {
    ov.innerHTML = '';
    document.removeEventListener('keydown', key, true);
  };
  const shut = () => {
    off();
    if (then) then();
    else if (prev && prev.focus)
      try {
        prev.focus();
      } catch (e) {}
  };
  const key = e => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      shut();
    }
  };
  const one = xs.length === 1,
    what = one
      ? xs[0].t === 'hat'
        ? 'A hat for your buddy.'
        : xs[0].t === 'pal'
          ? 'A little friend who flies with you.'
          : 'Something new for My World.'
      : 'They are waiting in My World.';
  ov.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="rwT" aria-describedby="rwD"><div class="card stack rw-card"><div class="rw-burst" aria-hidden="true">${xs.map(x => `<span class="rw-i">${RWI[x.id]}</span>`).join('')}</div><h3 id="rwT">${one ? 'You found a treasure!' : 'You found treasures!'}</h3><p id="rwD"><b>${xs.map(x => esc(x.n)).join(', ')}</b><br><span class="muted small">${what}</span></p><div class="row" style="justify-content:center;gap:10px;flex-wrap:wrap"><button class="btn pri lg" id="rwOk">Keep going</button><button class="btn" id="rwDeco">Decorate my world</button></div></div></div>`;
  document.addEventListener('keydown', key, true);
  withPage(off);
  $('#rwOk').onclick = shut;
  $('#rwDeco').onclick = () => {
    off();
    ISLDECO = true;
    go('explore-island');
  };
  $('#rwOk').focus();
  try {
    sfxStar(3, true);
  } catch (e) {}
  try {
    if (P && P.prefs && P.prefs.voice) say((one ? 'You found a treasure! ' : 'You found treasures! ') + xs.map(x => x.n).join(', ') + '.');
  } catch (e) {}
}

export function set_RWNEW(value) {
  return (RWNEW = value);
}
export function set_ISLDECO(value) {
  return (ISLDECO = value);
}
