import { ICON, MODE_ART } from '../art/icons.js';
import { $, $$, esc } from '../core/helpers.js';
import { MODE, MODES, MV, set_MV } from '../core/play-styles.js';
import { S, save } from '../core/save.js';
import { PL, rideBtn } from '../player/player.js';
import { applyMagic } from '../scene/magic.js';
import { setVol, sfx, speak } from '../sound/audio.js';
import { W, renderer } from '../three/core.js';
import { layoutHud } from './drawer.js';
import { hud } from './hud.js';
import { hideOv, showOv } from './messages.js';
import { modeKey } from './settings.js';
import { jcard } from './stop-card.js';

/* every part of a play style can be turned up or down, with pictures for each choice */
const KNOBS = [
  [
    'words',
    'open',
    'Words',
    'Pictures only, or words too',
    [
      ['None', 'picture'],
      ['A few', 'talk'],
      ['All', 'book'],
    ],
  ],
  [
    'hud',
    'btns',
    'Buttons',
    'How many buttons show',
    [
      ['Few', 'lv1'],
      ['Some', 'lv2'],
      ['All', 'lv3'],
    ],
  ],
  [
    'pops',
    'popup',
    'Pop-ups',
    'Gifts, news and surprise cards',
    [
      ['Few', 'lv1'],
      ['Some', 'lv2'],
      ['All', 'lv3'],
    ],
  ],
  [
    'motion',
    'sparkle',
    'Sparkles',
    'Confetti, bouncing and shine',
    [
      ['Still', 'lv1'],
      ['Soft', 'lv2'],
      ['Lively', 'lv3'],
    ],
  ],
  [
    'sound',
    'speaker',
    'Sounds',
    'Gentle or lively',
    [
      ['Soft', 'lv1'],
      ['Middle', 'lv2'],
      ['Lively', 'lv3'],
    ],
  ],
  [
    'colour',
    'palette',
    'Colours',
    '',
    [
      ['Soft', 'soft'],
      ['Bright', 'bright'],
    ],
  ],
  [
    'length',
    'timer',
    'Game length',
    'Questions in each game',
    [
      ['Short', 'lv1'],
      ['Long', 'lv3'],
    ],
  ],
  [
    'timers',
    'flag',
    'Timers',
    '',
    [
      ['Off', 'x'],
      ['On', 'check'],
    ],
  ],
  [
    'busy',
    'butterfly',
    'Busy world',
    'Birds, rain, fireflies, jumping fish',
    [
      ['Quiet', 'lv1'],
      ['Lively', 'lv3'],
    ],
  ],
  [
    'startle',
    'leaf',
    'Surprises',
    'Gentle games: moles wave, balloons float, no bumps',
    [
      ['Gentle', 'leaf'],
      ['Normal', 'lv3'],
    ],
  ],
  [
    'reading',
    'eye',
    'Reading help',
    'Clear letters, words read aloud and lit up',
    [
      ['Off', 'x'],
      ['On', 'check'],
    ],
  ],
  [
    'plan',
    'arrow',
    'Picture plan',
    'Shows what comes next, says "last one"',
    [
      ['Off', 'x'],
      ['On', 'check'],
    ],
  ],
  [
    'breaks',
    'up',
    'Wiggle breaks',
    'A movement break every 3 games',
    [
      ['Off', 'x'],
      ['On', 'check'],
    ],
  ],
];

function setKnob(k, v) {
  S.settings.adj = S.settings.adj || {};
  const P = (MODES[S.settings.mode] || MODES.adventure).k;
  if (P[k] === v) delete S.settings.adj[k];
  else S.settings.adj[k] = v;
  set_MV(MV + 1);
  save();
  applyMode();
}

