import { CAL_IC, ICON } from '../art/icons.js';
import { $, todayStr } from '../core/helpers.js';
import { MODE } from '../core/play-styles.js';
import { S, save } from '../core/save.js';
import { giveItem, randomItem, revealCoins, revealItem } from './items.js';
import { giveSticker } from './levels.js';
import { addCoins, addGems } from '../ui/hud.js';
import { enqueue, hideOv, showOv, toast } from '../ui/messages.js';

const CAL_R = [
  ['c', 20],
  ['g', 1],
  ['c', 40],
  ['i', 160],
  ['c', 60],
  ['g', 3],
  ['i', 420],
];

/** @param {boolean} [quiet] the present goes straight into the bag, without a window */
export function calendar(quiet) {
  const d = todayStr();
  if (S.cal.last === d) return;
  S.cal.n++;
  S.cal.last = d;
  save();
  const k = (S.cal.n - 1) % 7,
    R = CAL_R[k];
  if (S.cal.n >= 7) giveSticker('x-week');
  if (quiet || MODE().pops < 2) {
    let what = '';
    if (R[0] === 'c') {
      addCoins(R[1]);
      what = '+' + R[1] + ' 🪙';
    } else if (R[0] === 'g') {
      addGems(R[1]);
      what = '+' + R[1] + ' 💎';
    } else {
      const it = randomItem(R[1]);
      if (it) {
        giveItem(it.id);
        what = it.name;
      } else {
        addCoins(80);
        what = '+80 🪙';
      }
    }
    if (!quiet && MODE().pops > 0) setTimeout(() => toast('Daily gift: ' + what), 1200);
    return;
  }
  enqueue(done => {
    showOv(`<div class="card reward"><h2>${ICON('gift', 44)} Day ${k + 1} gift!</h2><div class="cal big">${Array.from({ length: 7 }, (_, q) => `<span class="${q < k ? 'on' : q === k ? 'now' : ''}">${ICON(CAL_IC[q], 30)}<small>Day ${q + 1}</small></span>`).join('')}</div>
  <p class="mut">Come back tomorrow for the next gift.</p><div class="rowc"><button class="btn go pulse" data-focus id="calOk">Open!</button></div></div>`);
    $('#calOk').onclick = () => {
      hideOv();
      if (R[0] === 'c') revealCoins(R[1], 'Daily gift!');
      else if (R[0] === 'g') revealCoins(R[1], 'Daily gift!', 'Gems buy the rarest things!', true);
      else {
        const it = randomItem(R[1]);
        if (it) {
          giveItem(it.id);
          revealItem(it.id, 'Daily gift!');
        } else revealCoins(80, 'Daily gift!');
      }
      done();
    };
  });
}
