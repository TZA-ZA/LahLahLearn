import { dolphinMesh } from './fish.js';
import { TAU, pick, rand } from '../core/helpers.js';
import { MODE } from '../core/play-styles.js';
import { particle, splash, trailTex } from '../effects/particles.js';
import { floatScreen } from '../player/input.js';
import { PL } from '../player/player.js';
import { giveSticker } from '../rewards/levels.js';
import { GFX } from '../scene/magic.js';
import { swayMatL } from '../scene/plants.js';
import { sfx } from '../sound/audio.js';
import { STAR_GEO, T, W, add, basic, inst, lam, scene, shadowed, std } from '../three/core.js';
import { TIME } from '../three/loop.js';
import { addCoins } from '../ui/hud.js';
import { say } from '../ui/messages.js';
import { WC, Y_W, ZONES, terrainH } from '../world/zones.js';

/* ================= the open sea: reefs, kelp, turtles, a manta ray, a whale, gulls, dolphins that race your boat and bottles with messages ================= */
const SEA_FACTS = [
  'A blue whale is the biggest animal ever. Its heart is as big as a small car!',
  'Sea turtles can hold their breath for hours while they sleep.',
  'Octopuses have three hearts and blue blood.',
  'Starfish can grow a new arm if one gets lost.',
  'Dolphins sleep with one eye open.',
  'Seahorse daddies carry the babies.',
  'Coral is alive. It is made of tiny animals!',
  'A group of fish swimming together is called a school.',
  'Manta rays are as wide as a car, but they only eat tiny plankton.',
  'Some jellyfish glow in the dark.',
];

export function turtleMesh() {
  const g = new T.Group(),
    sh = std('#5f8a3e', { roughness: 0.6 }),
    sk = std('#a9c27a', { roughness: 0.8 }),
    dk = std('#3e5f2a', { roughness: 0.6 });
  const top = add(new T.SphereGeometry(0.6, 18, 10, 0, TAU, 0, Math.PI / 2), sh, 0, 0, 0, g);
  top.scale.set(1, 0.45, 1.25);
  add(new T.CylinderGeometry(0.6, 0.56, 0.08, 18), sk, 0, -0.02, 0, g).scale.set(1, 1, 1.25);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU,
      p = add(new T.CircleGeometry(0.14, 6), dk, Math.cos(a) * 0.3, 0.24, Math.sin(a) * 0.38, g);
    p.rotation.x = -Math.PI / 2 + 0.3 * Math.sin(a);
  }
  const hd = add(new T.SphereGeometry(0.17, 12, 10), sk, 0, 0.02, 0.86, g);
  hd.scale.set(0.9, 0.75, 1.2);
  [-1, 1].forEach(q => add(new T.SphereGeometry(0.03, 6, 5), basic('#111'), q * 0.09, 0.06, 0.98, g));
  const fl = [
    [-1, 0.4, 1],
    [1, 0.4, 1],
    [-1, -0.45, 0],
    [1, -0.45, 0],
  ].map(([q, z, f]) => {
    const p = new T.Group();
    p.position.set(q * 0.5, -0.02, z);
    g.add(p);
    const m = add(new T.SphereGeometry(f ? 0.2 : 0.13, 10, 6), sk, q * (f ? 0.25 : 0.12), 0, 0, p);
    m.scale.set(f ? 1.8 : 1.2, 0.25, 0.7);
    return p;
  });
  g.userData = { fl };
  return g;
}

function mantaMesh() {
  const g = new T.Group(),
    m = std('#2f3f55', { roughness: 0.5, side: T.DoubleSide }),
    bl = std('#e8eef4', { side: T.DoubleSide });
  const wing = q => {
    const sh = new T.Shape();
    sh.moveTo(0, 0.7);
    sh.quadraticCurveTo(q * 1.2, 0.6, q * 2.1, -0.15);
    sh.quadraticCurveTo(q * 1.1, -0.35, 0, -0.8);
    sh.lineTo(0, 0.7);
    const ge = new T.ShapeGeometry(sh, 10);
    ge.rotateX(-Math.PI / 2);
    const w = new T.Group();
    g.add(w);
    w.add(new T.Mesh(ge, m));
    const u = new T.Mesh(ge, bl);
    u.position.y = -0.02;
    u.scale.setScalar(0.9);
    w.add(u);
    return w;
  };
  const W2 = [wing(-1), wing(1)];
  add(new T.SphereGeometry(0.35, 12, 8), m, 0, 0, 0, g).scale.set(1, 0.35, 2.2);
  const tl = add(new T.CylinderGeometry(0.03, 0.01, 1.6, 5), m, 0, 0, -1.5, g);
  tl.rotation.x = Math.PI / 2;
  [-1, 1].forEach(q => {
    const c = add(new T.ConeGeometry(0.08, 0.35, 5), m, q * 0.25, 0, 0.85, g);
    c.rotation.x = Math.PI / 2;
  });
  g.userData = { W2 };
  return g;
}

