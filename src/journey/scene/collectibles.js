import { TAU, rand } from '../core/helpers.js';
import { FAR_KINDS, farBaby } from '../far/creatures';
import { S, earnedMax } from '../core/save.js';
import { GARDEN } from './garden.js';
import { zoneSpot } from './platforms.js';
import { EMOJI_FONT, T, W, add, basic, canvasTex, glowTex, scene, shadowed, sprite, std } from '../three/core.js';
import { collider, reserve } from '../three/paths.js';
import { N_STOPS } from '../world/stops-plan.js';
import { CASTLE, TRANS, WSC, Y_W, ZONES, terrainH, zoneNear } from '../world/zones.js';

/* ================= collectibles ================= */
export function babyMesh(kind, big) {
  const g = new T.Group(),
    b = new T.Group();
  g.add(b);
  const M = c => std(c, { roughness: 0.55 }),
    s = big ? 1.9 : 1;
  const C = {
    chick: ['#ffd84d', '#ff9a2e'],
    bunny: ['#f4e6d4', '#ffb3c7'],
    crab: ['#ff6b4a', '#ffffff'],
    turtle: ['#7bd389', '#a8743f'],
    bear: ['#ff8fc8', '#ffffff'],
    penguin: ['#2f3a4a', '#ffffff'],
    dino: ['#8bd36b', '#ffd84d'],
    unicorn: ['#ffffff', '#ff9fd8'],
  }[kind] || ['#ffd84d', '#ff9a2e'];
  if (FAR_KINDS.includes(kind)) farBaby(kind, b);
  else if (kind === 'crab') {
    const bd = add(new T.SphereGeometry(0.34, 14, 10), M(C[0]), 0, 0.3, 0, b);
    bd.scale.set(1.3, 0.6, 1);
    [-1, 1].forEach(q => {
      const cl = add(new T.SphereGeometry(0.13, 10, 8), M(C[0]), q * 0.48, 0.36, 0.25, b);
      cl.scale.set(1, 0.7, 1.2);
      for (let l = 0; l < 3; l++) {
        const lg = add(new T.CylinderGeometry(0.03, 0.03, 0.3, 4), M(C[0]), q * 0.36, 0.15, -0.15 + l * 0.13, b);
        lg.rotation.z = q * 1.1;
      }
      add(new T.CylinderGeometry(0.025, 0.025, 0.2, 4), M(C[0]), q * 0.12, 0.55, 0.2, b);
      add(new T.SphereGeometry(0.06, 8, 6), M('#ffffff'), q * 0.12, 0.66, 0.22, b);
      add(new T.SphereGeometry(0.03, 6, 5), basic('#111'), q * 0.12, 0.67, 0.27, b);
    });
  } else if (kind === 'turtle') {
    const sh = add(new T.SphereGeometry(0.38, 16, 10, 0, TAU, 0, Math.PI / 2), M(C[1]), 0, 0.15, 0, b);
    sh.scale.set(1, 0.7, 1.15);
    add(new T.SphereGeometry(0.17, 12, 8), M(C[0]), 0, 0.22, 0.45, b);
    [-1, 1].forEach(q => {
      add(new T.SphereGeometry(0.035, 6, 5), basic('#111'), q * 0.08, 0.27, 0.58, b);
      [-0.2, 0.25].forEach(z => {
        const f = add(new T.SphereGeometry(0.1, 8, 6), M(C[0]), q * 0.36, 0.12, z, b);
        f.scale.set(1.4, 0.4, 0.8);
      });
    });
  } else {
    const bc = kind === 'penguin' ? C[0] : C[0];
    add(new T.SphereGeometry(0.32, 16, 12), M(bc), 0, 0.32, 0, b).scale.set(1, 0.92, 1.05);
    if (kind === 'penguin') {
      const bl = add(new T.SphereGeometry(0.25, 14, 10), M('#ffffff'), 0, 0.3, 0.12, b);
      bl.scale.set(1, 1, 0.6);
    }
    add(new T.SphereGeometry(0.24, 14, 10), M(bc), 0, 0.7, 0.06, b);
    [-1, 1].forEach(q => {
      add(new T.SphereGeometry(0.045, 8, 6), basic('#1d1d1d'), q * 0.09, 0.76, 0.25, b);
      add(new T.SphereGeometry(0.05, 8, 6), M('#ff9db5'), q * 0.15, 0.66, 0.22, b).scale.set(1, 0.6, 0.4);
    });
    if (kind === 'chick' || kind === 'penguin') {
      const bk = add(new T.ConeGeometry(0.07, 0.16, 8), M(kind === 'penguin' ? '#ffb347' : C[1]), 0, 0.68, 0.32, b);
      bk.rotation.x = Math.PI / 2;
      [-1, 1].forEach(q => {
        const w = add(new T.SphereGeometry(0.13, 10, 8), M(bc), q * 0.3, 0.34, 0, b);
        w.scale.set(0.35, 0.85, 1);
      });
    }
    if (kind === 'chick') add(new T.ConeGeometry(0.06, 0.14, 6), M(C[1]), 0, 0.95, 0.05, b);
    if (kind === 'bunny' || kind === 'unicorn') {
      [-1, 1].forEach(q => {
        const e = add(new T.SphereGeometry(0.08, 10, 8), M(bc), q * 0.12, 1.0, 0, b);
        e.scale.set(0.7, kind === 'unicorn' ? 1.4 : 2.4, 0.6);
        e.rotation.z = -q * 0.2;
      });
      add(new T.SphereGeometry(0.06, 8, 6), M('#ffb3c7'), 0, 0.68, 0.3, b);
    }
    if (kind === 'unicorn') {
      add(new T.ConeGeometry(0.05, 0.28, 8), std('#ffd95a', { metalness: 0.4, roughness: 0.3 }), 0, 1.02, 0.12, b);
      [0, 1, 2].forEach(q => add(new T.SphereGeometry(0.08, 8, 6), M(['#ff9fd8', '#b79df0', '#7cc8ff'][q]), 0, 0.88 - q * 0.12, -0.18, b));
    }
    if (kind === 'bear') {
      [-1, 1].forEach(q => add(new T.SphereGeometry(0.08, 10, 8), M(bc), q * 0.17, 0.92, 0, b));
      add(new T.SphereGeometry(0.09, 10, 8), M(C[1]), 0, 0.66, 0.24, b).scale.set(1, 0.7, 0.6);
    }
    if (kind === 'dino') {
      add(new T.SphereGeometry(0.12, 10, 8), M(bc), 0, 0.66, 0.26, b).scale.set(1.2, 0.8, 1);
      for (let q = 0; q < 4; q++) add(new T.ConeGeometry(0.06, 0.14, 6), M(C[1]), 0, 0.98 - q * 0.18, -0.08 - q * 0.08, b);
      const tl = add(new T.ConeGeometry(0.12, 0.5, 8), M(bc), 0, 0.25, -0.42, b);
      tl.rotation.x = -1.2;
    }
  }
  g.scale.setScalar(s);
  return shadowed(g);
}

