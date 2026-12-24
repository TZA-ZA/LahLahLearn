import { ICON } from '../art/icons.js';
import { $$, esc } from '../core/helpers.js';
import { S, save } from '../core/save.js';
import { STICKERS, STK_CATS } from './stickers.js';
import { hud } from '../ui/hud.js';
import { openPanel } from '../ui/panels.js';

let albTab = 'friends';

export function openAlbum(tab) {
  if (tab) albTab = tab;
  const list = STICKERS.filter(s => s[3] === albTab),
    got = Object.keys(S.stickers).length;
  openPanel(`<div class="ph"><h2>${ICON('book', 38)} Sticker book</h2><b class="pill sm">${got} / ${STICKERS.length}</b><button class="x" aria-label="Close">${ICON('x', 22)}</button></div>
  <div class="tabs">${STK_CATS.map(([k, n]) => `<button class="${k === albTab ? 'on' : ''}" data-at="${k}">${n} ${STICKERS.filter(s => s[3] === k && S.stickers[s[0]]).length}/${STICKERS.filter(s => s[3] === k).length}</button>`).join('')}</div>
  <div class="sgrid">${list
    .map(s => {
      const h = !!S.stickers[s[0]];
      return `<div class="stkr${h ? '' : ' lock'}${S.stkNew[s[0]] ? ' new' : ''}"><span>${h ? s[2] : '❔'}</span><small class="w1up">${esc(s[1])}</small></div>`;
    })
    .join('')}</div>
  <p class="mut w2only" style="font-size:.85rem">Every 5 stickers gives you a gem ${ICON('gem', 18)}</p>`);
  $$('#panel [data-at]').forEach(b => (b.onclick = () => openAlbum(b.dataset.at)));
  list.forEach(s => delete S.stkNew[s[0]]);
  save();
  hud();
}
