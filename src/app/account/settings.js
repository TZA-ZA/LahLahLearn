/* Settings panels that draw themselves. The settings page (features/settings) shows them one at a time. */
import { KIDS, KID_MAX } from '../billing/prices.js';
import { alertSetBind, alertSetHTML, safetyHTML } from '../care/alert-settings.js';
import { bindSettings, settingsHTML } from '../care/settings.js';
import { buddySVG } from '../core/buddy.js';
import { $, $$, esc, toast } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { P } from '../core/state.js';
import { ageLabel, kidAdd, kidBud, kidRemove, kidSwitch, kidsSync } from '../family/children.js';
import { namesBind, namesHTML } from '../grow/story-names.js';
import { aiSetBind, aiSetHTML } from '../pip/model-settings.js';

export let CONFIRM = '';

/* draws the open panel again after a change */
let again = () => {};
export const settingsRedraw = () => again();

export function timePanel(box, redraw) {
  again = redraw;
  box.innerHTML = settingsHTML();
  bindSettings();
}

export function alertsPanel(box, redraw) {
  again = redraw;
  box.innerHTML = alertSetHTML(false);
  alertSetBind(box, redraw);
}

export function safetyPanel(box, redraw) {
  again = redraw;
  box.innerHTML = safetyHTML();
  alertSetBind(box, redraw);
}

export function pipPanel(box, redraw) {
  again = redraw;
  box.innerHTML = aiSetHTML();
  aiSetBind(box, redraw);
}

export function namesPanel(box) {
  box.innerHTML = namesHTML();
  namesBind(box);
}

export function kidsPanel(box, redraw) {
  again = redraw;
  kidsSync();
  const L = KIDS ? KIDS.list : [],
    n = L.length;
  box.innerHTML = `<div class="card stack" style="gap:14px"><div class="row between"><b>Children on this account</b><span class="chip">${n} of ${KID_MAX}</span></div>
   <p class="muted small" style="margin-top:-6px">Each child has their own level, stars, buddy and comfort settings. The plan is shared.</p>
   <div class="stack" style="gap:10px">${L.map(k => `<div class="card flat row kid-row" style="flex-wrap:nowrap;gap:14px;padding:12px 16px"><span class="kid-av">${buddySVG(kidBud(k.buddy), 54)}</span><div class="stack" style="gap:2px;flex:1;min-width:0"><b>${esc(k.name)}${k.id === P.kid ? ' <span class="chip">Learning now</span>' : ''}</b><span class="muted small">${ageLabel(k)} · ${k.pts || 0} stars</span></div>${k.id !== P.kid ? `<button class="btn sm" data-ksw="${k.id}">Switch</button>` : ''}${n > 1 ? `<button class="btn sm ghost" data-krm="${k.id}" style="color:var(--warn)">${CONFIRM === 'k' + k.id ? 'Press again to remove' : 'Remove'}</button>` : ''}</div>`).join('')}</div>
   ${n < KID_MAX ? `<div class="row"><button class="btn pri" id="kAdd">${ic('plus', 18)} Add a child</button>${n > 1 ? '<button class="btn ghost" data-go="who">Open the profile picker</button>' : ''}</div>` : '<p class="muted small">This account has 3 children, the most one account can hold.</p><div class="row"><button class="btn ghost" data-go="who">Open the profile picker</button></div>'}</div>
   <div class="card flat row" style="justify-content:space-between;gap:10px"><b>Family plan</b><button class="btn sm" data-go="pricing">See plans</button></div>`;
  $$('[data-ksw]', box).forEach(
    b =>
      (b.onclick = async () => {
        CONFIRM = '';
        if (await kidSwitch(b.dataset.ksw, true)) {
          toast(P.name + ' is learning now');
          again();
        }
      }),
  );
  $$('[data-krm]', box).forEach(
    b =>
      (b.onclick = async () => {
        const id = b.dataset.krm;
        if (CONFIRM !== 'k' + id) {
          CONFIRM = 'k' + id;
          again();
          return;
        }
        CONFIRM = '';
        await kidRemove(id);
        again();
      }),
  );
  const a = $('#kAdd', box);
  if (a) a.onclick = kidAdd;
}

export function set_CONFIRM(value) {
  return (CONFIRM = value);
}
