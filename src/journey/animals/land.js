import { turtleMesh } from './open-sea.js';
import { SR, TAU, angDiff, clamp, rand, srand } from '../core/helpers.js';
import { PL } from '../player/player.js';
import { helloAnimal } from '../quests/hello-animals.js';
import { babyMesh } from '../scene/collectibles.js';
import { sfx } from '../sound/audio.js';
import { T, W, add, basic, scene, shadowed, std } from '../three/core.js';
import { TIME } from '../three/loop.js';
import { pathDist } from '../three/paths.js';
import { FAR_KINDS, farAnimal } from '../far/creatures';
import { Y_W, ZONES, terrainH } from '../world/zones.js';

let wool3;

/* ================= animals ================= */
/* legs hang from a hip joint so they can swing while walking */
function legPivot(par, x, y, z, len, r, mat) {
  const p = new T.Group();
  p.position.set(x, y, z);
  par.add(p);
  add(new T.CylinderGeometry(r, r * 0.85, len, 6), mat, 0, -len / 2, 0, p);
  add(new T.SphereGeometry(r * 1.15, 6, 5), mat, 0, -len, 0.02, p);
  return p;
}

/* a two-part leg: tapered thigh, slim shin, a dark hoof; it swings from the hip */
function legPivot2(par, x, y, z, len, r, mat, hoof) {
  const p = new T.Group();
  p.position.set(x, y, z);
  par.add(p);
  const u = len * 0.5;
  add(new T.CylinderGeometry(r, r * 0.7, u, 10), mat, 0, -u / 2, 0, p);
  add(new T.SphereGeometry(r * 0.72, 10, 8), mat, 0, -u, 0, p);
  const kn = new T.Group();
  kn.position.set(0, -u, 0);
  p.add(kn);
  p.userData.knee = kn;
  add(new T.CylinderGeometry(r * 0.62, r * 0.5, len - u, 10), mat, 0, -(len - u) / 2, 0.015, kn);
  add(new T.CylinderGeometry(r * 0.58, r * 0.66, 0.09, 10), hoof, 0, -(len - u) + 0.03, 0.02, kn);
  return p;
}

function sheepMesh() {
  const g = new T.Group(),
    b = new T.Group();
  g.add(b);
  const wool = std('#f6f3ec', { roughness: 1 }),
    wool2 = std('#ebe6dc', { roughness: 1 }),
    dk = std('#2f2b2b', { roughness: 0.75 }),
    hoof = std('#1d1a19', { roughness: 0.6 });
  /* a lumpy, fleecy body made of overlapping wool clumps */
  const bd = add(wool3(), wool, 0, 1.0, 0, b);
  bd.scale.set(0.5, 0.46, 0.72);
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * TAU,
      c = add(wool3(), k % 3 ? wool : wool2, Math.cos(a) * 0.34, 1.0 + Math.sin(k * 1.7) * 0.16, Math.sin(a) * 0.5, b);
    c.scale.setScalar(0.26 + ((k * 7) % 5) * 0.02);
    c.rotation.set(k, k * 2, 0);
  }
  const hg = new T.Group();
  hg.position.set(0, 1.12, 0.62);
  b.add(hg);
  const hd = add(new T.SphereGeometry(0.2, 18, 14), dk, 0, -0.02, 0.16, hg);
  hd.scale.set(0.82, 0.95, 1.3);
  const sn = add(new T.SphereGeometry(0.13, 14, 10), dk, 0, -0.1, 0.34, hg);
  sn.scale.set(0.9, 0.8, 1);
  const tuft = add(wool3(), wool, 0, 0.16, 0.06, hg);
  tuft.scale.setScalar(0.17);
  [-1, 1].forEach(q => {
    add(new T.SphereGeometry(0.035, 10, 8), std('#111', { roughness: 0.15 }), q * 0.12, 0.06, 0.3, hg);
    add(new T.SphereGeometry(0.012, 6, 5), basic('#ffffff'), q * 0.125, 0.075, 0.33, hg);
    const e = add(new T.SphereGeometry(0.09, 10, 8), dk, q * 0.24, 0.08, 0.06, hg);
    e.scale.set(1.5, 0.45, 0.75);
    e.rotation.z = q * 0.35;
    add(new T.SphereGeometry(0.06, 8, 6), std('#e9a9a9'), q * 0.25, 0.075, 0.1, hg).scale.set(1.3, 0.3, 0.4);
  });
  const tail = add(wool3(), wool, 0, 1.02, -0.72, b);
  tail.scale.setScalar(0.14);
  const legs = [
    [-0.24, 0.36],
    [0.24, -0.36],
    [0.24, 0.36],
    [-0.24, -0.36],
  ].map(([x, z]) => legPivot2(b, x, 0.72, z, 0.66, 0.065, dk, hoof));
  g.userData = { legs, head: hg, tail, quad: 1 };
  return shadowed(g);
}

