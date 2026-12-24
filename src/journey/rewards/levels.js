import { $, esc } from '../core/helpers.js';
import { MODE } from '../core/play-styles.js';
import { S, emit, save, zoneEarned } from '../core/save.js';
import { confetti } from '../effects/particles.js';
import { PL, hop } from '../player/player.js';
import { giveItem, randomItem, revealItem } from './items.js';
import { ITEMS } from '../shop/items.js';
import { STK } from '../shop/stickers.js';
import { sfx } from '../sound/audio.js';
import { addGems, hud } from '../ui/hud.js';
import { banner } from '../ui/messages.js';
import { zoneNear } from '../world/zones.js';

export function levelUp(l) {
  const c = 10 + l * 5;
  S.coins += c;
  S.gems += 1;
  sfx('level');
  emit('level-up', { level: l });
  const pop = MODE().pops > 0;
  if (pop)
    setTimeout(() => {
      banner('Level ' + l + '!', '+' + c + ' 🪙  +1 💎');
      confetti(PL.x, PL.y + 2, PL.z, 40);
      hop();
    }, 300);
  if (l % 3 === 0) {
    const it = randomItem(260);
    if (it) {
      giveItem(it.id);
      if (pop) revealItem(it.id, 'Level ' + l + ' gift!');
    }
  }
}

export function checkBuddies() {
  ITEMS.filter(x => x.cat === 'buddy' && !S.owned[x.id] && S.starTotal >= x.stars).forEach(x => {
    giveItem(x.id);
    revealItem(x.id, 'New friend unlocked!');
  });
}

/* ================= stickers ================= */
const stkQ = [];

let stkBusy = false;

export function giveSticker(id) {
  if (!STK[id] || S.stickers[id]) return;
  if (PL && ['friends', 'sea', 'places'].includes(STK[id][3]) && !zoneEarned(zoneNear(PL.x, PL.z))) return;
  S.stickers[id] = 1;
  S.stkNew[id] = 1;
  save();
  emit('sticker', { id, name: STK[id][1] });
  if (MODE().pops > 0) {
    stkQ.push(id);
    if (!stkBusy) stkNext();
  }
  hud();
  const n = Object.keys(S.stickers).length;
  if (n % 5 === 0) addGems(1);
}

function stkNext() {
  const id = stkQ.shift();
  if (!id) {
    stkBusy = false;
    return;
  }
  stkBusy = true;
  const s = STK[id],
    e = $('#stk');
  e.innerHTML = `<span>${s[2]}</span><div><small>New sticker!</small><b>${esc(s[1])}</b></div>`;
  e.classList.remove('on');
  void e.offsetWidth;
  e.classList.add('on');
  sfx('sticker');
  setTimeout(() => {
    e.classList.remove('on');
    setTimeout(stkNext, 350);
  }, 2300);
}