function whaleMesh() {
  const g = new T.Group(),
    m = std('#4a6b8c', { roughness: 0.45 }),
    b = std('#dfe8ef', { roughness: 0.6 });
  add(new T.SphereGeometry(1, 24, 16), m, 0, 0, 0, g).scale.set(1.5, 1.3, 4.2);
  const belly = add(new T.SphereGeometry(1, 20, 12), b, 0, -0.5, 0.6, g);
  belly.scale.set(1.25, 0.85, 3.4);
  for (let k = 0; k < 6; k++) add(new T.BoxGeometry(0.04, 0.02, 2.6), std('#c9d6e0'), -0.6 + k * 0.24, -1.25, 1.2, g);
  const tail = new T.Group();
  tail.position.set(0, 0.1, -4.1);
  g.add(tail);
  add(new T.CylinderGeometry(0.35, 0.55, 1.6, 12), m, 0, 0, -0.6, tail).rotation.x = Math.PI / 2;
  [-1, 1].forEach(q => {
    const f = add(new T.SphereGeometry(0.8, 12, 8), m, q * 0.8, 0, -1.5, tail);
    f.scale.set(1.3, 0.12, 0.55);
    f.rotation.y = q * 0.35;
    const pf = add(new T.SphereGeometry(0.7, 10, 8), m, q * 1.45, -0.55, 1.4, g);
    pf.scale.set(1.2, 0.12, 0.45);
    pf.rotation.z = q * -0.5;
    add(new T.SphereGeometry(0.12, 8, 6), basic('#111'), q * 1.2, -0.1, 2.7, g);
  });
  const fin = add(new T.ConeGeometry(0.3, 0.7, 4), m, 0, 1.2, -1.6, g);
  fin.rotation.x = -0.6;
  fin.scale.z = 0.35;
  g.userData = { tail };
  return shadowed(g, true, false);
}

function gullMesh() {
  const g = new T.Group(),
    w = std('#ffffff', { roughness: 0.7, side: T.DoubleSide }),
    gr = std('#9aa5b1', { side: T.DoubleSide });
  add(new T.SphereGeometry(0.18, 10, 8), w, 0, 0, 0, g).scale.set(0.8, 0.8, 2);
  add(new T.ConeGeometry(0.05, 0.18, 6), std('#ffb020'), 0, 0, 0.42, g).rotation.x = Math.PI / 2;
  const wings = [-1, 1].map(q => {
    const p = new T.Group();
    g.add(p);
    const ge = new T.BufferGeometry();
    ge.setAttribute(
      'position',
      new T.Float32BufferAttribute([0, 0, 0.15, 0, 0, -0.15, q * 0.9, 0, -0.05, q * 0.9, 0, -0.05, q * 1.3, 0, -0.25, 0, 0, -0.15], 3),
    );
    ge.computeVertexNormals();
    p.add(new T.Mesh(ge, w));
    const tip = add(new T.BoxGeometry(0.3, 0.01, 0.12), gr, q * 1.15, 0, -0.15, p);
    return p;
  });
  g.userData = { wings };
  return g;
}

function bottleMesh() {
  const g = new T.Group();
  add(new T.CylinderGeometry(0.13, 0.15, 0.5, 12), std('#7ed0b8', { transparent: true, opacity: 0.6, roughness: 0.05 }), 0, 0, 0, g);
  add(new T.CylinderGeometry(0.05, 0.07, 0.18, 10), std('#7ed0b8', { transparent: true, opacity: 0.6 }), 0, 0.32, 0, g);
  add(new T.CylinderGeometry(0.055, 0.055, 0.08, 8), std('#a0703c'), 0, 0.44, 0, g);
  const sc = add(new T.CylinderGeometry(0.07, 0.07, 0.32, 8), std('#f2e3bc'), 0, 0, 0, g);
  g.rotation.z = Math.PI / 2.4;
  return g;
}