function deerMesh() {
  const g = new T.Group(),
    b = new T.Group();
  g.add(b);
  const fur = std('#a8713f', { roughness: 0.88 }),
    fur2 = std('#8f5d32', { roughness: 0.9 }),
    lt = std('#f3e7d6', { roughness: 0.9 }),
    dk = std('#2a1d14', { roughness: 0.5 }),
    hoof = std('#1d1714', { roughness: 0.5 }),
    ant = std('#d9c6a3', { roughness: 0.7 });
  /* barrel, deep chest and round haunch, with a pale belly */
  add(new T.SphereGeometry(0.5, 24, 18), fur, 0, 1.3, 0, b).scale.set(0.58, 0.6, 1.25);
  add(new T.SphereGeometry(0.42, 20, 16), fur, 0, 1.36, 0.42, b).scale.set(0.62, 0.74, 0.72);
  add(new T.SphereGeometry(0.44, 20, 16), fur2, 0, 1.38, -0.42, b).scale.set(0.64, 0.7, 0.72);
  add(new T.SphereGeometry(0.42, 18, 12), lt, 0, 1.14, 0, b).scale.set(0.48, 0.36, 1.05);
  add(new T.SphereGeometry(0.2, 14, 10), lt, 0, 1.34, -0.72, b).scale.set(0.9, 1, 0.5);
  /* neck and head on one pivot so the deer can lower its head to graze */
  const hg = new T.Group();
  hg.position.set(0, 1.52, 0.6);
  b.add(hg);
  const nk = add(new T.CylinderGeometry(0.11, 0.18, 0.66, 14), fur, 0, 0.25, 0.16, hg);
  nk.rotation.x = -0.55;
  add(new T.SphereGeometry(0.12, 12, 10), lt, 0, 0.12, 0.27, hg).scale.set(0.8, 1.5, 0.6);
  const hd = new T.Group();
  hd.position.set(0, 0.55, 0.36);
  hg.add(hd);
  add(new T.SphereGeometry(0.17, 18, 14), fur, 0, 0, 0, hd).scale.set(0.9, 0.95, 1.1);
  const mz = add(new T.CylinderGeometry(0.07, 0.12, 0.3, 14), fur, 0, -0.06, 0.2, hd);
  mz.rotation.x = Math.PI / 2 + 0.25;
  add(new T.SphereGeometry(0.06, 12, 10), dk, 0, -0.1, 0.35, hd).scale.set(1.2, 0.8, 0.8);
  add(new T.SphereGeometry(0.08, 10, 8), lt, 0, -0.13, 0.24, hd).scale.set(1, 0.6, 1.3);
  [-1, 1].forEach(q => {
    add(new T.SphereGeometry(0.036, 12, 10), std('#120c08', { roughness: 0.12 }), q * 0.115, 0.04, 0.1, hd);
    add(new T.SphereGeometry(0.011, 6, 5), basic('#ffffff'), q * 0.12, 0.055, 0.13, hd);
    const e = new T.Group();
    e.position.set(q * 0.13, 0.12, -0.04);
    e.rotation.z = -q * 1.05;
    e.rotation.y = q * 0.3;
    hd.add(e);
    const em = add(new T.SphereGeometry(0.08, 12, 10), fur, 0, 0.1, 0, e);
    em.scale.set(0.55, 1.45, 0.25);
    add(new T.SphereGeometry(0.06, 10, 8), lt, 0, 0.1, 0.02, e).scale.set(0.45, 1.2, 0.15);
  });
  g.userData = {
    antler: ok => {
      if (!ok) return;
      [-1, 1].forEach(q => {
        const cv = new T.CatmullRomCurve3([
          new T.Vector3(q * 0.07, 0.13, -0.02),
          new T.Vector3(q * 0.2, 0.36, -0.08),
          new T.Vector3(q * 0.27, 0.58, 0.02),
          new T.Vector3(q * 0.21, 0.78, 0.16),
        ]);
        add(new T.TubeGeometry(cv, 12, 0.022, 6), ant, 0, 0, 0, hd);
        [
          [0.3, 0.05],
          [0.62, 0.12],
        ].forEach(([t, f]) => {
          const p0 = cv.getPoint(t),
            p1 = p0.clone().add(new T.Vector3(q * f, 0.2, 0.1));
          add(new T.TubeGeometry(new T.LineCurve3(p0, p1), 2, 0.016, 5), ant, 0, 0, 0, hd);
        });
      });
    },
  };
  const tail = add(new T.SphereGeometry(0.09, 10, 8), fur, 0, 1.48, -0.74, b);
  tail.scale.set(0.8, 1.2, 0.6);
  const legs = [
    [-0.17, 0.46],
    [0.17, -0.44],
    [0.17, 0.46],
    [-0.17, -0.44],
  ].map(([x, z], i) => legPivot2(b, x, 1.08, z, 1.02, 0.08, i === 1 || i === 3 ? fur2 : fur, hoof));
  Object.assign(g.userData, { legs, tail, head: hg, quad: 1 });
  return shadowed(g);
}

function bigDinoMesh() {
  const g = new T.Group(),
    b = new T.Group();
  g.add(b);
  const sk = std('#6fb8a0', { roughness: 0.7 }),
    bl = std('#bfe8c8');
  add(new T.SphereGeometry(1, 18, 14), sk, 0, 2.4, 0, b).scale.set(1.3, 1.05, 2);
  add(new T.SphereGeometry(0.8, 14, 10), bl, 0, 2.0, 0.4, b).scale.set(1.1, 0.9, 1.6);
  const nk = new T.CatmullRomCurve3([
    new T.Vector3(0, 2.8, 1.4),
    new T.Vector3(0, 4.2, 2.2),
    new T.Vector3(0, 5.6, 2.6),
    new T.Vector3(0, 6.2, 3.2),
  ]);
  add(new T.TubeGeometry(nk, 12, 0.38, 10), sk, 0, 0, 0, b);
  const hd = add(new T.SphereGeometry(0.5, 14, 10), sk, 0, 6.25, 3.45, b);
  hd.scale.set(0.9, 0.8, 1.3);
  [-1, 1].forEach(s => {
    add(new T.SphereGeometry(0.08, 8, 6), basic('#111'), s * 0.3, 6.4, 3.75, b);
    add(new T.SphereGeometry(0.1, 8, 6), std('#ff9db5'), s * 0.32, 6.15, 3.85, b);
  });
  const tl = new T.CatmullRomCurve3([
    new T.Vector3(0, 2.6, -1.8),
    new T.Vector3(0, 2.0, -3.4),
    new T.Vector3(0, 1.4, -4.8),
    new T.Vector3(0.4, 1.0, -6),
  ]);
  add(new T.TubeGeometry(tl, 12, 0.3, 8), sk, 0, 0, 0, b);
  const legs = [
    [-0.8, -1],
    [0.8, -1],
    [-0.8, 1],
    [0.8, 1],
  ].map(([x, z]) => add(new T.CylinderGeometry(0.36, 0.42, 2, 10), sk, x, 1, z, b));
  g.userData.legs = legs;
  for (let k = 0; k < 6; k++) add(new T.ConeGeometry(0.16, 0.4, 6), std('#ffb74d'), 0, 3.4 - k * 0.1, 1 - k * 0.6, b);
  return shadowed(g);
}

