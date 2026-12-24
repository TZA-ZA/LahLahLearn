import { $, TAU, angDiff, clamp } from '../core/helpers.js';
import { MODE } from '../core/play-styles.js';
import { S, emit, save, zoneEarned } from '../core/save.js';
import { particle, trailTex } from '../effects/particles.js';
import { CAM, DIVE_T, INPUT, PL, rideBtn } from './player.js';
import { giveSticker } from '../rewards/levels.js';
import { followSea } from '../scene/water.js';
import { T, W, camera, sunL } from '../three/core.js';
import { banner, toast } from '../ui/messages.js';
import { Y_W, ZONES, terrainH, zoneAt } from '../world/zones.js';

export function speedo() {
  return;
  const e = $('#speedo');
  if (!e || e.hidden) return;
  const v = Math.round(Math.abs(PL.vs) * 4) / 4;
  if (e.dataset.v === String(v)) return;
  e.dataset.v = v;
  const n = e.querySelector('i');
  if (n) n.style.transform = `rotate(${-90 + clamp(v / 14, 0, 1) * 180}deg)`;
  e.classList.toggle('boost', PL.boostT > 0);
}

export const hsl = (h, s, l) => `hsl(${Math.round(h * 360)},${Math.round(s * 100)}%,${Math.round(l * 100)}%)`;

export function breathHud() {
  const b = $('#breath');
  if (!b || !PL) return;
  const mx = DIVE_T(),
    air = PL.air == null ? mx : PL.air,
    isDv = PL.mode === 'dive',
    f = Math.max(0, Math.min(1, air / mx));
  if (!(isDv || air < mx - 0.01)) {
    if (!b.hidden) b.hidden = true;
  } else {
    if (b.hidden) b.hidden = false;
    if (!b.querySelector('.ab')) {
      b.innerHTML =
        '<span class="ab-i" aria-hidden="true">🫧</span><span class="bl"></span><span class="ab"><i></i></span><b class="ab-n"></b>';
    }
    const st = isDv ? (f < 0.3 ? 'low' : 'd') : 'r';
    if (b.dataset.st !== st) {
      b.dataset.st = st;
      b.classList.toggle('refill', !isDv);
      b.classList.toggle('low', st === 'low');
      b.querySelector('.bl').textContent = isDv ? (f < 0.3 ? 'Swim up!' : 'Air') : 'Breathing in…';
    }
    b.querySelector('.ab i').style.width = (f * 100).toFixed(1) + '%';
    const n = Math.round(f * 100) + '%';
    const nb = b.querySelector('.ab-n');
    if (nb.textContent !== n) nb.textContent = n;
  }
  const dv = $('#dive');
  const show = PL.mode === 'swim' || PL.mode === 'dive';
  if (dv.hidden === show) {
    dv.hidden = !show;
  }
  dv.classList.toggle('up', PL.mode === 'dive');
  dv.querySelector('span').textContent = PL.mode === 'dive' ? 'Up' : 'Dive';
  if ((PL._rb || '') !== PL.mode + PL.vk) {
    PL._rb = PL.mode + PL.vk;
    rideBtn();
  }
}

let lastZone = -1;

export function zoneVisit() {
  const z = zoneAt(PL.x, PL.z, 1);
  if (z < 0 || z === lastZone) return;
  lastZone = z;
  if (!zoneEarned(z)) {
    if (MODE().pops > 0) banner(ZONES[z].name, 'Just looking! Treasure comes later.', 2600);
    else toast(ZONES[z].name);
    emit('visit', { zone: ZONES[z].id, look: true });
    return;
  }
  if (z > S.maxZone) {
    S.maxZone = z;
    save();
  }
  if (!S.stickers['z-' + ZONES[z].id]) {
    giveSticker('z-' + ZONES[z].id);
    if (MODE().pops > 0) banner(ZONES[z].name, 'A new place!', 2400);
  }
}

export function dust() {
  const t = trailTex('t-sparkle'),
    n = Math.round(5 * MODE().fx);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    particle(t, PL.x + Math.cos(a) * 0.3, PL.y + 0.1, PL.z + Math.sin(a) * 0.3, {
      vx: Math.cos(a) * 1.2,
      vz: Math.sin(a) * 1.2,
      vy: 0.4,
      life: 0.5,
      s: 0.35,
      s1: 0.6,
      col: '#fff7e0',
    });
  }
}

