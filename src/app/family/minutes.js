/* Counts learning time, one second at a time, and keeps the daily streak. */
import { calmOpen } from '../calm/state.js';
import { toast, todayStr } from '../core/dom.js';
import { save } from '../core/progress.js';
import { updateClock } from '../core/router.js';
import { cur } from '../core/routes.js';
import { G, session } from '../core/state.js';
import { tr } from '../i18n/translate.js';
import { studyUI } from '../pip/focus.js';
import { STREAK_SEC, streakCheck } from './stars.js';

const COUNTS = ['learn', 'play', 'together', 'talk', 'explore', 'world'];

export function init() {
  studyUI();
  setInterval(() => {
    if (document.hidden || calmOpen || !session || !G || !COUNTS.includes(cur)) return;
    const d = todayStr();
    G.mins[d] = (G.mins[d] || 0) + 1;
    if (G.mins[d] === STREAK_SEC && streakCheck()) {
      save();
      toast(tr('5 minutes today! Your streak is now') + ' ' + G.streak + '.');
    }
    if (G.mins[d] % 10 === 0) save();
    updateClock();
  }, 1000);
}
