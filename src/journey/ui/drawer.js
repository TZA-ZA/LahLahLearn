import { ic } from '../../app/core/icons.js';
import { ICON, TOD_IC } from '../art/icons.js';
import { $, esc } from '../core/helpers.js';
import { TODS } from '../core/play-styles.js';
import { S, emit, save } from '../core/save.js';
import { todTarget } from '../scene/day-night.js';
import { sfx } from '../sound/audio.js';
import { toast } from './messages.js';

/* The menu holds everything that is not needed all the time, so the screen keeps only the next place, the map and this button.
   "Buttons" in the settings adds more: "Some" the car, "All" also the small map and the coins (see hud.css, .h0 to .h2). */
export function openDrawer() {
  $('#setp').hidden = true;
  $('#drawer').hidden = false;
  $('#bmenu').setAttribute('aria-expanded', 'true');
  $('#bdclose').focus({ preventScroll: true });
  sfx('tick');
}

export function closeDrawer() {
  const d = $('#drawer');
  if (!d || d.hidden) return;
  d.hidden = true;
  $('#bmenu').setAttribute('aria-expanded', 'false');
}

/* only one pop-up at a time: settings and the menu close when anything else opens */
export function closePops() {
  const sp = $('#setp');
  if (sp) sp.hidden = true;
  closeDrawer();
}

/* time of day */
export function todBtn() {
  const t = TODS.find(t => t[0] === S.settings.tod) || TODS[0],
    w = todTarget(),
    b = $('#btod');
  const pic = t[0] === 'auto' ? (w.night > 0.5 ? 'moon' : w.sunset > 0.5 ? 'sunset' : w.sunrise > 0.5 ? 'sunrise' : 'sun') : TOD_IC[t[0]],
    k = pic + t[0];
  if (b.dataset.k !== k) {
    b.dataset.k = k;
    b.innerHTML = ICON(pic, 40) + `<span class="lb">Sky</span><b>${esc(t[1])}</b>`;
  }
  b.setAttribute('aria-label', 'Time of day: ' + t[1]);
}

export function cycleTod() {
  const i = TODS.findIndex(t => t[0] === S.settings.tod);
  S.settings.tod = TODS[(i + 1) % TODS.length][0];
  save();
  todBtn();
  const t = TODS.find(t => t[0] === S.settings.tod);
  toast('Sky: ' + t[1] + (t[0] === 'auto' ? ', follows the real clock' : ''));
  emit('time-of-day', { tod: t[0] });
}

export function init() {
  $('#bmap').innerHTML = ic('compass', 27);
  $('#bmenu').innerHTML = ic('dots', 27);
  const d = $('#drawer');
  $('#bdclose').onclick = closeDrawer;
  // a tap beside the menu, or on one of its tiles, closes it; the sky stays open to try the next one
  d.addEventListener('click', e => {
    if (e.target === d || e.target.closest('.dt:not(#btod)')) closeDrawer();
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && !d.hidden) {
      closeDrawer();
      $('#bmenu').focus({ preventScroll: true });
    }
  });
  document.addEventListener(
    'pointerdown',
    e => {
      const sp = $('#setp');
      if (sp && !sp.hidden && !e.target.closest('#setp')) sp.hidden = true;
    },
    true,
  );
}