export function openAdjust(done) {
  const m = MODE(),
    row = (key, ic, label, sub, opts, cur) =>
      `<div class="krow"${sub ? ` title="${esc(sub)}"` : ''}><span class="kic">${ICON(ic, 30)}</span><span class="kl">${label}</span><div class="seg" role="radiogroup" aria-label="${label}">${opts.map((o, v) => `<button data-kn="${key}" data-v="${v}" class="${cur === v ? 'on' : ''}" role="radio" aria-checked="${cur === v}" aria-label="${label}: ${o[0]}">${ICON(o[1], 28)}<span>${o[0]}</span></button>`).join('')}</div></div>`;
  showOv(`<div class="card adj" role="dialog" aria-modal="true" aria-label="Change things"><button class="x" aria-label="Close">${ICON('x', 22)}</button><h2>${ICON('sliders', 40)} Change things</h2><p class="kstyle">${ICON(MODE_ART[modeKey()][1], 22)} ${esc(m.name)}</p>
  <div class="kgrid">${KNOBS.map(k => row(k[0], k[1], k[2], k[3], k[4], m.k[k[0]])).join('')}${row(
    'music',
    'note',
    'Music',
    '',
    [
      ['Off', 'x'],
      ['On', 'check'],
    ],
    S.settings.music ? 1 : 0,
  )}${row(
    'voice',
    'talk',
    'Read aloud',
    '',
    [
      ['Off', 'x'],
      ['On', 'check'],
    ],
    S.settings.voice ? 1 : 0,
  )}</div>
  <div class="rowc"><button class="btn go" data-focus id="adjOk">${ICON('check', 26)} Done</button><button class="btn sm" id="adjReset">${ICON('redo', 22)} Back to ${esc(m.name)}</button></div></div>`);
  speak('Change things. Tap a picture to choose.');
  $$('#ov [data-kn]').forEach(
    b =>
      (b.onclick = () => {
        const k = b.dataset.kn,
          v = +b.dataset.v;
        if (k === 'music' || k === 'voice') {
          S.settings[k] = v;
          save();
          setVol();
          if (k === 'voice' && !v && window.speechSynthesis) speechSynthesis.cancel();
        } else setKnob(k, v);
        $$('#ov [data-kn="' + k + '"]').forEach(x => {
          const on = +x.dataset.v === v;
          x.classList.toggle('on', on);
          x.setAttribute('aria-checked', String(on));
        });
        sfx('tick');
        speak(b.getAttribute('aria-label'));
      }),
  );
  const fin = () => {
    hideOv();
    jcard(true);
    done && done();
  };
  $('#adjOk').onclick = fin;
  $('#ov .x').onclick = fin;
  $('#adjReset').onclick = () => {
    S.settings.adj = {};
    set_MV(MV + 1);
    save();
    applyMode();
    openAdjust(done);
  };
}

export function applyMode(first) {
  const m = MODE(),
    b = document.body;
  Object.keys(MODES).forEach(k => b.classList.toggle('m-' + k, S.settings.mode === k));
  b.classList.toggle('rd', !!m.read);
  b.classList.toggle('gentle', !!m.gentle);
  W.swayMats.forEach(x => {
    if (x.userData.sw && x.userData.sw0 != null) x.userData.sw.value = x.userData.sw0 * [0, 0.6, 1][m.k.motion];
  });
  [0, 1, 2].forEach(i => {
    b.classList.toggle('w' + i, m.k.words === i);
    b.classList.toggle('h' + i, m.k.hud === i);
    b.classList.toggle('fx' + i, m.k.motion === i);
  });
  b.classList.toggle('soft', !!m.soft);
  if (renderer) renderer.domElement.style.filter = m.soft ? 'saturate(.8) contrast(.94) brightness(1.03)' : '';
  if (m.read && !document.getElementById('lexend')) {
    const l = document.createElement('link');
    l.id = 'lexend';
    l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Lexend:wght@400;600;700&display=swap';
    document.head.appendChild(l);
  }
  layoutHud();
  setVol();
  if (PL) rideBtn();
  if (!first) {
    jcard(true);
    hud();
    applyMagic();
  }
}
