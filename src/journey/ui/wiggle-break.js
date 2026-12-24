import { ART } from '../art/icons.js';
import { $, esc } from '../core/helpers.js';
import { S, save } from '../core/save.js';
import { PL } from '../player/player.js';
import { ITEM } from '../shop/items.js';
import { sfx, speak } from '../sound/audio.js';
import { addCoins } from './hud.js';
import { hideOv, showOv } from './messages.js';

/* Focus: a short movement break every 3 games */
export function wiggleBreak(done) {
  let n = 20;
  S.stats.breaks++;
  save();
  showOv(
    `<div class="card wig" role="dialog" aria-modal="true"><h2>Wiggle break!</h2>${ART(S.equip.buddy, 84, 102, 'cheer sm')}<div class="wigN" id="wgN">20</div><p class="w1up">Stand up and copy ${esc(ITEM[S.equip.buddy].name)}: jump, stretch up high, and wiggle!</p><div class="rowc"><button class="btn go" data-focus id="wgOk">I did it!</button><button class="btn" id="wgSkip">Skip</button></div></div>`,
  );
  speak('Wiggle break! Stand up. Jump, stretch up high, and wiggle!');
  PL.dance = 20;
  const iv = setInterval(() => {
    n--;
    const e = $('#wgN');
    if (!e) {
      clearInterval(iv);
      return;
    }
    e.textContent = Math.max(0, n);
    if (n === 10) speak('Stretch up high!');
    if (n <= 0) {
      clearInterval(iv);
      e.textContent = 'Yay!';
    }
  }, 1000);
  const fin = g => {
    clearInterval(iv);
    PL.dance = 0;
    hideOv();
    if (g) {
      addCoins(5);
      sfx('star', 3);
    }
    done();
  };
  $('#wgOk').onclick = () => fin(true);
  $('#wgSkip').onclick = () => fin(false);
}
