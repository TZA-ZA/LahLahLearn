import { $, esc } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { R } from '../core/routes.js';
import { BACK_SVG } from '../learn/learn-page.js';
import { ESS_X, PLAN_BASIC, planNow } from './prices.js';

/* A feature the family's Essentials plan does not include: a friendly picture, and a way for a grown-up to add it */
function pageLocked(arg) {
  const x = ESS_X.concat(PLAN_BASIC).find(y => y[0] === arg) || ESS_X[0];
  $('#page').innerHTML =
    `<div class="wrap lkd"><div class="lk-c"><span class="lk-ic" aria-hidden="true">${ic(x[2], 64)}<i>${ic('lock', 26)}</i></span><h2>${esc(x[1])}</h2><p class="muted">${esc(x[3])} ${planNow() === 'free' ? 'It is not part of the Free plan. A grown-up can choose a plan to unlock it.' : 'It is not switched on in your plan yet. A grown-up can add it on the Plans page.'}</p>
   <div class="row" style="justify-content:center;gap:12px"><button class="lpx-back" data-go="dashboard" aria-label="Back home">${BACK_SVG}</button><button class="btn pri lg" data-go="pricing">${ic('plus', 18)} ${planNow() === 'free' ? 'See plans' : 'Add ' + esc(x[1])}</button></div></div></div>`;
}

export function init() {
  R.locked = pageLocked;
}
