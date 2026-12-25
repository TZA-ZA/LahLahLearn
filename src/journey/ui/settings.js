import { ART, ICON, MODE_ART, TOD_IC } from '../art/icons.js';
import { $, $$, esc } from '../core/helpers.js';
import { MODE, MODES, MV, TODS, set_MV } from '../core/play-styles.js';
import { S, SAVE_KEY, emit, freshState, lsSet, save, set_S } from '../core/save.js';
import { buildGrass, grassClear, grassOn } from '../scene/grass.js';
import { groundRepaint } from '../scene/islands.js';
import { FX, applyMagic } from '../scene/magic.js';
import { setVol, speak } from '../sound/audio.js';
import { applyMode, openAdjust } from './adjust.js';
import { closeDrawer, cycleTod } from './drawer.js';
import { enqueue, hideOv, showOv, toast } from './messages.js';

/* ================= settings ================= */
const GFX_N = { auto: 'Auto', low: 'Fast', med: 'Nice', high: 'Best' };

export const modeKey = () => (MODES[S.settings.mode] ? S.settings.mode : 'adventure');

export function openSettings() {
  closeDrawer();
  const p = $('#setp');
  if (!p.hidden) {
    p.hidden = true;
    return;
  }
  const I = n => ICON(n, 28),
    row = (k, ic, l) => `<button data-s="${k}">${I(ic)} ${l}<b>${S.settings[k] ? 'On' : 'Off'}</b></button>`,
    td = TODS.find(t => t[0] === S.settings.tod) || TODS[0];
  p.innerHTML =
    `<h2>Settings</h2><button class="x" id="sX" aria-label="Close">${ICON('x', 24)}</button><button id="sMode">${I(MODE_ART[modeKey()][1])} Play style<b>${MODE().name}${Object.keys(S.settings.adj || {}).length ? ' *' : ''}</b></button><button id="sAdj">${I('sliders')} Change things<b>…</b></button><button id="sTod">${I(TOD_IC[td[0]])} Time of day<b>${td[1]}</b></button>` +
    row('music', 'note', 'Music') +
    row('sfx', 'speaker', 'Sounds') +
    row('voice', 'talk', 'Read aloud') +
    `<button id="sGfx">${I('picture')} Graphics<b>${GFX_N[S.settings.gfx] || 'Auto'}</b></button><button id="sGrass">${I('leaf')} Grass<b>${modeKey() === 'simple' ? 'Off' : { full: 'Full', light: 'Light', off: 'Off' }[S.settings.grass || 'off']}</b></button><button id="sReset">${I('redo')} Start over<b>…</b></button>`;
  p.hidden = false;
  $('#sX').onclick = () => (p.hidden = true);
  $$('#setp [data-s]').forEach(
    b =>
      (b.onclick = () => {
        const k = b.dataset.s;
        S.settings[k] = S.settings[k] ? 0 : 1;
        save();
        setVol();
        if (k === 'voice' && !S.settings.voice && window.speechSynthesis) speechSynthesis.cancel();
        p.hidden = true;
        openSettings();
      }),
  );
  $('#sMode').onclick = () => {
    p.hidden = true;
    enqueue(d => pickMode(d));
  };
  $('#sAdj').onclick = () => {
    p.hidden = true;
    enqueue(d => openAdjust(d));
  };
  $('#sTod').onclick = () => {
    cycleTod();
    p.hidden = true;
    openSettings();
  };
  $('#sGrass').onclick = () => {
    const o = ['full', 'light', 'off'],
      i = o.indexOf(S.settings.grass || 'off');
    S.settings.grass = o[(i + 1) % 3];
    save();
    grassClear();
    if (grassOn()) buildGrass();
    groundRepaint();
    p.hidden = true;
    openSettings();
  };
  $('#sGfx').onclick = () => {
    const o = ['auto', 'low', 'med', 'high'],
      i = o.indexOf(S.settings.gfx);
    S.settings.gfx = o[(i + 1) % 4];
    save();
    grassClear();
    applyMagic();
    groundRepaint();
    p.hidden = true;
    openSettings();
  };
  let arm = false;
  $('#sReset').onclick = e => {
    if (!arm) {
      arm = true;
      e.currentTarget.innerHTML = 'Tap again to erase progress<b>!</b>';
      return;
    }
    lsSet(SAVE_KEY, '');
    set_S(freshState());
    lsSet(SAVE_KEY, JSON.stringify(S));
    location.reload();
  };
}

/* ================= play styles ================= */
export function pickMode(done) {
  showOv(`<div class="card modes" role="dialog" aria-modal="true" aria-label="Choose how to play"><h2>How do you like to play?</h2>
  <div class="mgrid">${Object.keys(MODES)
    .map(k => {
      const m = MODES[k];
      return `<button class="mcard${S.settings.mode === k ? ' on' : ''}" data-m="${k}" aria-label="${esc(m.name + '. ' + m.kid)}"><span class="mi">${ART(MODE_ART[k][0], 74, 90)}${ICON(MODE_ART[k][1], 40)}</span><b>${m.name}</b><span class="mk w1up">${esc(m.kid)}</span></button>`;
    })
    .join('')}</div>
  <div class="rowc"><button class="btn sm" id="mAdj">${ICON('sliders', 24)} Change things</button></div></div>`);
  speak(
    'How do you like to play? ' +
      Object.values(MODES)
        .map(m => m.name)
        .join(', ') +
      '.',
  );
  $$('#ov [data-m]').forEach(
    b =>
      (b.onclick = () => {
        setMode(b.dataset.m);
        hideOv();
        toast(MODE().name + ': ' + MODE().kid);
        speak(MODE().name + '. ' + MODE().kid);
        done && done();
      }),
  );
  $('#mAdj').onclick = () => {
    S.settings.picked = 1;
    save();
    hideOv();
    openAdjust(done);
  };
}

function setMode(k) {
  S.settings.mode = k;
  S.settings.picked = 1;
  S.settings.adj = {};
  set_MV(MV + 1);
  save();
  applyMode();
  emit('mode', { mode: k });
  try {
    if (grassOn() !== !!(FX.grass && FX.grass.length)) {
      grassClear();
      if (grassOn()) buildGrass();
      groundRepaint();
    }
  } catch (e) {}
}