export function buildBabies() {
  const hen = [GARDEN.c[0] + Math.cos(GARDEN.open + Math.PI * 0.55) * 2.4, GARDEN.c[1] + Math.sin(GARDEN.open + Math.PI * 0.55) * 2.4];
  ZONES.forEach((Z, zi) => {
    const home = zi === 0 ? hen : zoneSpot(zi, { clear: 2.2, pm: 3, d0: 4, d1: Z.r - 6 });
    reserve(home[0], home[1], 2.4);
    const pm = babyMesh(Z.baby, true);
    pm.position.set(home[0], 0, home[1]);
    scene.add(pm);
    collider(home[0], home[1], 0.8);
    const hb = sprite(
      canvasTex(128, 128, x => {
        x.fillStyle = '#fff';
        x.beginPath();
        x.arc(64, 60, 52, 0, TAU);
        x.fill();
        x.font = `64px ${EMOJI_FONT}`;
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.fillText('💭', 64, 64);
      }),
      1.4,
    );
    hb.position.set(home[0], 2.6, home[1]);
    scene.add(hb);
    const P = { zi, x: home[0], z: home[1], m: pm, bub: hb };
    W.parents.push(P);
    for (let q = 0; q < 3; q++) {
      let p,
        y = 0;
      if (q === 0 && W.spots[zi].climbTop) {
        const c = W.spots[zi].climbTop;
        p = [c.x, c.z];
        y = c.top;
      } else if (zi === 3) {
        p = zoneSpot(3, { water: 1, hmin: -2.6, hmax: -1.2, d0: Z.r + 3, d1: Z.r + 14, clear: 1.5 });
        y = Y_W - 0.15;
      } else p = zoneSpot(zi, { clear: 1.6, pm: 3.5, d0: 5 });
      const idx = W.babies.length,
        mm = babyMesh(Z.baby);
      scene.add(mm);
      const home2 = S.babies.includes(idx);
      const ch = {
        i: idx,
        zi,
        m: mm,
        x: p[0],
        z: p[1],
        y,
        y0: y,
        st: home2 ? 'home' : 'hide',
        ph: Math.random() * 6,
        tx: 0,
        tz: 0,
        wait: 0,
        water: zi === 3 && q > 0,
      };
      if (home2) {
        const a = idx * 1.7;
        ch.x = home[0] + Math.cos(a) * 1.6;
        ch.z = home[1] + Math.sin(a) * 1.6;
        ch.y = 0;
      }
      mm.position.set(ch.x, ch.y, ch.z);
      W.babies.push(ch);
      if (!home2) reserve(p[0], p[1], 1.4);
    }
    P.bub.visible = W.babies.some(b => b.zi === zi && b.st !== 'home');
  });
}

