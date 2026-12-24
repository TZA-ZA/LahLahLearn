import { ICON } from '../art/icons.js';
import { CH } from '../challenges/pieces.js';
import { buildBuddy, wearNow } from '../characters/buddy.js';
import { hatMesh, petMesh } from '../characters/hats-pets.js';
import { $, QS, TAU, TOUCH, clamp, rand } from '../core/helpers.js';
import { T_ } from '../core/language.js';
import { MODE } from '../core/play-styles.js';
import { S, gearOn } from '../core/save.js';
import { buildPrints } from '../effects/footprints.js';
import { particle, splash, trailTex } from '../effects/particles.js';
import { tapMark } from './input.js';
import { rideBoatMesh } from '../rides/boat.js';
import { carMesh } from '../rides/car.js';
import { ponyMesh } from '../rides/pony.js';
import { updBoatSnd, updEngine } from '../rides/ride-sounds.js';
import { ITEM } from '../shop/items.js';
import { auInit, honk, sfx } from '../sound/audio.js';
import { BOUND, T, W, scene } from '../three/core.js';
import { nearestIdx, onBridge } from '../three/paths.js';
import { say } from '../ui/messages.js';
import { jcard } from '../ui/stop-card.js';
import { STOPS } from '../world/stops-plan.js';
import { NZ, START, SWIM_Y, Y_W, terrainH } from '../world/zones.js';

/** the child's character @type {any} */
export let PL = null;

/** @type {Record<string, any>} */
export const CAM = { yaw: 0, pitch: 0.5, dist: 12, zoom: 1, pos: null, look: null, ovr: null, close: false, runner: null };

/** @type {{ keys: Record<string, number>, joy: { x: number, y: number }, jump: boolean, dive: boolean, drag: boolean, drift?: boolean }} */
export const INPUT = { keys: {}, joy: { x: 0, y: 0 }, jump: false, dive: false, drag: false };

export const DIVE_T = () => (gearOn('g-snorkel') ? 22 : 11);

export function makePlayer() {
  const g = buildBuddy();
  scene.add(g);
  PL = {
    g,
    x: START[0] + 1,
    y: 0,
    z: START[1] - 2,
    vx: 0,
    vz: 0,
    vy: 0,
    face: Math.PI,
    head: Math.PI,
    vs: 0,
    vk: null,
    veh: null,
    mode: 'ground',
    phase: 0,
    walk: null,
    tap: null,
    stuck: 0,
    squash: 1,
    celebrate: 0,
    trailT: 0,
    hat: null,
    pet: null,
    stepAcc: 0,
    lastIdx: 0,
    trailHist: [],
    frozen: false,
    diveT: 0,
    swimAcc: 0,
    bubT: 0,
    dance: 0,
    rowP: 0,
  };
  const zq = +QS.get('zone');
  if (zq > 0 && zq < NZ) {
    const s = STOPS.find(s => s.zone === zq);
    if (s) {
      PL.x = s.pos[0] + 2.5;
      PL.z = s.pos[1] + 2.5;
    }
  }
  g.position.set(PL.x, 0, PL.z);
  dressUp();
  buildPrints();
  CAM.pos = new T.Vector3(PL.x, 8, PL.z + 12);
  CAM.look = new T.Vector3(PL.x, 1.5, PL.z);
}

export function dressUp() {
  if (!PL) return;
  const old = PL.g,
    par = old.parent || scene;
  const g = buildBuddy();
  g.position.copy(old.position);
  g.rotation.copy(old.rotation);
  g.scale.copy(old.scale);
  par.remove(old);
  par.add(g);
  PL.g = g;
  const h = S.equip.hat;
  PL.hat = null;
  if (h && h !== 'h-none' && !wearNow().hat) {
    PL.hat = hatMesh(h);
    g.userData.hat.add(PL.hat);
  }
  if (PL.pet) {
    scene.remove(PL.pet);
    PL.pet = null;
  }
  const p = S.equip.pet;
  if (p && p !== 'p-none') {
    PL.pet = petMesh(p);
    PL.pet.position.set(PL.x + 1, PL.y + 1.8, PL.z);
    scene.add(PL.pet);
  }
  if (PL.vk) {
    const k = PL.vk;
    PL.vk = null;
    setVehicle(k, true);
  }
}

