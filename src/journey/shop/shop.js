import { CAT_IC, ICON, priceHTML } from '../art/icons.js';
import { CH } from '../challenges/pieces.js';
import { $, $$, esc } from '../core/helpers.js';
import { priceTxt } from '../core/play-styles.js';
import { S, gearOn } from '../core/save.js';
import { confetti } from '../effects/particles.js';
import { CAM, PL, dressUp, stopWalking, toggleRide } from '../player/player.js';
import { equip, giveItem, itemIcon } from '../rewards/items.js';
import { rideBoatMesh } from '../rides/boat.js';
import { carMesh } from '../rides/car.js';
import { ponyMesh } from '../rides/pony.js';
import { CATS, ITEM, ITEMS } from './items.js';
import { sfx, speak } from '../sound/audio.js';
import { T, renderer, scene } from '../three/core.js';
import { closePops } from '../ui/drawer.js';
import { hud } from '../ui/hud.js';
import { modalOpen, toast } from '../ui/messages.js';
import { closePanel } from '../ui/panels.js';
import { jcard } from '../ui/stop-card.js';

/* ================= shop ================= */
let shopTab = 'hat';

export function openShop(tab) {
  if (modalOpen() || CH) return;
  closePops();
  if (PL.vk) toggleRide();
  if (tab) shopTab = tab;
  stopWalking();
  closePanel();
  $('#shop').hidden = false;
  CAM.close = true;
  PL.face = CAM.yaw;
  renderShop();
  $('#jcard').hidden = true;
  $('#mini').hidden = true;
}

export function closeShop() {
  $('#shop').hidden = true;
  CAM.close = false;
  $('#jcard').hidden = false;
  $('#mini').hidden = false;
  jcard(true);
  $('#bshop').focus();
}

/* shop pictures for rides and boats are rendered from the very same 3D models you drive */
const THUMB = {};

let THR = null;

function rideThumb(x) {
  if (THUMB[x.id]) return THUMB[x.id];
  if (!T || !scene) return null;
  const TW = 264,
    TH2 = 204;
  try {
    if (!THR) {
      THR = new T.WebGLRenderTarget(TW, TH2, { samples: 4 });
      THR.texture.encoding = T.sRGBEncoding;
    }
    const sc = new T.Scene(),
      cam = new T.PerspectiveCamera(28, TW / TH2, 0.1, 80);
    sc.add(new T.HemisphereLight(0xffffff, 0x8fbf80, 0.5), new T.AmbientLight(0xffffff, 0.12));
    const d = new T.DirectionalLight(0xfff2dc, 0.95);
    d.position.set(4, 7, 5);
    sc.add(d);
    const d2 = new T.DirectionalLight(0xcfe6ff, 0.3);
    d2.position.set(-5, 3, -4);
    sc.add(d2);
    const m = x.cat === 'car' ? (/pony|horse|unicorn/.test(x.style || '') ? ponyMesh(x) : carMesh(x)) : rideBoatMesh(x);
    m.rotation.y = -0.75;
    sc.add(m);
    m.updateMatrixWorld(true);
    const bx = new T.Box3().setFromObject(m),
      sz = bx.getSize(new T.Vector3()),
      c = bx.getCenter(new T.Vector3()),
      r = Math.max(sz.x, sz.y, sz.z) * 0.47,
      dist = r / Math.tan((14 * Math.PI) / 180);
    cam.position.set(c.x + dist * 0.25, c.y + dist * 0.32, c.z + dist * 0.92);
    cam.lookAt(c);
    const pc = new T.Color(),
      pa = renderer.getClearAlpha();
    renderer.getClearColor(pc);
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(THR);
    renderer.clear();
    renderer.render(sc, cam);
    const px = new Uint8Array(TW * TH2 * 4);
    renderer.readRenderTargetPixels(THR, 0, 0, TW, TH2, px);
    renderer.setRenderTarget(null);
    renderer.setClearColor(pc, pa);
    const cv = document.createElement('canvas');
    cv.width = TW;
    cv.height = TH2;
    const cx = cv.getContext('2d'),
      id = cx.createImageData(TW, TH2);
    for (let y = 0; y < TH2; y++) id.data.set(px.subarray((TH2 - 1 - y) * TW * 4, (TH2 - y) * TW * 4), y * TW * 4);
    /* undo premultiplied edges so the picture sits cleanly on the tile */
    for (let i = 0; i < id.data.length; i += 4) {
      const a = id.data[i + 3];
      if (a > 0 && a < 255) {
        id.data[i] = Math.min(255, (id.data[i] * 255) / a);
        id.data[i + 1] = Math.min(255, (id.data[i + 1] * 255) / a);
        id.data[i + 2] = Math.min(255, (id.data[i + 2] * 255) / a);
      }
    }
    cx.putImageData(id, 0, 0);
    THUMB[x.id] = cv.toDataURL('image/png');
    sc.traverse(o => {
      if (o.geometry) o.geometry.dispose();
    });
  } catch (e) {
    return null;
  }
  return THUMB[x.id];
}