function unicornMesh() {
  const g = new T.Group(),
    b = new T.Group();
  g.add(b);
  const wh = std('#ffffff', { roughness: 0.6 });
  add(new T.SphereGeometry(0.55, 14, 10), wh, 0, 1.3, 0, b).scale.set(0.9, 0.85, 1.6);
  const nk = add(new T.CylinderGeometry(0.2, 0.26, 0.8, 8), wh, 0, 1.8, 0.7, b);
  nk.rotation.x = -0.6;
  const hd = add(new T.SphereGeometry(0.26, 12, 10), wh, 0, 2.15, 1.0, b);
  hd.scale.set(0.85, 0.85, 1.5);
  add(
    new T.ConeGeometry(0.07, 0.55, 8),
    std('#ffd95a', { metalness: 0.4, roughness: 0.3, emissive: 0x664400, emissiveIntensity: 0.3 }),
    0,
    2.55,
    1.1,
    b,
  ).rotation.x = 0.4;
  [-1, 1].forEach(s => {
    add(new T.SphereGeometry(0.05, 6, 5), basic('#2a2a3a'), s * 0.17, 2.2, 1.2, b);
    add(new T.ConeGeometry(0.06, 0.18, 6), wh, s * 0.13, 2.42, 0.92, b);
  });
  ['#ff9fd8', '#c3a6ff', '#7cc8ff', '#8ef0c8', '#ffd95a'].forEach((c, k) =>
    add(new T.SphereGeometry(0.14, 8, 6), std(c), 0, 2.2 - k * 0.18, 0.75 - k * 0.14, b),
  );
  ['#ff9fd8', '#c3a6ff', '#7cc8ff'].forEach((c, k) =>
    add(new T.SphereGeometry(0.16, 8, 6), std(c), 0, 1.35 - k * 0.22, -0.9 - k * 0.08, b),
  );
  const legs = [
    [-0.25, 0.55],
    [0.25, -0.55],
    [0.25, 0.55],
    [-0.25, -0.55],
  ].map(([x, z]) => legPivot(b, x, 1, z, 0.98, 0.08, wh));
  g.userData = { legs, quad: 1 };
  return shadowed(g);
}

/* a mallard: grey-brown body, chestnut chest, green head with a white collar, yellow bill, curled black tail; ducklings stay fluffy yellow */
function duckMesh(baby) {
  const g = new T.Group(),
    b = new T.Group();
  g.add(b);
  const s = baby ? 0.42 : 1,
    body = std(baby ? '#f5d35a' : '#cfc6b4', { roughness: 0.75 }),
    bk = std(baby ? '#ff9a2e' : '#e3c13b', { roughness: 0.45 });
  if (!baby) {
    add(new T.SphereGeometry(0.24, 14, 10), std('#7a4a2e', { roughness: 0.7 }), 0, 0.22, 0.3, b).scale.set(1, 0.9, 0.8);
    const tc = add(new T.TorusGeometry(0.06, 0.02, 6, 10, Math.PI * 1.4), std('#1a1a1a'), 0, 0.36, -0.55, b);
    tc.rotation.y = Math.PI / 2;
    add(new T.SphereGeometry(0.2, 12, 8), std('#4a4440', { roughness: 0.7 }), 0, 0.25, -0.12, b).scale.set(1.15, 0.45, 1.4);
  }
  add(new T.SphereGeometry(0.42 * s, 14, 10), body, 0, 0.12 * s, 0, b).scale.set(0.9, 0.6, 1.3);
  const tl = add(new T.ConeGeometry(0.16 * s, 0.34 * s, 8), body, 0, 0.24 * s, -0.5 * s, b);
  tl.rotation.x = -1.9;
  const hd = new T.Group();
  hd.position.set(0, 0.5 * s, 0.36 * s);
  b.add(hd);
  add(new T.SphereGeometry(0.2 * s, 12, 10), baby ? body : std('#3f9a6a', { roughness: 0.45 }), 0, 0, 0, hd);
  if (!baby) add(new T.TorusGeometry(0.17, 0.03, 6, 16), std('#ffffff'), 0, -0.14, 0, hd).rotation.x = Math.PI / 2;
  add(new T.BoxGeometry(0.14 * s, 0.05 * s, 0.2 * s), bk, 0, -0.03 * s, 0.2 * s, hd);
  [-1, 1].forEach(q => add(new T.SphereGeometry(0.03 * s + 0.006, 6, 5), basic('#111'), q * 0.1 * s, 0.06 * s, 0.13 * s, hd));
  [-1, 1].forEach(q => {
    const w = add(new T.SphereGeometry(0.22 * s, 10, 8), body, q * 0.3 * s, 0.2 * s, -0.05 * s, b);
    w.scale.set(0.3, 0.5, 1);
  });
  g.userData = { hd, water: 1 };
  return shadowed(g, true, false);
}

