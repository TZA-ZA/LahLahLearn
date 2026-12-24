import { ICON, itemPic } from '../art/icons.js';
import { $, esc, pick } from '../core/helpers.js';
import { S, emit, save } from '../core/save.js';
import { dressUp, hop } from '../player/player.js';
import { giveSticker } from './levels.js';
import { syncDecor, syncHome } from '../scene/garden.js';
import { ITEM, ITEMS } from '../shop/items.js';
import { sfx, speak } from '../sound/audio.js';
import { addCoins, addGems, hud } from '../ui/hud.js';
import { enqueue, hideOv, showOv } from '../ui/messages.js';

/* ================= rewards ================= */
export function giveItem(id) {
  if (!ITEM[id] || S.owned[id]) return false;
  S.owned[id] = 1;
  S.seenNew[id] = 1;
  save();
  if (ITEM[id].cat === 'decor') syncDecor();
  emit('item', { id, name: ITEM[id].name });
  hud();
  return true;
}

export function randomItem(maxPrice) {
  const pool = ITEMS.filter(
    x =>
      !S.owned[x.id] &&
      x.cat !== 'buddy' &&
      !x.special &&
      (x.gems ? x.gems * 30 : x.price) > 0 &&
      (x.gems ? x.gems * 30 : x.price) <= maxPrice,
  );
  return pool.length ? pick(pool) : null;
}

export function equip(id) {
  const x = ITEM[id];
  if (!x || !S.owned[id] || x.cat === 'decor') return;
  if (x.cat === 'gear') {
    S.gearOff[id] = S.gearOff[id] ? 0 : 1;
    if (!S.gearOff[id]) delete S.gearOff[id];
    save();
    dressUp();
    sfx('buy');
    return;
  }
  S.equip[x.cat] = id;
  save();
  if (x.cat === 'home') syncHome();
  else {
    dressUp();
    hop();
  }
  sfx('buy');
  giveSticker('x-shop');
}

export const itemIcon = (x, s) => itemPic(x, s || 40);

export function revealItem(id, title, then) {
  const x = ITEM[id];
  enqueue(done => {
    const can = x.cat !== 'decor';
    showOv(`<div class="card reward" role="dialog" aria-modal="true"><i class="tape"></i><h2>${esc(title || 'You found a treasure!')}</h2><div class="burst">${itemIcon(x, 72)}</div>
   <p><b class="big">${esc(x.name)}</b><br><span class="mut w2only">${x.cat === 'decor' ? 'It is in your garden now!' : x.cat === 'buddy' ? 'A new friend to play as!' : x.cat === 'gear' ? esc(x.desc || 'New gear!') : x.cat === 'home' ? 'A new home for your garden!' : 'Put it on in the Shop any time.'}</span></p>
   <div class="rowc">${can ? `<button class="btn go" data-focus id="rvUse">${x.cat === 'buddy' ? 'Play as ' + esc(x.name) : x.cat === 'gear' ? 'Great!' : x.cat === 'home' ? 'Move in!' : 'Wear it!'}</button>` : ''}<button class="btn" id="rvOk" ${can ? '' : 'data-focus'}>Yay!</button></div></div>`);
    sfx('chest');
    speak((title || 'You found a treasure!') + ' ' + x.name);
    const fin = () => {
      hideOv();
      if (then) then();
      done();
    };
    $('#rvOk').onclick = fin;
    const u = $('#rvUse');
    if (u)
      u.onclick = () => {
        if (x.cat !== 'gear') equip(id);
        fin();
      };
  });
}

export function revealCoins(n, title, sub, gems) {
  enqueue(done => {
    showOv(
      `<div class="card reward"><i class="tape"></i><h2>${esc(title)}</h2><div class="burst">${ICON(gems ? 'gem' : 'coin', 88)}</div><p><b class="big">+${n} ${gems ? 'gems' : 'coins'}</b><br><span class="mut w2only">${esc(sub || 'Spend them in the Shop!')}</span></p><div class="rowc"><button class="btn go" data-focus id="rcOk">Yay!</button></div></div>`,
    );
    sfx('chest');
    $('#rcOk').onclick = () => {
      hideOv();
      if (gems) addGems(n);
      else addCoins(n);
      done();
    };
  });
}