export function chestMesh() {
  const g = new T.Group(),
    wd = std('#a8672f', { roughness: 0.8 }),
    gold = std('#f2c14e', { metalness: 0.4, roughness: 0.3 });
  add(new T.BoxGeometry(1.3, 0.75, 0.9), wd, 0, 0.38, 0, g);
  add(new T.BoxGeometry(1.34, 0.12, 0.94), gold, 0, 0.72, 0, g);
  const lid = new T.Group();
  lid.position.set(0, 0.76, -0.45);
  g.add(lid);
  const lm = add(new T.CylinderGeometry(0.45, 0.45, 1.3, 16, 1, false, 0, Math.PI), wd, 0, 0, 0.45, lid);
  lm.rotation.z = Math.PI / 2;
  const band = add(new T.CylinderGeometry(0.47, 0.47, 0.14, 16, 1, false, 0, Math.PI), gold, 0, 0, 0.45, lid);
  band.rotation.z = Math.PI / 2;
  add(new T.BoxGeometry(0.24, 0.3, 0.08), gold, 0, 0.62, 0.47, g);
  g.userData.lid = lid;
  return shadowed(g);
}

export function buildChests() {
  const gl = glowTex(255, 220, 120),
    list = [];
  const land = (Z, zi) => {
    const p = zoneSpot(zi, { clear: 1.8, pm: 7, d0: Z.r * 0.55 });
    list.push([p[0], p[1], 0]);
    const L = W.spots[zi].ledge;
    list.push([L.x, L.z, L.top]);
  };
  ZONES.forEach((Z, zi) => zi <= CASTLE && land(Z, zi));
  const L3 = ZONES[3].r,
    B2 = ZONES[2].r,
    uw = [
      zoneSpot(3, { water: 1, hmin: -2.65, hmax: -2.1, d0: L3 + 11, d1: L3 + 33, clear: 2.5 }),
      zoneSpot(3, { water: 1, hmin: -2.65, hmax: -1.9, d0: L3 + 7, d1: L3 + 33, clear: 2.5 }),
      zoneSpot(2, { water: 1, hmin: -3.6, hmax: -2.4, d0: B2 + 4, d1: B2 + 12, clear: 2 }),
    ];
  uw.forEach(p => list.push([p[0], p[1], terrainH(p[0], p[1]), 1]));
  W.shipSpot = uw[0];
  /* chest numbers are saved, so the islands of chapter 2 come after the old ones */
  ZONES.forEach((Z, zi) => zi > CASTLE && land(Z, zi));
  list.forEach((p, i) => {
    const m = chestMesh();
    m.position.set(p[0], p[2], p[1]);
    m.rotation.y = rand(0, TAU);
    scene.add(m);
    const open = S.chests.includes(i);
    if (open) m.userData.lid.rotation.x = -1.9;
    const sp = sprite(gl, 3.2, { blending: T.AdditiveBlending, opacity: open ? 0 : 0.7 });
    sp.position.set(p[0], p[2] + 1.2, p[1]);
    if (p[3]) sp.renderOrder = -2;
    scene.add(sp);
    W.chests.push({ i, m, sp, x: p[0], y: p[2], z: p[1], zi: zoneNear(p[0], p[1]), open, anim: -1, uw: !!p[3] });
    if (!p[2]) {
      collider(p[0], p[1], 0.75);
      reserve(p[0], p[1], 1.8);
    }
  });
}