/* a wild rabbit: deep haunches, a rounded head with a soft muzzle, long ears lined pink, dark side eyes, whiskers, big hind feet and a white scut */
function rabbitMesh(col) {
  const g = new T.Group(),
    b = new T.Group();
  g.add(b);
  const c0 = new T.Color(col),
    f = std(col, { roughness: 0.95 }),
    f2 = std('#' + c0.clone().multiplyScalar(0.82).getHexString(), { roughness: 0.95 }),
    lt = std('#f6efe6', { roughness: 0.95 }),
    pk = std('#e9a6b2', { roughness: 0.7 }),
    ey = std('#140d08', { roughness: 0.08 });
  add(new T.SphereGeometry(0.3, 20, 16), f, 0, 0.3, -0.08, b).scale.set(0.82, 0.8, 1.12);
  add(new T.SphereGeometry(0.24, 18, 14), f2, 0, 0.32, -0.24, b).scale.set(1, 0.95, 0.9);
  add(new T.SphereGeometry(0.2, 16, 12), f, 0, 0.34, 0.12, b).scale.set(0.75, 0.85, 0.9);
  add(new T.SphereGeometry(0.18, 14, 10), lt, 0, 0.2, 0.02, b).scale.set(0.7, 0.5, 1.2);
  const tail = add(new T.SphereGeometry(0.085, 10, 8), lt, 0, 0.36, -0.47, b);
  const hd = new T.Group();
  hd.position.set(0, 0.5, 0.26);
  b.add(hd);
  add(new T.SphereGeometry(0.16, 18, 14), f, 0, 0, 0, hd).scale.set(0.9, 0.92, 1.12);
  add(new T.SphereGeometry(0.09, 14, 10), f, 0, -0.04, 0.13, hd).scale.set(1.15, 0.8, 0.9);
  add(new T.SphereGeometry(0.03, 8, 6), pk, 0, -0.02, 0.21, hd).scale.set(1.2, 0.8, 0.6);
  add(new T.SphereGeometry(0.05, 10, 8), lt, 0, -0.07, 0.17, hd).scale.set(1.3, 0.6, 0.7);
  [-1, 1].forEach(q => {
    add(new T.SphereGeometry(0.034, 10, 8), ey, q * 0.105, 0.03, 0.08, hd);
    add(new T.SphereGeometry(0.009, 6, 5), basic('#ffffff'), q * 0.118, 0.045, 0.1, hd);
    [0, 1, 2].forEach(k => {
      const w = add(new T.CylinderGeometry(0.002, 0.002, 0.2, 3), basic('#ddd5cc'), q * 0.1, -0.05 + k * 0.012, 0.18, hd);
      w.rotation.z = q * (1.35 + k * 0.12);
      w.rotation.y = q * 0.3;
    });
  });
  const ears = [-1, 1].map(q => {
    const e = new T.Group();
    e.position.set(q * 0.06, 0.11, -0.03);
    hd.add(e);
    const m = add(new T.SphereGeometry(0.055, 12, 10), f, 0, 0.2, 0, e);
    m.scale.set(0.75, 3.6, 0.42);
    const n = add(new T.SphereGeometry(0.04, 10, 8), pk, 0, 0.2, 0.018, e);
    n.scale.set(0.6, 3.2, 0.25);
    e.rotation.z = -q * 0.18;
    e.rotation.x = -0.25;
    return e;
  });
  const hind = [-1, 1].map(q => {
    const h = new T.Group();
    h.position.set(q * 0.16, 0.2, -0.15);
    b.add(h);
    add(new T.SphereGeometry(0.13, 12, 10), f, 0, 0, 0, h).scale.set(0.75, 1, 1.15);
    const ft = add(new T.SphereGeometry(0.07, 10, 8), f2, 0, -0.17, 0.09, h);
    ft.scale.set(0.85, 0.42, 2.3);
    return h;
  });
  const front = [-1, 1].map(q => {
    const h = new T.Group();
    h.position.set(q * 0.09, 0.25, 0.2);
    b.add(h);
    add(new T.SphereGeometry(0.042, 8, 6), f, 0, -0.12, 0.02, h).scale.set(1, 2.2, 1);
    add(new T.SphereGeometry(0.04, 8, 6), lt, 0, -0.22, 0.04, h).scale.set(1, 0.6, 1.3);
    return h;
  });
  g.userData = { hd, ears, hop: 1, hind, front, tail };
  return shadowed(g);
}

/* a brown bear with a shoulder hump, a long snout and small round ears */
function bearMesh() {
  const g = new T.Group(),
    b = new T.Group();
  g.add(b);
  const fu = std('#6b4a2e', { roughness: 0.95 }),
    fd = std('#4e3420', { roughness: 0.95 }),
    sn = std('#a07a55', { roughness: 0.9 }),
    nk = std('#1a1210', { roughness: 0.3 });
  add(new T.SphereGeometry(0.6, 22, 16), fu, 0, 1.05, 0, b).scale.set(0.85, 0.82, 1.45);
  add(new T.SphereGeometry(0.42, 18, 14), fu, 0, 1.42, 0.32, b).scale.set(0.95, 0.7, 0.9);
  add(new T.SphereGeometry(0.5, 18, 14), fd, 0, 1.0, -0.55, b).scale.set(0.9, 0.85, 0.8);
  const hg = new T.Group();
  hg.position.set(0, 1.3, 0.78);
  b.add(hg);
  add(new T.SphereGeometry(0.3, 18, 14), fu, 0, 0, 0.12, hg).scale.set(0.95, 0.9, 1.05);
  const s2 = add(new T.CylinderGeometry(0.11, 0.16, 0.28, 14), sn, 0, -0.06, 0.4, hg);
  s2.rotation.x = Math.PI / 2 + 0.1;
  add(new T.SphereGeometry(0.07, 10, 8), nk, 0, -0.04, 0.55, hg).scale.set(1.3, 0.9, 0.8);
  [-1, 1].forEach(q => {
    add(new T.SphereGeometry(0.03, 8, 6), nk, q * 0.13, 0.08, 0.33, hg);
    const e = add(new T.SphereGeometry(0.09, 10, 8), fd, q * 0.2, 0.24, 0.04, hg);
    e.scale.set(1, 0.9, 0.5);
  });
  const tail = add(new T.SphereGeometry(0.08, 8, 6), fu, 0, 1.12, -1.02, b);
  const legs = [
    [-0.3, 0.5],
    [0.3, -0.55],
    [0.3, 0.5],
    [-0.3, -0.55],
  ].map(([x, z]) => legPivot2(b, x, 0.9, z, 0.9, 0.15, fu, nk));
  g.userData = { legs, head: hg, tail, quad: 1 };
  return shadowed(g);
}

/* an emperor-style penguin: black back, white front, a yellow blush at the neck, an orange stripe on the beak, flippers that flap as it waddles */
function penguinMesh() {
  const g = new T.Group(),
    b = new T.Group();
  g.add(b);
  const bk = std('#1d2229', { roughness: 0.5 }),
    wh = std('#f4f4f2', { roughness: 0.6 }),
    ye = std('#f2b440', { roughness: 0.6 }),
    or = std('#e8742a', { roughness: 0.5 });
  add(new T.SphereGeometry(0.36, 20, 16), bk, 0, 0.62, -0.03, b).scale.set(0.9, 1.55, 0.85);
  add(new T.SphereGeometry(0.33, 20, 16), wh, 0, 0.6, 0.07, b).scale.set(0.82, 1.45, 0.75);
  const hd = new T.Group();
  hd.position.set(0, 1.18, 0.02);
  b.add(hd);
  add(new T.SphereGeometry(0.2, 16, 12), bk, 0, 0, 0, hd);
  [-1, 1].forEach(q => {
    add(new T.SphereGeometry(0.07, 10, 8), ye, q * 0.15, -0.06, 0.06, hd).scale.set(0.6, 1.4, 0.6);
    add(new T.SphereGeometry(0.025, 8, 6), basic('#0a0a0a'), q * 0.08, 0.04, 0.16, hd);
  });
  const bk2 = add(new T.ConeGeometry(0.045, 0.26, 10), bk, 0, -0.03, 0.26, hd);
  bk2.rotation.x = Math.PI / 2 + 0.15;
  add(new T.BoxGeometry(0.03, 0.02, 0.12), or, 0, -0.055, 0.24, hd);
  const fl = [-1, 1].map(q => {
    const p = new T.Group();
    p.position.set(q * 0.31, 0.82, 0);
    b.add(p);
    const w = add(new T.SphereGeometry(0.12, 10, 8), bk, 0, -0.22, 0, p);
    w.scale.set(0.25, 1.6, 0.7);
    return p;
  });
  [-1, 1].forEach(q => {
    const ft = add(new T.SphereGeometry(0.08, 10, 8), or, q * 0.12, 0.04, 0.12, b);
    ft.scale.set(0.9, 0.35, 1.5);
  });
  g.userData = { hd, fl, peng: 1 };
  return shadowed(g);
}