const shopPic = (x, s) => {
  if (x.cat === 'car' || x.cat === 'boat') {
    const u = rideThumb(x);
    if (u) return `<img class="tthumb" src="${u}" alt="" width="${Math.round(s * 1.9)}" height="${Math.round(s * 1.47)}">`;
  }
  return itemIcon(x, s);
};

function renderShop() {
  const sh = $('#shop'),
    list = ITEMS.filter(x => x.cat === shopTab);
  sh.innerHTML = `<div class="sh-h"><h2>${ICON('bag', 40)} Shop</h2><div class="pill">${ICON('coin', 26)}<b>${S.coins}</b></div><div class="pill">${ICON('gem', 26)}<b>${S.gems}</b></div><button class="x" aria-label="Close shop">${ICON('x', 22)}</button></div>
  <div class="tabs" role="tablist">${CATS.map(([k, n, e]) => `<button role="tab" aria-selected="${k === shopTab}" class="${k === shopTab ? 'on' : ''}" data-tab="${k}">${ICON(CAT_IC[k], 24)} ${n}</button>`).join('')}</div>
  <div class="grid">${list
    .map(x => {
      const own = !!S.owned[x.id],
        isB = x.cat === 'buddy',
        isG = x.cat === 'gear',
        on = isG ? gearOn(x.id) : S.equip[x.cat] === x.id;
      const lock = isB ? !own : !own && (x.special || (x.gems ? x.gems > S.gems : x.price > S.coins));
      const tag =
        isG && own
          ? on
            ? 'On'
            : 'Off'
          : on
            ? x.cat === 'home'
              ? 'Living here'
              : 'Wearing'
            : own
              ? x.cat === 'decor'
                ? 'In garden'
                : 'Owned'
              : isB
                ? x.stars + ' stars'
                : x.special
                  ? 'Prize'
                  : priceTxt(x);
      const tagH =
        own || on
          ? esc(tag) + (own && x.cat === 'decor' ? ICON('check', 14) : '')
          : isB
            ? ICON('star', 17) + x.stars
            : x.special
              ? ICON('trophy', 17) + 'Prize'
              : priceHTML(x);
      return `<button class="tile${own ? ' own' : ''}${on ? ' on' : ''}${lock ? ' lock' : ''}${S.seenNew[x.id] ? ' new' : ''}${x.gems ? ' gem' : ''}" data-id="${x.id}" aria-label="${esc(x.name + '. ' + tag)}"><span class="ti">${shopPic(x, 44)}</span><span class="tn w1up">${esc(x.name)}</span>${x.desc ? `<span class="td w2only">${esc(x.desc)}</span>` : ''}<span class="tp">${tagH}</span></button>`;
    })
    .join('')}</div>`;
  $('#shop .x').onclick = closeShop;
  $$('#shop [data-tab]').forEach(
    b =>
      (b.onclick = () => {
        shopTab = b.dataset.tab;
        renderShop();
      }),
  );
  $$('#shop .tile').forEach(
    b =>
      (b.onclick = () => {
        const x = ITEM[b.dataset.id];
        delete S.seenNew[x.id];
        if (S.owned[x.id]) {
          if (x.cat === 'decor') {
            toast(x.name + ' is in your garden 🏡');
            renderShop();
            return;
          }
          equip(x.id);
          renderShop();
          return;
        }
        if (x.cat === 'buddy') {
          toast('Collect ' + (x.stars - S.starTotal) + ' more ⭐ on the journey to meet ' + x.name + '!');
          sfx('wrong');
          return;
        }
        if (x.special) {
          toast(x.special);
          return;
        }
        if (x.gems ? x.gems > S.gems : x.price > S.coins) {
          toast(
            x.gems
              ? 'You need ' + (x.gems - S.gems) + ' more gems. Find pearls, chests and quests! 💎'
              : 'You need ' + (x.price - S.coins) + ' more coins. Find them on the path! 🪙',
          );
          sfx('wrong');
          return;
        }
        if (x.gems) S.gems -= x.gems;
        else S.coins -= x.price;
        giveItem(x.id);
        delete S.seenNew[x.id];
        sfx('buy');
        confetti(PL.x, PL.y + 1.6, PL.z, 30);
        hud();
        if (x.cat === 'decor') {
          toast(x.name + ' is in your garden now! 🏡');
          speak('It is in your garden!');
        } else {
          if (x.cat !== 'gear') equip(x.id);
          else {
            dressUp();
            toast(x.name + ': ' + x.desc + '!');
          }
          speak('You got the ' + x.name + '!');
        }
        renderShop();
      }),
  );
}