export function setVehicle(k, quiet) {
  if (PL.veh) {
    scene.remove(PL.veh);
    PL.veh = null;
  }
  if (!k) {
    PL.vk = null;
    if (PL.g.parent !== scene) {
      scene.add(PL.g);
    }
    PL.g.scale.setScalar(1);
    PL.g.position.set(PL.x, PL.y, PL.z);
    PL.g.rotation.set(0, PL.face, 0);
    updEngine(false, 0);
    updBoatSnd(false, 0);
    return;
  }
  const it = ITEM[S.equip[k]] || ITEM[k === 'car' ? 'r-car-red' : 'r-boat-row'];
  PL.veh = k === 'car' ? (/pony|horse|unicorn/.test(it.style || '') ? ponyMesh(it) : carMesh(it)) : rideBoatMesh(it);
  scene.add(PL.veh);
  PL.vk = k;
  PL.head = PL.face;
  /* inside a closed car the rider is sized to sit under the roof, ears included */
  let rs = 0.72;
  {
    const ry = PL.veh.userData.b && PL.veh.userData.b.userData.roofY;
    if (ry) {
      const hh = (S.equip.buddy === 'b-pip' ? 1.75 : 2.15) + (S.equip.hat && S.equip.hat !== 'h-none' ? 0.45 : 0);
      rs = Math.max(0.42, Math.min(0.72, (ry - PL.veh.userData.seat.position.y - 0.06) / hh));
    }
  }
  PL.veh.userData.seat.add(PL.g);
  PL.g.position.set(0, 0, 0);
  PL.g.rotation.set(0, 0, 0);
  PL.g.scale.setScalar(rs);
  PL.veh.position.set(PL.x, PL.y, PL.z);
  PL.veh.rotation.y = PL.head;
  if (!quiet) {
    if (k === 'car') honk();
    else sfx('splash');
    puff(PL.x, PL.y + 0.6, PL.z);
  }
}

export function puff(x, y, z) {
  const t = trailTex('t-sparkle'),
    n = Math.round(10 * MODE().fx) + 3;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    particle(t, x, y, z, {
      vx: Math.cos(a) * 2,
      vz: Math.sin(a) * 2,
      vy: rand(0.5, 2),
      life: 0.7,
      s: 0.6,
      s1: 0.2,
      col: '#ffffff',
      add: true,
    });
  }
}

export function toggleRide() {
  if (!PL || PL.frozen || CH) return;
  auInit();
  if (PL.vk) {
    const k = PL.vk;
    setVehicle(null);
    if (k === 'boat' && Y_W - terrainH(PL.x, PL.z) > 0.7) {
      PL.mode = 'swim';
      PL.y = SWIM_Y;
      splash(PL.x, PL.z, false);
    } else {
      PL.x += Math.cos(PL.face) * 1.4;
      PL.z -= Math.sin(PL.face) * 1.4;
      PL.mode = 'air';
      PL.vy = 3;
    }
    sfx('pop');
    rideBtn();
    return;
  }
  const deep = PL.mode === 'swim' || PL.mode === 'dive';
  if (PL.mode === 'dive') {
    PL.mode = 'swim';
    PL.y = SWIM_Y;
  }
  setVehicle(deep ? 'boat' : 'car');
  PL.mode = deep ? 'boat' : 'ground';
  if (deep) PL.y = Y_W - 0.05;
  rideBtn();
  say(deep ? 'Row, row, row your boat!' : "Beep beep! Let's drive!", 2200, true);
}

export function rideBtn() {
  const b = $('#ride');
  if (!b || !PL) return;
  const wet = PL.mode === 'swim' || PL.mode === 'dive' || PL.mode === 'boat';
  const ic = PL.vk ? 'walk' : wet ? 'boat' : 'car';
  if (b.dataset.ic !== ic) {
    b.dataset.ic = ic;
    b.querySelector('b').innerHTML = ICON(ic, 36);
  }
  b.querySelector('span').textContent = PL.vk ? 'Get out' : wet ? 'Boat' : 'Car';
  b.classList.toggle('on', !!PL.vk);
  /* in the car and in the boat: a Drift button (Space) and a horn; on foot: Jump and Dance */
  const inV = !!PL.vk,
    d = $('#drift');
  if (d) d.hidden = !inV;
  const j = $('#jump');
  if (j) j.hidden = inV || !TOUCH;
  const dn = $('#dance');
  if (dn && dn.dataset.v !== String(inV)) {
    dn.dataset.v = String(inV);
    dn.innerHTML = ICON(inV ? 'horn' : 'note', 32) + '<span>' + T_(inV ? 'Horn' : 'Dance') + '</span><span class="key">F</span>';
    dn.setAttribute('aria-label', inV ? 'Honk' : 'Dance');
  }
  const sp = $('#speedo');
  if (sp) sp.hidden = !inV || MODE().k.hud === 0;
  document.body.classList.toggle('riding', inV);
}

