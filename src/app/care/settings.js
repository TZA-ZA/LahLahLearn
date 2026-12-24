import { PREFS } from '../account/onboarding.js';
import { SET_REDRAW } from '../account/settings.js';
import { breakSetBind, breakSetHTML } from '../calm/breaks.js';
import { careDraw } from './overview.js';
import { $, $$, esc, todayStr } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { minsToday, save } from '../core/progress.js';
import { R } from '../core/routes.js';
import { P } from '../core/state.js';
import { applyA11y } from '../core/theme.js';

let careOld;

export function settingsHTML(user) {
  const lim = P.limit || 0,
    opts = [
      [0, 'No limit'],
      [15, '15 min'],
      [20, '20 min'],
      [30, '30 min'],
      [45, '45 min'],
      [60, '60 min'],
    ];
  return `<section class="gr-sec"><div class="gr-sh"><span class="gr-n">1</span><div><h3>Daily learning time</h3><p class="muted small">Learning time starts again from zero every morning. When the limit is reached, ${esc(P.name)} sees a kind "see you tomorrow" screen.</p></div></div>
   <div class="cg-who" id="lmt">${opts.map(([v, l]) => `<button class="cg-a ${v === lim ? 'on' : ''}" data-v="${v}"><b>${l}</b></button>`).join('')}</div>
   <div class="row" style="gap:10px"><span class="chip">Today: ${minsToday()} min used</span><button class="btn sm" id="lmb">Add 10 minutes today</button><span class="muted small" id="lmm" aria-live="polite"></span></div></section>
  ${breakSetHTML()}
  <section class="gr-sec"><div class="gr-sh"><span class="gr-n">3</span><div><h3>Comfort settings for ${esc(P.name)}</h3><p class="muted small">Changes apply straight away.</p></div></div>
   <div class="stack" style="gap:12px">${PREFS.map(p => `<label class="row" style="gap:14px;flex-wrap:nowrap;align-items:flex-start;cursor:pointer"><input type="checkbox" data-pf="${p[0]}" role="switch" ${P.prefs && P.prefs[p[0]] ? 'checked' : ''} style="margin-top:2px"><span><b>${p[1]}</b><br><small class="muted">${p[2]}</small></span></label>`).join('')}</div>
   <button class="btn" data-go="profile">All settings ${ic('arrow', 15)}</button></section>`;
}

export function bindSettings(user) {
  $$('#lmt .cg-a').forEach(
    b =>
      (b.onclick = () => {
        P.limit = +b.dataset.v;
        save(true);
        (SET_REDRAW || careDraw)();
      }),
  );
  $('#lmb').onclick = () => {
    P.bonus = { d: todayStr(), m: (P.bonus && P.bonus.d === todayStr() ? P.bonus.m : 0) + 10 };
    save(true);
    $('#lmm').textContent = 'Added. Today the limit is ' + ((P.limit || 0) + P.bonus.m) + ' minutes.';
  };
  $$('[data-pf]').forEach(
    c =>
      (c.onchange = () => {
        P.prefs = P.prefs || {};
        P.prefs[c.dataset.pf] = c.checked;
        try {
          applyA11y();
        } catch (e) {}
        save(true);
      }),
  );
  breakSetBind();
}

export function init() {
  careOld = R.care;
}