/* a shore crab: wide shell, eye stalks, two big claws and four walking legs on each side */
function crabMesh() {
  const g = new T.Group(),
    b = new T.Group();
  g.add(b);
  const sh = std('#c8442c', { roughness: 0.45 }),
    dk = std('#8e2a1a', { roughness: 0.5 }),
    lt = std('#f0b59a', { roughness: 0.6 });
  add(new T.SphereGeometry(0.32, 18, 12), sh, 0, 0.22, 0, b).scale.set(1.25, 0.45, 0.95);
  add(new T.SphereGeometry(0.3, 16, 10), lt, 0, 0.17, 0, b).scale.set(1.15, 0.3, 0.85);
  [-1, 1].forEach(q => {
    add(new T.CylinderGeometry(0.015, 0.015, 0.12, 6), dk, q * 0.08, 0.34, 0.22, b);
    add(new T.SphereGeometry(0.03, 8, 6), basic('#0b0b0b'), q * 0.08, 0.41, 0.22, b);
    const cl = new T.Group();
    cl.position.set(q * 0.32, 0.22, 0.22);
    b.add(cl);
    add(new T.CylinderGeometry(0.04, 0.05, 0.26, 8), sh, q * 0.08, 0, 0.08, cl).rotation.z = q * 1.1;
    const pin = add(new T.SphereGeometry(0.09, 10, 8), sh, q * 0.18, 0.04, 0.2, cl);
    pin.scale.set(0.8, 0.55, 1.3);
    add(new T.ConeGeometry(0.03, 0.14, 6), dk, q * 0.15, 0.03, 0.32, cl).rotation.x = Math.PI / 2;
    for (let k = 0; k < 4; k++) {
      const lg = new T.Group();
      lg.position.set(q * 0.34, 0.2, 0.08 - k * 0.1);
      b.add(lg);
      const u = add(new T.CylinderGeometry(0.02, 0.018, 0.22, 6), sh, q * 0.1, 0.03, 0, lg);
      u.rotation.z = q * 1.2;
      const l2 = add(new T.CylinderGeometry(0.016, 0.01, 0.2, 6), dk, q * 0.22, -0.07, 0, lg);
      l2.rotation.z = q * 0.35;
      lg.userData.k = k;
      (g.userData.cl = g.userData.cl || []).push(lg);
    }
  });
  g.userData.crab = 1;
  return shadowed(g);
}

export function buildAnimals() {
  const defs = [
    [0, 'duck', 1, 'a-duck'],
    [1, 'duck', 1, 'a-duck'],
    [6, 'duck', 1, 'a-duck'],
    [0, 'rabbit', 3, 'a-rabbit'],
    [1, 'rabbit', 2, 'a-rabbit'],
    [7, 'rabbit', 2, 'a-rabbit'],
    [0, 'sheep', 7, 'a-sheep'],
    [1, 'deer', 3, 'a-deer'],
    [2, 'crab', 5, 'a-crab'],
    [3, 'turtle', 3, 'a-turtle'],
    [4, 'bear', 3, 'a-bear'],
    [5, 'penguin', 5, 'a-penguin'],
    [6, 'bigdino', 2, 'a-bigdino'],
    [6, 'raptor', 3, 'a-raptor'],
    [7, 'unicorn', 2, 'a-unicorn'],
    [8, 'buffalo', 3, 'a-buffalo'],
    [8, 'duck', 1, 'a-duck'],
    [9, 'orangutan', 3, 'a-orangutan'],
    [10, 'camel', 4, 'a-camel'],
    [11, 'alien', 5, 'a-alien'],
  ];
  defs.forEach(([zi, kind, n, stk]) => {
    const flock = kind === 'sheep' ? { x: 0, z: 0, t: 0, zi } : null;
    if (flock) flockMove(flock, true);
    for (let k = 0; k < n; k++) {
      let m,
        sc = 1,
        big = 0;
      if (kind === 'duck') m = duckMesh();
      else if (kind === 'rabbit') m = rabbitMesh(['#c8a27c', '#f4f0ea', '#8d7a6a'][k % 3]);
      else if (kind === 'sheep') m = sheepMesh();
      else if (kind === 'deer') {
        m = deerMesh();
        m.userData.antler(k % 2 === 0);
      } else if (kind === 'bigdino') {
        m = bigDinoMesh();
        big = 2.4;
      } else if (kind === 'unicorn') m = unicornMesh();
      else if (kind === 'bear') m = bearMesh();
      else if (kind === 'penguin') {
        m = penguinMesh();
        sc = 1.15;
      } else if (kind === 'crab') {
        m = crabMesh();
        sc = 1.4;
      } else if (kind === 'turtle') {
        m = turtleMesh();
        sc = 1.2;
      } else if (FAR_KINDS.includes(kind)) {
        m = farAnimal(kind, k);
      } else {
        m = babyMesh(kind === 'raptor' ? 'dino' : kind);
        sc = kind === 'raptor' ? 2.3 : 1.7;
      }
      m.scale.multiplyScalar(sc);
      const water = kind === 'turtle' || kind === 'duck',
        wr = kind === 'duck' ? [5.5, 11] : [5, 16],
        Z = ZONES[zi];
      let p;
      if (flock) {
        const a = SR() * TAU,
          d = SR() * 4;
        p = [flock.x + Math.cos(a) * d, flock.z + Math.sin(a) * d];
      } else
        for (let g = 0; g < 80; g++) {
          const a = SR() * TAU,
            d = water ? srand(Z.r + wr[0], Z.r + wr[1]) : srand(3, Z.r - 4);
          p = [Z.c[0] + Math.cos(a) * d, Z.c[1] + Math.sin(a) * d];
          if (water || terrainH(p[0], p[1]) > -0.02) break;
        }
      scene.add(m);
      const A = {
        kind,
        stk,
        zi,
        m,
        x: p[0],
        z: p[1],
        y: water ? Y_W - 0.25 : 0,
        tx: p[0],
        tz: p[1],
        wait: rand(0, 3),
        sp:
          kind === 'bigdino' ? 1.1 : kind === 'crab' ? 1.6 : kind === 'raptor' ? 3 : kind === 'rabbit' ? 2.6 : kind === 'duck' ? 0.9 : 1.3,
        water,
        wr,
        big,
        face: rand(0, TAU),
        ph: rand(0, 6),
        id: stk + k,
        flock,
        v: 0,
        gait: 0,
        graze: 0,
        baaT: rand(4, 12),
      };
      if (kind === 'duck') {
        const fa = SR() * TAU;
        A.kids = [0, 1, 2, 3].map(i => {
          const d = duckMesh(true),
            x = A.x - Math.sin(fa) * (0.85 + i * 0.55),
            z = A.z - Math.cos(fa) * (0.85 + i * 0.55);
          scene.add(d);
          d.position.set(x, Y_W, z);
          return { m: d, x, z };
        });
      }
      m.position.set(A.x, A.y, A.z);
      W.animals.push(A);
    }
  });
}