export function hop() {
  PL.celebrate = 1;
}

const platsAll = () => (CH && CH.plats && CH.plats.length ? W.plats.concat(CH.plats) : W.plats);

export function floorAt(x, z, y, step) {
  let h = terrainH(x, z),
    pk = null;
  if (h < 0 && onBridge(x, z)) h = 0;
  for (const p of platsAll()) {
    if (Math.abs(x - p.x) > p.r + 0.2 || Math.abs(z - p.z) > p.r + 0.2) continue;
    if (Math.hypot(x - p.x, z - p.z) < p.r + 0.1 && p.top <= y + step && p.top > h) {
      h = p.top;
      pk = p;
    }
  }
  return [h, pk];
}

export function pushOut(nx, nz, y, step, pr) {
  const by = y + 0.9,
    R = pr || 0.42;
  for (const c of W.col) {
    if (by < c.y0 || by > c.y1) continue;
    const dx = nx - c.x,
      dz = nz - c.z;
    if (Math.abs(dx) > c.r + R + 0.1 || Math.abs(dz) > c.r + R + 0.1) continue;
    const d = Math.hypot(dx, dz),
      m = c.r + R;
    if (d < m) {
      if (d < 1e-4) {
        nx += m;
        continue;
      }
      nx = c.x + (dx / d) * m;
      nz = c.z + (dz / d) * m;
    }
  }
  for (const A of W.animals) {
    if (!A.big) continue;
    const dx = nx - A.x,
      dz = nz - A.z,
      d = Math.hypot(dx, dz),
      m = A.big + R;
    if (d < m && d > 1e-4) {
      nx = A.x + (dx / d) * m;
      nz = A.z + (dz / d) * m;
    }
  }
  for (const p of platsAll()) {
    if (p.top <= y + step) continue;
    const dx = nx - p.x,
      dz = nz - p.z;
    if (Math.abs(dx) > p.r + R + 0.1 || Math.abs(dz) > p.r + R + 0.1) continue;
    const d = Math.hypot(dx, dz),
      m = p.r + R - 0.02;
    if (d < m) {
      if (d < 1e-4) {
        nx += m;
        continue;
      }
      nx = p.x + (dx / d) * m;
      nz = p.z + (dz / d) * m;
    }
  }
  nx = clamp(nx, BOUND.x0, BOUND.x1);
  nz = clamp(nz, BOUND.z0, BOUND.z1);
  return [nx, nz];
}

export function stopWalking() {
  if (PL) {
    PL.walk = null;
    PL.tap = null;
  }
}

export function walkToStop(i) {
  if (!PL) return;
  PL.tap = null;
  PL.walk = { target: W.stopIdx[i], stop: i, phase: 'join' };
  PL.lastIdx = nearestIdx(PL.x, PL.z);
  jcard(true);
}

export function teleport(x, z, face) {
  if (PL.vk) setVehicle(null);
  PL.walk = null;
  PL.tap = null;
  PL.x = x;
  PL.z = z;
  const h = terrainH(x, z);
  PL.mode = h < Y_W - 0.7 ? 'swim' : 'ground';
  PL.y = PL.mode === 'swim' ? SWIM_Y : Math.max(0, h);
  PL.vy = 0;
  PL.vx = PL.vz = 0;
  PL.vs = 0;
  if (face != null) PL.face = face;
  PL.trailHist.length = 0;
  PL.lastIdx = nearestIdx(x, z);
  PL.g.position.set(PL.x, PL.y, PL.z);
  CAM.pos.set(x + Math.sin(CAM.yaw) * 10, 8, z + Math.cos(CAM.yaw) * 10);
  CAM.look.set(x, 1.5, z);
  tapMark(x, z);
  rideBtn();
}
