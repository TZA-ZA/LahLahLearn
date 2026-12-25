import { settingsRedraw } from '../account/redraw.js';
import { breakSetBind, breakSetHTML } from '../calm/breaks.js';
import { $, $$, esc, todayStr } from '../core/dom.js';
import { minsToday, save } from '../core/progress.js';
import { P } from '../core/state.js';

export function settingsHTML() {
  const lim = P.limit || 0,
    opts = [
      [0, 'No limit'],
      [15, '15 min'],
      [20, '20 min'],
      [30, '30 min'],
      [45, '45 min'],
      [60, '60 min'],
    ];
  return `<section class="gr-sec"><div class="gr-sh"><div><h2 class="h3">Daily learning time</h2><p class="muted small">Learning time starts again from zero every morning. When the limit is reached, ${esc(P.name)} sees a kind "see you tomorrow" screen.</p></div></div>
   <div class="cg-who" id="lmt">${opts.map(([v, l]) => `<button class="cg-a ${v === lim ? 'on' : ''}" data-v="${v}"><b>${l}</b></button>`).join('')}</div>
   <div class="row" style="gap:10px"><span class="chip">Today: ${minsToday()} min used</span><button class="btn sm" id="lmb">Add 10 minutes today</button><span class="muted small" id="lmm" aria-live="polite"></span></div></section>
  ${breakSetHTML()}`;
}

export function bindSettings() {
  $$('#lmt .cg-a').forEach(
    b =>
      (b.onclick = () => {
        P.limit = +b.dataset.v;
        save(true);
        settingsRedraw();
      }),
  );
  $('#lmb').onclick = () => {
    P.bonus = { d: todayStr(), m: (P.bonus && P.bonus.d === todayStr() ? P.bonus.m : 0) + 10 };
    save(true);
    $('#lmm').textContent = 'Added. Today the limit is ' + ((P.limit || 0) + P.bonus.m) + ' minutes.';
  };
  breakSetBind();
}