function landSpot(Z, d0, d1) {
  for (let g = 0; g < 30; g++) {
    const a = rand(0, TAU),
      d = rand(d0, d1),
      x = Z.c[0] + Math.cos(a) * d,
      z = Z.c[1] + Math.sin(a) * d;
    if (terrainH(x, z) > -0.02 && !W.col.some(c => c.r > 2 && Math.hypot(c.x - x, c.z - z) < c.r + 2) && pathDist(x, z, 3) > 2)
      return [x, z];
  }
  return null;
}

/* the flock drifts slowly across its meadow; each sheep picks a spot near it */
function flockMove(F, first) {
  const Z = ZONES[F.zi],
    p = landSpot(Z, first ? 6 : 4, Z.r - 7) || [Z.c[0] + 5, Z.c[1] + 5];
  F.x = p[0];
  F.z = p[1];
  F.t = rand(14, 24);
}

function animalTarget(A) {
  const Z = ZONES[A.zi];
  if (A.flock) {
    for (let g = 0; g < 12; g++) {
      const a = rand(0, TAU),
        d = rand(0.8, 4.2),
        x = A.flock.x + Math.cos(a) * d,
        z = A.flock.z + Math.sin(a) * d;
      if (terrainH(x, z) > -0.02 && !W.col.some(c => Math.hypot(c.x - x, c.z - z) < c.r + 0.8)) {
        A.tx = x;
        A.tz = z;
        return;
      }
    }
    return;
  }
  const ac = Math.atan2(A.z - Z.c[1], A.x - Z.c[0]);
  /* swimmers move along the shore in short hops, so they never cut across the beach */
  for (let g = 0; g < 20; g++) {
    const a = A.water ? ac + rand(-0.5, 0.5) : rand(0, TAU),
      d = A.water ? rand(Z.r + (A.wr || [5, 16])[0], Z.r + (A.wr || [5, 16])[1]) : rand(2, Z.r - 3.5),
      x = Z.c[0] + Math.cos(a) * d,
      z = Z.c[1] + Math.sin(a) * d;
    if (A.water || (terrainH(x, z) > -0.02 && !W.col.some(c => c.r > 2 && Math.hypot(c.x - x, c.z - z) < c.r + 2))) {
      A.tx = x;
      A.tz = z;
      return;
    }
  }
}