export function buildSea() {
  const S2 = { kelp: [], turtles: [], gulls: [], bottles: [] };
  W.sea = S2;
  const hi = GFX() !== 'low';
  /* reefs and kelp on the shallow seabed around each island */
  const kg = new T.PlaneGeometry(0.35, 2.2, 1, 6);
  kg.translate(0, 1.1, 0);
  const cols = ['#ff8fa3', '#ffb347', '#c38dff', '#ff6f91', '#6fd3c7', '#ffe066'];
  const reef = [],
    kel = [];
  ZONES.forEach((Z, zi) => {
    for (let k = 0; k < (hi ? 70 : 35); k++) {
      const a = Math.random() * TAU,
        d = Z.r + 2 + Math.random() * 12,
        x = Z.c[0] + Math.cos(a) * d,
        z = Z.c[1] + Math.sin(a) * d,
        h = terrainH(x, z);
      if (h > -2.2 || h < -6.3) continue;
      (Math.random() < 0.45 && h < -2.8 ? kel : reef).push([x, h, z]);
    }
  });
  S2.kelpM = inst(kg, swayMatL(lam('#3f8f4a', { side: T.DoubleSide }), 0.35), kel, (o, p) => {
    o.position.set(p[0], p[1], p[2]);
    o.rotation.y = Math.random() * TAU;
    o.scale.set(1, Math.min(0.7 + Math.random() * 0.9, (Y_W - p[1] - 0.6) / 2.2), 1);
    return new T.Color().setHSL(0.3 + Math.random() * 0.06, 0.5, 0.28 + Math.random() * 0.1);
  });
  const cg = new T.IcosahedronGeometry(0.45, 1);
  const cp = cg.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const x = cp.getX(i),
      y = cp.getY(i),
      z = cp.getZ(i),
      n = 1 + 0.25 * Math.sin(x * 9) * Math.cos(z * 8) + 0.15 * Math.sin(y * 11);
    cp.setXYZ(i, x * n, Math.max(-0.1, y) * n * 1.2, z * n);
  }
  cg.computeVertexNormals();
  inst(cg, lam('#ffffff'), reef, (o, p) => {
    o.position.set(p[0], p[1] + 0.1, p[2]);
    o.rotation.y = Math.random() * TAU;
    o.scale.setScalar(Math.min(0.6 + Math.random() * 0.9, (Y_W - p[1] - 0.5) / 0.7));
    return new T.Color(cols[Math.floor(Math.random() * cols.length)]);
  });
  const fg = new T.ConeGeometry(0.06, 0.9, 5);
  fg.translate(0, 0.45, 0);
  const fans = reef.filter((_, i) => i % 2).map(p => [p[0] + 0.5, p[1], p[2] + 0.3]);
  inst(fg, swayMatL(lam('#ffffff'), 0.2), fans, (o, p) => {
    o.position.set(p[0], p[1], p[2]);
    o.rotation.set(rand(-0.3, 0.3), 0, rand(-0.3, 0.3));
    return new T.Color(cols[Math.floor(Math.random() * cols.length)]);
  });
  const star = STAR_GEO();
  const stars = reef.filter((_, i) => i % 3 === 0).map(p => [p[0] - 0.6, p[1] + 0.03, p[2] - 0.4]);
  inst(star, lam('#ff7f50'), stars, (o, p) => {
    o.position.set(p[0], p[1], p[2]);
    o.rotation.x = -Math.PI / 2;
    o.rotation.z = Math.random() * TAU;
    o.scale.setScalar(0.22);
    return new T.Color(['#ff7f50', '#ffb347', '#ff6f91'][Math.floor(Math.random() * 3)]);
  });
  /* sea turtles cruise the reef */
  [2, 3, 4].forEach(zi => {
    const Z = ZONES[zi];
    const m = turtleMesh();
    scene.add(m);
    S2.turtles.push({
      m,
      zi,
      a: Math.random() * TAU,
      r: Z.r + 7 + Math.random() * 5,
      sp: rand(0.05, 0.08) * (Math.random() < 0.5 ? 1 : -1),
      ph: rand(0, TAU),
    });
  });
  S2.manta = { m: mantaMesh(), zi: 3, a: 0, r: ZONES[3].r + 11 };
  scene.add(S2.manta.m);
  S2.whale = { m: whaleMesh(), t: 20, x: 0, z: 0, dir: 0 };
  S2.whale.m.visible = false;
  scene.add(S2.whale.m);
  const gc = [WC[0], WC[1]];
  for (let k = 0; k < 6; k++) {
    const m = gullMesh();
    scene.add(m);
    S2.gulls.push({ m, ph: k * 1.05, r: rand(9, 16), h: rand(7, 11), sp: rand(0.25, 0.4) });
  }
  for (let k = 0; k < 5; k++) {
    const zi = 1 + (k % (ZONES.length - 1)),
      Z = ZONES[zi],
      a = Math.random() * TAU,
      d = Z.r + 6 + Math.random() * 10,
      m = bottleMesh();
    scene.add(m);
    S2.bottles.push({ m, x: Z.c[0] + Math.cos(a) * d, z: Z.c[1] + Math.sin(a) * d, ph: rand(0, TAU), got: false });
  }
  S2.pod = [0, 1].map(() => {
    const g = dolphinMesh();
    g.visible = false;
    scene.add(g);
    return { g, ph: Math.random() * TAU };
  });
}

