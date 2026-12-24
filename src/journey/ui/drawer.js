import { ICON, TOD_IC } from '../art/icons.js';
import { $, esc } from '../core/helpers.js';
import { MODE, TODS } from '../core/play-styles.js';
import { S, emit, save } from '../core/save.js';
import { todTarget } from '../scene/day-night.js';
import { sfx } from '../sound/audio.js';
import { toast } from './messages.js';

/* the top bar: "Buttons: Few" keeps only coins and the More menu, "Some" adds Shop and Map, "All" puts every button on screen */
const DRAWER_IDS = ['#bquest', '#balbum', '#btod', '#badj', '#bset'];

export function layoutHud() {
  const h = MODE().k.hud,
    tr = $('#top .tr'),
    dr = $('#drawer'),
    menu = $('#bmenu');
  if (!tr || !dr || !menu) return;
  const inline = h === 2 ? ['#btod', '#bquest', '#balbum', '#bshop', '#bmap', '#badj', '#bset'] : h === 1 ? ['#bshop', '#bmap'] : [],
    inDrawer = h === 2 ? [] : h === 1 ? DRAWER_IDS : ['#bshop', '#bmap'].concat(DRAWER_IDS);
  inline.forEach(s => {
    const e = $(s);
    e.className = 'ib panel' + (s === '#bshop' ? ' big' : '');
    tr.insertBefore(e, menu);
  });
  inDrawer.forEach(s => {
    const e = $(s);
    e.className = 'dt';
    dr.appendChild(e);
  });
  menu.hidden = h === 2;
  closeDrawer();
}

export function openDrawer() {
  const d = $('#drawer');
  $('#setp').hidden = true;
  d.hidden = false;
  $('#bmenu').setAttribute('aria-expanded', 'true');
  sfx('tick');
}

/* only one pop-up at a time: settings and the More menu close when anything else opens or you tap elsewhere */
export function closePops() {
  const sp = $('#setp');
  if (sp) sp.hidden = true;
  closeDrawer();
}

export function closeDrawer() {
  const d = $('#drawer');
  if (d) d.hidden = true;
  const m = $('#bmenu');
  if (m) m.setAttribute('aria-expanded', 'false');
}

/* time of day */
export function todBtn() {
  const t = TODS.find(t => t[0] === S.settings.tod) || TODS[0],
    w = todTarget(),
    b = $('#btod');
  const ic = t[0] === 'auto' ? (w.night > 0.5 ? 'moon' : w.sunset > 0.5 ? 'sunset' : w.sunrise > 0.5 ? 'sunrise' : 'sun') : TOD_IC[t[0]],
    k = ic + t[0];
  if (b.dataset.k !== k) {
    b.dataset.k = k;
    b.innerHTML = ICON(ic, 30) + `<span class="lb">${esc(t[1])}</span>`;
  }
  b.title = 'Time of day: ' + t[1];
  b.setAttribute('aria-label', 'Time of day: ' + t[1]);
}

export function cycleTod() {
  closeDrawer();
  const i = TODS.findIndex(t => t[0] === S.settings.tod);
  S.settings.tod = TODS[(i + 1) % TODS.length][0];
  save();
  todBtn();
  const t = TODS.find(t => t[0] === S.settings.tod);
  toast('Sky: ' + t[1] + (t[0] === 'auto' ? ', follows the real clock' : ''));
  emit('time-of-day', { tod: t[0] });
}

export function init() {
  document.addEventListener(
    'pointerdown',
    e => {
      const sp = $('#setp');
      if (sp && !sp.hidden && !e.target.closest('#setp,#bset')) sp.hidden = true;
      const d = $('#drawer');
      if (d && !d.hidden && !e.target.closest('#drawer,#bmenu,#setp')) closeDrawer();
    },
    true,
  );
}