export function updateCamera(dt) {
  const P = PL;
  if (!P) return;
  const portrait = innerWidth / innerHeight < 0.8,
    fov = portrait ? 66 : 55;
  if (Math.abs(camera.fov - fov) > 0.1) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  if (CAM.ovr) {
    const o = CAM.ovr;
    o.t += dt;
    const u = clamp(o.t / o.dur, 0, 1),
      k = MODE().gentle ? 1.2 : 2.2;
    CAM.pos.lerp(o.pos, Math.min(1, dt * k));
    CAM.look.lerp(o.look, Math.min(1, dt * k * 1.2));
    camera.position.copy(CAM.pos);
    camera.lookAt(CAM.look);
    if (u >= 1 && o.done) {
      const d = o.done;
      o.done = null;
      d();
    }
  } else {
    let tp, tl;
    if (CAM.runner) {
      tp = CAM.runner.pos;
      tl = CAM.runner.look;
    } else if (CAM.close) {
      /* frame the whole character, hat and feet included, inside the part of the screen the shop does not cover */
      const fx = Math.sin(P.face),
        fz = Math.cos(P.face),
        Hc = (S.equip.buddy === 'b-pip' ? 1.9 : 2.3) + (S.equip.hat ? 0.7 : 0) + 0.3,
        wide = innerWidth > 640,
        fv = wide ? 1 : 0.34,
        d = Hc / (0.7 * fv * 2 * Math.tan((camera.fov * Math.PI) / 360)) + 0.6,
        el = 0.2,
        cy = P.y + Hc * 0.46;
      tp = new T.Vector3(P.x + fx * d * Math.cos(el), cy + d * Math.sin(el), P.z + fz * d * Math.cos(el));
      tl = new T.Vector3(P.x, cy, P.z);
    } else {
      if ((P.walk || (P.vk && P.vs > 2)) && !INPUT.drag)
        CAM.yaw += angDiff(P.face + Math.PI, CAM.yaw) * Math.min(1, dt * (P.vk ? 1.6 : 1.3));
      const dive = P.mode === 'dive',
        D = CAM.dist * CAM.zoom * (portrait ? 1.12 : 1) * (dive ? 0.62 : P.vk ? 1.18 : 1),
        pt = dive ? 0.28 : CAM.pitch,
        hz = D * Math.cos(pt),
        vt = D * Math.sin(pt);
      tp = new T.Vector3(P.x + Math.sin(CAM.yaw) * hz, P.y * 0.5 + vt + 1, P.z + Math.cos(CAM.yaw) * hz);
      tl = new T.Vector3(P.x, P.y * 0.6 + 1.6, P.z);
      if (dive) {
        tp.y = Math.min(P.y + 2.2, Y_W - 0.5);
        tl.y = P.y + 0.8;
      } else {
        tp.y = Math.max(tp.y, Y_W + 0.8, terrainH(tp.x, tp.z) + 0.6);
      }
    }
    const k = 1 - Math.exp(-dt * (CAM.close ? 4 : CAM.runner ? 6 : 7));
    CAM.pos.lerp(tp, k);
    CAM.look.lerp(tl, k);
    if (P.mode !== 'dive' && CAM.pos.y < Y_W + 0.3 && CAM.pos.y > Y_W - 0.3) CAM.pos.y = Y_W + 0.3;
    if (P.mode === 'dive' && CAM.pos.y > Y_W - 0.35) CAM.pos.y = Y_W - 0.35;
    camera.position.copy(CAM.pos);
    camera.lookAt(CAM.look);
  }
  {
    const sh = $('#shop'),
      on = CAM.close && sh && !sh.hidden,
      wide = innerWidth > 640,
      W0 = innerWidth,
      H0 = innerHeight,
      tx = on && wide ? Math.min(sh.offsetWidth, W0 * 0.6) / 2 : 0,
      ty = on && !wide ? H0 * 0.33 : 0;
    CAM.vo = CAM.vo || { x: 0, y: 0 };
    const k2 = 1 - Math.exp(-dt * 5);
    CAM.vo.x += (tx - CAM.vo.x) * k2;
    CAM.vo.y += (ty - CAM.vo.y) * k2;
    if (Math.abs(CAM.vo.x) > 0.5 || Math.abs(CAM.vo.y) > 0.5) camera.setViewOffset(W0, H0, CAM.vo.x, CAM.vo.y, W0, H0);
    else if (camera.view && camera.view.enabled) camera.clearViewOffset();
  }
  W.sky.position.copy(camera.position);
  followSea();
  const sx = Math.round(P.x),
    sz = Math.round(P.z);
  sunL.target.position.set(sx, 0, sz);
  const sd = W.sunDir || { x: 0.35, y: 0.55, z: -0.75 };
  sunL.position.set(sx + sd.x * 60, Math.max(18, sd.y * 70), sz + sd.z * 60);
}

export function camCut(pos, look, dur, done) {
  CAM.ovr = { pos, look, dur: dur * (MODE().minimal ? 0.7 : MODE().gentle ? 1.3 : 1), t: 0, done };
}

export function camRelease() {
  CAM.ovr = null;
}

export function toScreen(x, y, z) {
  const v = new T.Vector3(x, y, z).project(camera);
  return [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight, v.z < 1];
}