export function updSea(dt) {
  const S2 = W.sea,
    P = PL;
  if (!P) return;
  S2.turtles.forEach(t => {
    const Z = ZONES[t.zi];
    t.a += t.sp * dt;
    const x = Z.c[0] + Math.cos(t.a) * t.r,
      z = Z.c[1] + Math.sin(t.a) * t.r,
      h = terrainH(x, z),
      y = Math.max(h + 0.8, Math.min(Y_W - 0.9, h + 1.6 + Math.sin(TIME * 0.3 + t.ph) * 0.6));
    t.m.position.set(x, y, z);
    t.m.rotation.y = Math.atan2(-Math.sin(t.a) * t.sp, Math.cos(t.a) * t.sp);
    t.m.rotation.z = Math.sin(TIME * 0.8 + t.ph) * 0.08;
    const st = Math.sin(TIME * 1.6 + t.ph);
    t.m.userData.fl.forEach((f, i) => {
      f.rotation.z = (i % 2 ? -1 : 1) * (i < 2 ? st * 0.5 : -st * 0.25);
      f.rotation.y = (i % 2 ? -1 : 1) * (i < 2 ? 0.3 + st * 0.2 : 0);
    });
    if (P.mode === 'dive' && Math.hypot(x - P.x, z - P.z) < 5) giveSticker('a-turtle');
  });
  const M = S2.manta;
  if (M) {
    const Z = ZONES[M.zi];
    M.a += dt * 0.06;
    const x = Z.c[0] + Math.cos(M.a) * M.r,
      z = Z.c[1] + Math.sin(M.a) * M.r,
      h = terrainH(x, z);
    M.m.position.set(x, Math.max(h + 1.2, Y_W - 2.2) + Math.sin(TIME * 0.7) * 0.3, z);
    M.m.rotation.y = Math.atan2(-Math.sin(M.a), Math.cos(M.a));
    const fl = Math.sin(TIME * 1.4);
    M.m.userData.W2.forEach((w, i) => {
      w.rotation.z = (i ? 1 : -1) * fl * 0.35;
    });
    M.m.rotation.x = Math.sin(TIME * 1.4 - 1) * 0.06;
  }
  /* the whale surfaces now and then out in deep water, blows a spout and dives tail-first */
  const Wh = S2.whale;
  Wh.t -= dt;
  const far = P.mode === 'boat' || P.mode === 'swim' || P.vk === 'boat';
  if (!Wh.m.visible && Wh.t <= 0 && MODE().life) {
    Wh.t = rand(35, 60);
    for (let g = 0; g < 20; g++) {
      const a = rand(0, TAU),
        r = rand(22, 34),
        x = P.x + Math.cos(a) * r,
        z = P.z + Math.sin(a) * r;
      if (terrainH(x, z) < -5.5) {
        Wh.x = x;
        Wh.z = z;
        Wh.dir = a + 1.57;
        Wh.u = 0;
        Wh.m.visible = true;
        break;
      }
    }
  }
  if (Wh.m.visible) {
    Wh.u += dt / 14;
    const u = Wh.u,
      fx = Math.sin(Wh.dir),
      fz = Math.cos(Wh.dir);
    const surf = u < 0.15 ? u / 0.15 : u < 0.7 ? 1 : Math.max(0, 1 - (u - 0.7) / 0.3);
    Wh.m.position.set(Wh.x + fx * (u - 0.5) * 30, Y_W - 3.2 + surf * 2.3 + Math.sin(TIME * 0.8) * 0.15, Wh.z + fz * (u - 0.5) * 30);
    Wh.m.rotation.set(u > 0.75 ? (u - 0.75) * 2.2 : Math.sin(TIME * 0.4) * 0.03, Wh.dir, 0, 'YXZ');
    Wh.m.userData.tail.rotation.x = Math.sin(TIME * 1.1) * 0.25 + (u > 0.8 ? -0.6 : 0);
    if (u > 0.25 && u < 0.6 && Math.sin(TIME * 1.3) > 0.97 && !Wh.blown) {
      Wh.blown = 1;
      for (let k = 0; k < 26; k++)
        particle(trailTex('t-bubble'), Wh.m.position.x + fx * 2.8, Y_W + 0.8, Wh.m.position.z + fz * 2.8, {
          vy: rand(4, 7),
          vx: rand(-0.6, 0.6),
          vz: rand(-0.6, 0.6),
          g: 6,
          life: 1.4,
          s: 0.4,
          s1: 0.9,
          col: '#f4fbff',
        });
      if (Math.hypot(Wh.x - P.x, Wh.z - P.z) < 40) {
        sfx('splash');
        say('A whale! Look at it blow!', 2600);
      }
    }
    if (Math.sin(TIME * 1.3) < 0) Wh.blown = 0;
    if (u >= 1) {
      Wh.m.visible = false;
    }
  }
  /* gulls wheel above whatever boat or swimmer is out on the water */
  S2.gulls.forEach((G, i) => {
    const on = far || P.mode === 'dive' || terrainH(P.x, P.z) < -1;
    if (!on && !G.m.visible) return;
    if (on && !G.m.visible) {
      G.m.position.set(P.x + 40, Y_W + 14, P.z + 40);
    }
    const cx = P.x,
      cz = P.z,
      a = TIME * G.sp + G.ph;
    const tx = cx + Math.cos(a) * G.r,
      tz = cz + Math.sin(a) * G.r,
      ty = Y_W + G.h + Math.sin(TIME * 0.7 + i) * 1.2;
    G.m.visible = on;
    G.m.position.x += (tx - G.m.position.x) * Math.min(1, dt * 0.8);
    G.m.position.z += (tz - G.m.position.z) * Math.min(1, dt * 0.8);
    G.m.position.y += (ty - G.m.position.y) * Math.min(1, dt * 0.8);
    G.m.rotation.y = a + Math.PI;
    G.m.rotation.z = -0.25;
    const fl = Math.sin(TIME * 7 + i) > 0.2 ? Math.sin(TIME * 7 + i) * 0.5 : 0.05;
    G.m.userData.wings.forEach((w, j) => {
      w.rotation.z = (j ? -1 : 1) * fl;
    });
  });
  /* dolphins race alongside a fast boat */
  const fast = P.vk === 'boat' && Math.abs(P.vs) > 5 && MODE().life;
  S2.pod.forEach((D, k) => {
    if (!fast) {
      D.g.visible = false;
      return;
    }
    const fx = Math.sin(P.face),
      fz = Math.cos(P.face),
      side = k ? 1 : -1,
      ph = TIME * 2.6 + D.ph,
      x = P.x + fz * side * 3.2 + fx * (1.5 + Math.sin(TIME * 0.5 + k) * 1.2),
      z = P.z - fx * side * 3.2 + fz * (1.5 + Math.sin(TIME * 0.5 + k) * 1.2);
    if (terrainH(x, z) > -2) {
      D.g.visible = false;
      return;
    }
    const lp = Math.sin(ph);
    D.g.visible = true;
    D.g.position.set(x, Y_W - 0.7 + Math.max(0, lp) * 1.6, z);
    D.g.rotation.set(-Math.cos(ph) * 0.7, P.face, 0, 'YXZ');
    if (lp > 0.95 && !D.sp) {
      D.sp = 1;
      splash(x, z, false);
    }
    if (lp < 0) D.sp = 0;
    if (k === 0) giveSticker('f-dolphin');
  });
  /* bottles bob on the waves; swim or sail into one for a sea fact and some coins */
  S2.bottles.forEach(B => {
    if (B.got) return;
    B.m.position.set(B.x + Math.sin(TIME * 0.3 + B.ph) * 0.6, Y_W + 0.05 + Math.sin(TIME * 1.6 + B.ph) * 0.08, B.z);
    B.m.rotation.y = TIME * 0.4 + B.ph;
    if (Math.hypot(B.m.position.x - P.x, B.m.position.z - P.z) < 1.6 && P.y < Y_W + 1.2) {
      B.got = true;
      B.m.visible = false;
      sfx('coin');
      addCoins(15);
      floatScreen('+15 🪙', B.x, Y_W + 1, B.z, '#ffd23f');
      say(pick(SEA_FACTS), 6000, true);
      setTimeout(() => {
        const Z = ZONES[1 + Math.floor(Math.random() * (ZONES.length - 1))],
          a = Math.random() * TAU,
          d = Z.r + 6 + Math.random() * 10;
        B.x = Z.c[0] + Math.cos(a) * d;
        B.z = Z.c[1] + Math.sin(a) * d;
        B.got = false;
        B.m.visible = true;
      }, 90000);
    }
  });
}