export function updAnimals(dt) {
  if (!PL) return;
  const flocks = new Set();
  W.animals.forEach(A => {
    const dp = Math.hypot(A.x - PL.x, A.z - PL.z);
    if (dp > 110) {
      return;
    }
    if (A.flock) flocks.add(A.flock);
    const dx = A.tx - A.x,
      dz = A.tz - A.z,
      d = Math.hypot(dx, dz),
      m = A.m,
      ud = m.userData;
    let moving = false;
    /* shy animals bolt when the child rushes at them, then settle down again */
    const psp = Math.hypot(PL.vx || 0, PL.vz || 0) + Math.abs(PL.vs || 0);
    if ((A.kind === 'deer' || A.kind === 'rabbit' || A.kind === 'sheep') && dp < (A.kind === 'sheep' ? 4 : 6.5) && psp > 4.5 && !A.flee) {
      const a = Math.atan2(A.x - PL.x, A.z - PL.z),
        Z = ZONES[A.zi],
        fd = A.kind === 'sheep' ? 4 : 8;
      let tx = A.x + Math.sin(a) * fd,
        tz = A.z + Math.cos(a) * fd;
      const dz0 = Math.hypot(tx - Z.c[0], tz - Z.c[1]);
      if (dz0 > Z.r - 3) {
        tx = Z.c[0] + ((tx - Z.c[0]) * (Z.r - 3)) / dz0;
        tz = Z.c[1] + ((tz - Z.c[1]) * (Z.r - 3)) / dz0;
      }
      A.tx = tx;
      A.tz = tz;
      A.flee = 2.5;
      A.wait = 0;
      A.graze = 0;
    }
    if (A.flee > 0) A.flee -= dt;
    if (dp < 3.2 && !A.big && !(A.flee > 0)) {
      A.face = Math.atan2(PL.x - A.x, PL.z - A.z);
      A.v = 0;
    } else if (A.wait > 0) {
      A.wait -= dt;
      A.v = 0;
    } else if (d < 0.3) {
      A.wait = rand(1.5, 5);
      A.graze = ud.head && Math.random() < 0.75 ? 1 : 0;
      animalTarget(A);
    } else {
      A.face = A.kind === 'crab' ? Math.atan2(dz, -dx) : Math.atan2(dx, dz);
      /* four-legged animals turn first, then walk off, speeding up and slowing down gently */
      const turnLeft = ud.quad ? Math.abs(angDiff(A.face, m.rotation.y)) : 0;
      const want = (turnLeft > 0.7 ? 0 : A.sp * (d < 1.2 ? 0.55 : 1)) * (A.flee > 0 ? (A.kind === 'sheep' ? 2 : 3.2) : 1);
      A.v += (want - A.v) * Math.min(1, dt * (ud.quad ? 2.5 : 8));
      A.turn = turnLeft;
      if (!ud.hop) {
        const s = Math.min(d, A.v * dt);
        A.x += (dx / d) * s;
        A.z += (dz / d) * s;
      }
      moving = A.v > 0.15 || (turnLeft > 0.25 && !!ud.quad);
      A.graze = 0;
    }
    m.position.x = A.x;
    m.position.z = A.z;
    m.rotation.y += angDiff(A.face, m.rotation.y) * Math.min(1, dt * (ud.quad ? 2.6 : 5));
    const b = m.children[0];
    if (A.kind === 'duck') {
      m.position.y = Y_W - 0.02 + Math.sin(TIME * 2.2 + A.ph) * 0.025;
      b.rotation.z = moving ? Math.sin(TIME * 7 + A.ph) * 0.08 : 0;
      ud.hd.rotation.x = Math.sin(TIME * 1.7 + A.ph) * 0.15;
      ud.hd.rotation.y = Math.sin(TIME * 0.6 + A.ph) * 0.4;
      /* the ducklings paddle along behind in a line */
      /* each duckling keeps a small gap behind the one in front, so the line stays even when mum stops */
      let lx = A.x,
        lz = A.z,
        gap = 0.85;
      A.kids.forEach((k, i) => {
        const dx = lx - k.x,
          dz = lz - k.z,
          d2 = Math.hypot(dx, dz) || 1e-3;
        if (d2 > gap) {
          const tx = lx - (dx / d2) * gap,
            tz = lz - (dz / d2) * gap;
          k.x += (tx - k.x) * Math.min(1, dt * 5);
          k.z += (tz - k.z) * Math.min(1, dt * 5);
        }
        k.m.rotation.y += angDiff(Math.atan2(dx, dz), k.m.rotation.y) * Math.min(1, dt * 4);
        k.m.position.set(k.x, Y_W + Math.sin(TIME * 3 + i) * 0.02, k.z);
        k.m.visible = m.visible;
        lx = k.x;
        lz = k.z;
        gap = 0.55;
      });
    } else if (ud.hop) {
      /* a real hop: crouch, push off with the big back feet, fly in an arc with ears streaming back, land front paws first, pause */
      if (moving || A.hp > 0) {
        const dur = A.flee > 0 ? 0.42 : 0.62;
        A.hp = (A.hp || 0) + dt / dur;
        if (A.hp >= 1) {
          A.hp = moving ? A.hp - 1 : 0;
        }
      }
      const h = A.hp || 0,
        air = h > 0.18 && h < 0.7,
        ta = (h - 0.18) / 0.52;
      if (air && d > 0.05) {
        const step = ((A.flee > 0 ? 1.9 : 1.1) / (0.52 * (A.flee > 0 ? 0.42 : 0.62))) * dt,
          s2 = Math.min(d, step);
        A.x += (dx / d) * s2;
        A.z += (dz / d) * s2;
      }
      const crouch = h < 0.18 ? Math.sin((h / 0.18) * Math.PI) : h > 0.7 && h < 0.86 ? Math.sin(((h - 0.7) / 0.16) * Math.PI) : 0;
      b.position.y = air ? Math.sin(ta * Math.PI) * (A.flee > 0 ? 0.5 : 0.36) : 0;
      b.scale.set(1 + crouch * 0.08, 1 - crouch * 0.16 + (air ? 0.05 : 0), 1 + (air ? 0.12 * Math.sin(ta * Math.PI) : 0) - crouch * 0.04);
      b.rotation.x = air ? -0.35 + ta * 0.7 : h < 0.18 ? 0.12 * crouch : h < 0.86 ? -0.1 * crouch : 0;
      ud.hind.forEach(l => {
        l.rotation.x = air ? (ta < 0.5 ? 1.0 * Math.sin(ta * Math.PI + 0.2) : 0.25 * (1 - ta)) : -crouch * 0.3;
      });
      ud.front.forEach(l => {
        l.rotation.x = air ? (ta > 0.5 ? -0.9 * (ta - 0.5) * 2 : 0.35) : 0;
      });
      ud.ears.forEach((e, i) => {
        e.rotation.x = air
          ? -0.65
          : h > 0.7 && h < 0.86
            ? 0.25 * crouch
            : Math.sin(TIME * 2 + i + A.ph) * 0.08 + (A.ear > 0 && i === A.earI ? -0.4 : 0);
      });
      /* at rest: nose twitches, an ear flicks, now and then it sits up to look around */
      if (!moving && !(A.hp > 0)) {
        A.sitT = (A.sitT || rand(3, 8)) - dt;
        if (A.sitT < -1.6) A.sitT = rand(4, 9);
        const up = A.sitT < 0 ? Math.sin(Math.min(1, -A.sitT / 1.6) * Math.PI) : 0;
        b.rotation.x = -up * 0.7;
        b.position.y = up * 0.12;
        ud.hd.scale.setScalar(1 + Math.max(0, Math.sin(TIME * 14 + A.ph)) * 0.025);
        ud.hd.rotation.y = Math.sin(TIME * 0.9 + A.ph) * 0.35;
        A.ear = (A.ear || 0) - dt;
        if (A.ear < -rand(2, 5)) {
          A.ear = 0.25;
          A.earI = Math.random() < 0.5 ? 0 : 1;
        }
      } else ud.hd.rotation.y = 0;
    } else if (A.water) {
      m.position.y = Y_W - 0.25 + Math.sin(TIME * 1.5 + A.ph) * 0.06;
      if (ud.fl) {
        const st = Math.sin(TIME * 1.8 + A.ph);
        ud.fl.forEach((f, i) => {
          f.rotation.z = (i % 2 ? -1 : 1) * (i < 2 ? st * 0.45 : -st * 0.2);
        });
      }
    } else if (ud.quad) {
      /* four-beat walk that blends into a trot (diagonal pairs) and a bounding run; each foot spends longer on the ground than in the air, and knees fold as the foot swings forward */
      const sp2 = Math.max(A.v, A.turn > 0.25 ? 0.6 : 0),
        run = clamp((A.v - A.sp * 0.9) / (A.sp * 1.4), 0, 1),
        trot = clamp((A.v - A.sp * 0.55) / (A.sp * 0.6), 0, 1);
      A.gait += dt * ((sp2 * (A.kind === 'sheep' ? 2.1 : 1.5)) / Math.max(0.6, A.sp * 0.6)) * (1 + run * 0.6);
      const walkPh = [0.25, 0.5, 0.75, 0],
        trotPh = [0, 0, 0.5, 0.5],
        amp = moving ? Math.min(0.55, 0.22 + sp2 * 0.12 + run * 0.15) : 0;
      ud.legs.forEach((l, i) => {
        let ph = (((A.gait / TAU + walkPh[i] * (1 - trot) + trotPh[i] * trot) % 1) + 1) % 1;
        const st = 0.62 - run * 0.17,
          sw = ph > st,
          u2 = sw ? (ph - st) / (1 - st) : ph / st;
        const tg = moving ? -(sw ? (-1 + 2 * (0.5 - 0.5 * Math.cos(u2 * Math.PI))) * amp : (1 - 2 * u2) * amp) : 0;
        l.rotation.x += (tg - l.rotation.x) * Math.min(1, dt * 18);
        if (l.userData.knee) {
          const kf = sw ? Math.sin(u2 * Math.PI) * (0.7 + run * 0.5) * (moving ? 1 : 0) : 0,
            front = i === 0 || i === 2;
          const kt = front ? kf : kf * 0.6;
          l.userData.knee.rotation.x += (kt - l.userData.knee.rotation.x) * Math.min(1, dt * 18);
        }
      });
      const bob = moving ? Math.abs(Math.sin(A.gait * 2)) * (0.025 + run * 0.12) : Math.sin(TIME * 1.6 + A.ph) * 0.006;
      b.position.y += (bob - b.position.y) * Math.min(1, dt * 12);
      b.rotation.z = moving ? Math.sin(A.gait) * 0.025 : 0;
      b.rotation.x = moving ? Math.sin(A.gait * 2) * 0.02 * (1 + run * 3) : 0;
      if (ud.head) {
        const look = !moving && !A.graze ? Math.sin(TIME * 0.5 + A.ph) * 0.25 : 0;
        const hx = A.graze
          ? 0.85 + Math.sin(TIME * 2.6 + A.ph) * 0.1
          : moving
            ? -Math.sin(A.gait * 2) * 0.05 - run * 0.2
            : Math.sin(TIME * 0.8 + A.ph) * 0.05;
        ud.head.rotation.x += (hx - ud.head.rotation.x) * Math.min(1, dt * 3);
        ud.head.rotation.y += (look - ud.head.rotation.y) * Math.min(1, dt * 1.5);
      }
      if (ud.tail) {
        ud.tail.position.x = Math.sin(TIME * (moving ? 9 : 2.5) + A.ph) * 0.05;
        ud.tail.rotation.x = A.flee > 0 ? -0.8 : 0;
      }
    } else if (ud.peng) {
      const w = moving ? Math.sin(TIME * 7 + A.ph) : 0;
      b.rotation.z = w * 0.14;
      b.position.y = moving ? Math.abs(w) * 0.04 : 0;
      ud.fl.forEach((f, i) => {
        f.rotation.z =
          (i ? 1 : -1) * (moving ? 0.25 + Math.abs(Math.sin(TIME * 7 + A.ph)) * 0.25 : 0.12 + Math.sin(TIME * 1.5 + A.ph) * 0.05);
      });
      ud.hd.rotation.y = moving ? 0 : Math.sin(TIME * 0.7 + A.ph) * 0.5;
      m.position.y = 0;
    } else if (ud.crab) {
      (ud.cl || []).forEach(l => {
        l.rotation.x = moving ? Math.sin(TIME * 16 + l.userData.k * 1.6) * 0.35 : 0;
        l.rotation.y = moving ? Math.cos(TIME * 16 + l.userData.k * 1.6) * 0.15 : 0;
      });
      b.position.y = moving ? Math.abs(Math.sin(TIME * 16)) * 0.015 : 0;
    } else if (A.big) {
      b.position.y = moving ? Math.abs(Math.sin(TIME * 2 + A.ph)) * 0.08 : 0;
      (ud.legs || []).forEach((l, i) => {
        l.rotation.x = moving ? Math.sin(TIME * 2 + (i * Math.PI) / 2) * 0.25 : 0;
      });
    } else {
      b.position.y = moving
        ? Math.abs(Math.sin(TIME * (A.kind === 'raptor' ? 12 : 7) + A.ph)) * 0.12
        : Math.abs(Math.sin(TIME * 1.2 + A.ph)) * 0.02;
    }
    if (A.kind === 'sheep' && dp < 14) {
      A.baaT -= dt;
      if (A.baaT <= 0) {
        A.baaT = rand(7, 16);
        sfx('baa', clamp(1.3 - dp / 14, 0.2, 1));
      }
    }
    if (dp < 3.6) helloAnimal(A);
  });
  flocks.forEach(F => {
    F.t -= dt;
    if (F.t <= 0) flockMove(F);
  });
}

export function init() {
  wool3 = (() => {
    let g = null;
    return () =>
      g ||
      (g = (() => {
        const geo = new T.IcosahedronGeometry(1, 2),
          p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i),
            y = p.getY(i),
            z = p.getZ(i),
            n = 1 + 0.09 * Math.sin(x * 9 + y * 7) * Math.cos(z * 8 - y * 5) + 0.05 * Math.sin(x * 21 + z * 17);
          p.setXYZ(i, x * n, y * n, z * n);
        }
        geo.computeVertexNormals();
        return geo;
      })());
  })();
}