export function buildPearls() {
  const shell = std('#e8d6f0', { roughness: 0.4 }),
    pearl = std('#ffffff', { roughness: 0.12, metalness: 0.2, emissive: 0x333344, emissiveIntensity: 0.4 });
  const L3 = ZONES[3].r,
    B2 = ZONES[2].r,
    spots = [];
  for (let k = 0; k < 8; k++) spots.push(zoneSpot(3, { water: 1, hmin: -2.65, hmax: -2.1, d0: L3 + 4, d1: L3 + 30, clear: 1.6 }));
  for (let k = 0; k < 4; k++) spots.push(zoneSpot(2, { water: 1, hmin: -3.8, hmax: -2.2, d0: B2 + 3, d1: B2 + 16, clear: 1.6 }));
  spots.forEach((p, i) => {
    const y = terrainH(p[0], p[1]),
      g = new T.Group();
    g.position.set(p[0], y, p[1]);
    scene.add(g);
    const lo = add(new T.SphereGeometry(0.42, 14, 8, 0, TAU, 0, Math.PI / 2), shell, 0, 0, 0, g);
    lo.scale.set(1, 0.35, 1);
    lo.rotation.x = Math.PI;
    const top = new T.Group();
    top.position.set(0, 0.02, -0.4);
    g.add(top);
    const tp = add(new T.SphereGeometry(0.42, 14, 8, 0, TAU, 0, Math.PI / 2), shell, 0, 0, 0.4, top);
    tp.scale.set(1, 0.35, 1);
    top.rotation.x = -0.7;
    const pr = add(new T.SphereGeometry(0.16, 14, 10), pearl, 0, 0.12, 0, g);
    const got = S.pearls.includes(i);
    pr.visible = !got;
    shadowed(g, true, false);
    const gs = sprite(glowTex(220, 230, 255), 1.6, { blending: T.AdditiveBlending, opacity: got ? 0 : 0.6 });
    gs.position.set(p[0], y + 0.4, p[1]);
    gs.renderOrder = -2;
    scene.add(gs);
    W.pearls.push({ i, g, pr, gs, top, x: p[0], y, z: p[1], zi: zoneNear(p[0], p[1]), got });
  });
}

const COIN = { geo: null, mat: null };

export function coinMesh() {
  if (!COIN.geo) {
    COIN.geo = new T.CylinderGeometry(0.42, 0.42, 0.12, 22);
    COIN.geo.rotateX(Math.PI / 2);
    COIN.mat = std('#ffcf2e', { metalness: 0.45, roughness: 0.28, emissive: 0x6a4a00, emissiveIntensity: 0.35 });
  }
  const m = new T.Mesh(COIN.geo, COIN.mat);
  m.castShadow = true;
  return m;
}

export function buildCoins() {
  const P = W.path,
    spots = [];
  for (let k = 0; k < N_STOPS; k++) {
    const a = k ? W.stopIdx[k - 1] : 0,
      b = W.stopIdx[k],
      n = b - a > 70 ? 5 : 3;
    for (let q = 1; q <= n; q++) {
      const i = Math.round(a + ((b - a) * q) / (n + 1)),
        p = P[i];
      const h = terrainH(p[0], p[1]);
      if (h > -0.05) spots.push([p[0], 1, p[1], -1]);
    }
  }
  TRANS.forEach(b => {
    const L = Math.hypot(b.B[0] - b.A[0], b.B[1] - b.A[1]);
    for (let d = 3; d < L - 2; d += b.type === 'swim' ? 4.5 : 3.2) {
      const x = b.A[0] + b.ux * d,
        z = b.A[1] + b.uz * d;
      spots.push([x, b.type === 'swim' ? Y_W + 0.55 : 1, z, b.k + 1, b.k]);
    }
  });
  PLATS_COIN().forEach(s => spots.push(s));
  /* coin circles out at sea reward swimming */
  [
    [34, -90],
    [-24, -128],
    [-20, -200],
    [40, -240],
    [44, -300],
    [-26, -356],
    [30, 40],
    [-34, -30],
    [-20, -448],
    [44, -442],
    [36, -520],
    [-24, -574],
  ]
    .map(([x, z]) => [x * WSC, z * WSC])
    .forEach(([cx, cz]) => {
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TAU;
        spots.push([cx + Math.cos(a) * 3, Y_W + 0.55, cz + Math.sin(a) * 3, -1]);
      }
    });
  W.chests.forEach(c => {
    if (c.uw || c.y) return;
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1;
      spots.push([c.x + Math.cos(a) * 2, 1, c.z + Math.sin(a) * 2, -1]);
    }
  });
  spots.forEach((s, i) => {
    const m = coinMesh();
    m.position.set(s[0], s[1], s[2]);
    scene.add(m);
    W.coins.push({
      i,
      m,
      x: s[0],
      y: s[1],
      z: s[2],
      zi: s[3] >= 0 ? s[3] : zoneNear(s[0], s[2]),
      br: s[4] != null ? s[4] : -1,
      got: !!S.daily.coins[i],
    });
  });
  refreshCoins();
}

function PLATS_COIN() {
  const o = [];
  W.plats.forEach(p => {
    if (p.kind === 'stone' || p.kind === 'raft' || p.kind === 'bouncy' || p.kind === 'jelly') return;
    o.push([p.x, p.top + 0.9, p.z, -1]);
  });
  return o;
}

export function refreshCoins() {
  const em = earnedMax();
  W.coins.forEach(c => {
    c.m.visible = !c.got && c.zi <= em && (c.br < 0 || (c.br < S.bridges && (!W.trans[c.br] || W.trans[c.br].anim < 0)));
  });
}
