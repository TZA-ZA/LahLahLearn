import { TAU, pick, rand, ri, srand } from '../core/helpers.js';
import { buildBoats, buildLighthouse, lilyPads, underwaterLife } from './boats.js';
import { decorMesh } from './garden.js';
import { buildCastle, buildCupcakes, buildHut, buildIgloo, buildShip, buildVolcano } from './landmarks.js';
import { farLandmarks } from '../far/landmarks';
import { farPlants } from '../far/plants';
import { T, W, add, aoGeo, basic, blobTex, canvasTex, inst, lam, scene, shadowed, starShape, std, swayMat } from '../three/core.js';
import { collider, reserve, scatter } from '../three/paths.js';
import { terrainH } from '../world/zones.js';

/* ================= zone decorations ================= */
export function swayMatL(m, amt) {
  swayMat(m, amt);
  const ob = m.onBeforeCompile;
  m.onBeforeCompile = sh => {
    ob(sh);
    sh.vertexShader = sh.vertexShader.replace('float swH = max( position.y, 0.0 );', 'float swH = max( mvPosition.y - uBase, 0.0 );');
    sh.uniforms.uBase = { value: 0 };
    sh.vertexShader = 'uniform float uBase;\n' + sh.vertexShader;
  };
  m.customProgramCacheKey = () => 'swayW';
  return m;
}

function treesRound(list, cols, crystal) {
  list.forEach(p => {
    reserve(p[0], p[1], 1.3);
    collider(p[0], p[1], 0.65);
  });
  const rs = list.map(() => srand(0.85, 1.25));
  list.forEach((p, i) => W.blobs.push([p[0], p[1], 1.7 * rs[i]]));
  inst(new T.CylinderGeometry(0.18, 0.26, 1.4, 8), lam(crystal ? '#b8a6e8' : '#8a5a3a'), list, (o, p, i) => {
    o.position.set(p[0], 0.7 * rs[i], p[1]);
    o.scale.set(rs[i], rs[i], rs[i]);
  });
  if (crystal) {
    inst(new T.OctahedronGeometry(1.2, 0), std(0xffffff, { roughness: 0.15, metalness: 0.2, flatShading: true }), list, (o, p, i) => {
      o.position.set(p[0], 2.3 * rs[i], p[1]);
      o.scale.set(rs[i] * 0.9, rs[i] * 1.5, rs[i] * 0.9);
      o.rotation.y = i;
      return ['#d6c4ff', '#ffc4e8', '#c4e8ff', '#fff2b8'][i % 4];
    });
    return;
  }
  inst(aoGeo(new T.SphereGeometry(1.25, 20, 14), 0.55, 1.08), swayMatL(lam(0xffffff, { vertexColors: true }), 0.025), list, (o, p, i) => {
    o.position.set(p[0], 2.05 * rs[i], p[1]);
    o.scale.set(rs[i], rs[i] * 0.92, rs[i]);
    return cols[i % cols.length];
  });
  inst(aoGeo(new T.SphereGeometry(0.85, 16, 12), 0.62, 1.1), swayMatL(lam(0xffffff, { vertexColors: true }), 0.03), list, (o, p, i) => {
    const a = i * 2.1;
    o.position.set(p[0] + Math.cos(a) * 0.7 * rs[i], 2.6 * rs[i], p[1] + Math.sin(a) * 0.7 * rs[i]);
    o.scale.setScalar(rs[i]);
    return cols[(i + 1) % cols.length];
  });
  const ap = [];
  list.forEach((p, i) => {
    if (i % 3) return;
    for (let k = 0; k < 5; k++) {
      const a = k * 1.3 + i,
        h = srand(1.7, 2.6);
      ap.push([p[0] + Math.cos(a) * 1.12 * rs[i], h * rs[i], p[1] + Math.sin(a) * 1.12 * rs[i]]);
    }
  });
  inst(new T.SphereGeometry(0.15, 10, 8), std('#e8473f', { roughness: 0.35 }), ap, (o, p) => {
    o.position.set(p[0], p[1], p[2]);
  });
}

function treesPine(list, snowy) {
  list.forEach(p => {
    reserve(p[0], p[1], 1.1);
    collider(p[0], p[1], 0.55);
  });
  const ps = list.map(() => srand(0.9, 1.45)),
    pines = ['#3f9a6a', '#358c62', '#4aa874', '#2f7f5a'];
  list.forEach((p, i) => W.blobs.push([p[0], p[1], 1.5 * ps[i]]));
  inst(new T.CylinderGeometry(0.16, 0.22, 1.2, 8), lam('#7a4e32'), list, (o, p, i) => {
    o.position.set(p[0], 0.6 * ps[i], p[1]);
    o.scale.setScalar(ps[i]);
  });
  [
    [1.25, 1.5, 1.4],
    [0.98, 1.3, 2.25],
    [0.68, 1.1, 3.0],
  ].forEach(([r, h, y]) =>
    inst(aoGeo(new T.ConeGeometry(r, h, 14), 0.6, 1.08), swayMatL(lam(0xffffff, { vertexColors: true }), 0.018), list, (o, p, i) => {
      o.position.set(p[0], y * ps[i], p[1]);
      o.scale.setScalar(ps[i]);
      return pines[i % 4];
    }),
  );
  if (snowy)
    [
      [0.9, 0.55, 1.75],
      [0.7, 0.5, 2.55],
      [0.45, 0.45, 3.3],
    ].forEach(([r, h, y]) =>
      inst(new T.ConeGeometry(r, h, 14), lam('#ffffff'), list, (o, p, i) => {
        o.position.set(p[0], y * ps[i], p[1]);
        o.scale.setScalar(ps[i]);
      }),
    );
}

export function treesPalm(list, big) {
  list.forEach(p => {
    reserve(p[0], p[1], 1.1);
    collider(p[0], p[1], 0.5);
    W.blobs.push([p[0], p[1], 1.3]);
  });
  const lean = list.map(() => [srand(0, TAU), srand(0.15, 0.3)]),
    sc = big ? 1.35 : 1;
  const seg = [];
  list.forEach((p, i) => {
    for (let k = 0; k < 6; k++) {
      const h = k * 0.6 * sc,
        off = Math.pow(k / 6, 2) * lean[i][1] * 6 * sc;
      seg.push([p[0] + Math.cos(lean[i][0]) * off, h + 0.3, p[1] + Math.sin(lean[i][0]) * off, (1 - k * 0.08) * sc]);
    }
  });
  inst(new T.CylinderGeometry(0.2, 0.24, 0.62 * sc, 8), lam('#b98a5a'), seg, (o, p) => {
    o.position.set(p[0], p[1], p[2]);
    o.scale.set(p[3], 1, p[3]);
  });
  const lg = new T.SphereGeometry(1, 10, 6);
  lg.scale(0.36, 0.06, 1.5);
  lg.translate(0, 0, 1.35);
  const lv = [];
  list.forEach((p, i) => {
    const off = lean[i][1] * 6 * 0.7 * sc,
      tx = p[0] + Math.cos(lean[i][0]) * off,
      tz = p[1] + Math.sin(lean[i][0]) * off;
    for (let k = 0; k < 7; k++) lv.push([tx, 3.6 * sc, tz, (k * TAU) / 7 + i]);
  });
  inst(lg, swayMatL(lam(0xffffff), 0.03), lv, (o, p, i) => {
    o.position.set(p[0], p[1], p[2]);
    o.rotation.set(0.45, p[3], 0, 'YXZ');
    o.scale.setScalar(sc);
    return i % 2 ? '#4caf50' : '#66bb6a';
  });
  inst(
    new T.SphereGeometry(0.18, 8, 6),
    lam('#8d6e43'),
    list.map((p, i) => [
      p[0] + Math.cos(lean[i][0]) * lean[i][1] * 4.2 * sc,
      3.45 * sc,
      p[1] + Math.sin(lean[i][0]) * lean[i][1] * 4.2 * sc,
    ]),
    (o, p) => {
      o.position.set(p[0], p[1], p[2]);
    },
  );
}

export function flowers(zis) {
  const fl = [];
  zis.forEach(([zi, n]) =>
    scatter(zi, n, 0.3, 1.1).forEach(p => {
      const k = ri(2, 4);
      for (let q = 0; q < k; q++) fl.push([p[0] + rand(-0.45, 0.45), p[1] + rand(-0.45, 0.45)]);
    }),
  );
  const pal = ['#ff8fb8', '#ffd34d', '#ffffff', '#ff9a7a', '#c9a7ff', '#7fd6ff'],
    h = fl.map(() => rand(0.25, 0.5)),
    sg = new T.CylinderGeometry(0.018, 0.022, 1, 5);
  sg.translate(0, 0.5, 0);
  const st = inst(sg, swayMatL(lam('#5fb85a'), 0.22), fl, (o, p, i) => {
    o.position.set(p[0], 0, p[1]);
    o.scale.set(1, h[i], 1);
  });
  st.castShadow = false;
  const hd = inst(new T.SphereGeometry(0.13, 10, 8), swayMatL(lam(0xffffff), 0.22), fl, (o, p, i) => {
    o.position.set(p[0], h[i] + 0.04, p[1]);
    o.scale.set(1.2, 0.6, 1.2);
    return pal[i % pal.length];
  });
  hd.castShadow = false;
}

export function bushes(list, cols) {
  list.forEach(p => {
    collider(p[0], p[1], 0.6);
    W.blobs.push([p[0], p[1], 1.15]);
  });
  inst(aoGeo(new T.SphereGeometry(0.75, 16, 12), 0.5, 1.06), swayMatL(lam(0xffffff, { vertexColors: true }), 0.05), list, (o, p, i) => {
    o.position.set(p[0], 0.35, p[1]);
    o.scale.set(1, 0.75, 1);
    return cols[i % cols.length];
  });
}

export function rocks(list, cols, s) {
  list.forEach(p => {
    collider(p[0], p[1], 0.5 * (s || 1));
    W.blobs.push([p[0], p[1], 0.95 * (s || 1)]);
  });
  inst(
    aoGeo(new T.DodecahedronGeometry(0.55, 0), 0.55, 1.05),
    std(0xffffff, { flatShading: true, roughness: 0.95, vertexColors: true }),
    list,
    (o, p, i) => {
      o.position.set(p[0], 0.2, p[1]);
      o.rotation.set(rand(0, 3), rand(0, 3), 0);
      o.scale.set(s || 1, (s || 1) * 0.7, s || 1);
      return cols[i % cols.length];
    },
  );
}

export function buildLandmarks() {
  buildCastle();
  buildVolcano();
  buildIgloo();
  buildCupcakes();
  buildHut();
  farLandmarks();
}

export function buildDecor() {
  /* landmarks first so the small things keep clear of them */
  buildShip();
  buildLighthouse();
  buildBoats();
  /* Sunny Meadow */
  treesRound(scatter(0, 22, 1.3, 3.6), ['#5fbd86', '#52ad80', '#7fcf98', '#6cc58c']);
  bushes(scatter(0, 14, 0.8, 2.6), ['#6cc58c', '#7fd29a', '#5fba8c']);
  rocks(scatter(0, 8, 0.6, 3), ['#b8c2c7', '#cfd7db']);
  /* Whisper Woods */
  treesPine(scatter(1, 42, 1.1, 3));
  rocks(scatter(1, 7, 0.6, 3), ['#9aa3a8', '#b8c2c7']);
  const ms = scatter(1, 30, 0.3, 1.5);
  inst(new T.CylinderGeometry(0.08, 0.11, 0.32, 8), lam('#fff5e6'), ms, (o, p) => {
    o.position.set(p[0], 0.16, p[1]);
  });
  inst(new T.SphereGeometry(0.22, 12, 8, 0, TAU, 0, Math.PI / 2), lam(0xffffff), ms, (o, p, i) => {
    o.position.set(p[0], 0.3, p[1]);
    return ['#ef5350', '#ff8a65', '#ba68c8', '#ef5350'][i % 4];
  });
  scatter(1, 4, 1.2, 6).forEach(p => {
    const m = add(new T.CylinderGeometry(0.42, 0.42, 3, 12), std('#8d5a34', { roughness: 0.9 }), p[0], 0.42, p[1]);
    m.rotation.set(0, rand(0, TAU), Math.PI / 2, 'YXZ');
    m.castShadow = true;
    collider(p[0], p[1], 0.9);
    reserve(p[0], p[1], 1.6);
  });
  const fern = scatter(1, 30, 0.5, 1.6).concat(scatter(6, 36, 0.5, 1.6));
  const fg = new T.ConeGeometry(0.5, 0.9, 5, 1, true);
  fg.translate(0, 0.45, 0);
  inst(fg, swayMatL(lam(0xffffff, { side: T.DoubleSide }), 0.18), fern, (o, p, i) => {
    o.position.set(p[0], 0, p[1]);
    o.rotation.y = i;
    return ['#3f9a5a', '#4caf50', '#2e8b57'][i % 3];
  }).castShadow = false;
  /* Sparkle Beach */
  treesPalm(scatter(2, 14, 1.1, 3.6));
  treesPalm(scatter(3, 7, 1.1, 3.6));
  rocks(scatter(2, 8, 0.6, 2.6), ['#c9b8a0', '#d8cdb8']);
  const sf = scatter(2, 14, 0.4, 2.2).concat(scatter(3, 8, 0.4, 2.2));
  inst(new T.ExtrudeGeometry(starShape(0.42, 0.18), { depth: 0.08, bevelEnabled: false }), lam(0xffffff), sf, (o, p, i) => {
    o.position.set(p[0], 0.05, p[1]);
    o.rotation.set(-Math.PI / 2, 0, rand(0, TAU));
    return ['#ff8a65', '#ff6f91', '#ffb74d'][i % 3];
  }).castShadow = false;
  const sh = scatter(2, 18, 0.3, 1.6);
  inst(new T.ConeGeometry(0.22, 0.3, 8), lam(0xffffff), sh, (o, p, i) => {
    o.position.set(p[0], 0.08, p[1]);
    o.rotation.set(Math.PI / 2, 0, rand(0, TAU), 'YXZ');
    return ['#fff0e0', '#ffd6e0', '#ffe9c4'][i % 3];
  });
  scatter(2, 4, 1.4, 6).forEach(p => {
    const g = new T.Group();
    g.position.set(p[0], 0, p[1]);
    scene.add(g);
    add(new T.CylinderGeometry(0.06, 0.06, 2.6, 6), lam('#ffffff'), 0, 1.3, 0, g);
    const ut = canvasTex(128, 16, x => {
      for (let k = 0; k < 8; k++) {
        x.fillStyle = k % 2 ? '#ffffff' : pick(['#ff6b6b', '#4fc3f7', '#ffd23f']);
        x.fillRect(k * 16, 0, 16, 16);
      }
    });
    add(new T.ConeGeometry(1.6, 0.7, 16, 1, true), std(0xffffff, { map: ut, side: T.DoubleSide }), 0, 2.6, 0, g);
    const tw = add(new T.PlaneGeometry(1, 1.9), std(pick(['#ff9fc8', '#7cc8ff', '#ffd95a']), { side: T.DoubleSide }), 1.4, 0.03, 0.4, g);
    tw.rotation.x = -Math.PI / 2;
    shadowed(g);
    collider(p[0], p[1], 0.3);
    reserve(p[0], p[1], 2);
  });
  scatter(2, 4, 1.2, 5).forEach(p => {
    const g = new T.Group();
    g.position.set(p[0], 0, p[1]);
    g.rotation.y = rand(0, TAU);
    scene.add(g);
    const M = std('#f2d38a', { roughness: 0.95 });
    add(new T.CylinderGeometry(0.9, 1.05, 0.7, 10), M, 0, 0.35, 0, g);
    [
      [-0.6, -0.6],
      [0.6, -0.6],
      [-0.6, 0.6],
      [0.6, 0.6],
    ].forEach(([x, z]) => {
      add(new T.CylinderGeometry(0.24, 0.28, 1.3, 8), M, x, 0.65, z, g);
      add(new T.ConeGeometry(0.28, 0.4, 8), M, x, 1.5, z, g);
    });
    add(new T.CylinderGeometry(0.3, 0.34, 1.2, 8), M, 0, 1.1, 0, g);
    add(new T.PlaneGeometry(0.3, 0.2), std('#ff5a5a', { side: T.DoubleSide }), 0.15, 2.0, 0, g);
    add(new T.CylinderGeometry(0.015, 0.015, 0.5, 4), std('#888'), 0, 1.85, 0, g);
    shadowed(g);
    collider(p[0], p[1], 1);
    reserve(p[0], p[1], 1.6);
  });
  /* Candy Hills */
  const lp = scatter(4, 16, 1, 3.4);
  lp.forEach(p => {
    reserve(p[0], p[1], 1);
    collider(p[0], p[1], 0.35);
  });
  const sw = canvasTex(128, 128, x => {
    x.fillStyle = '#fff';
    x.fillRect(0, 0, 128, 128);
    x.lineWidth = 12;
    x.strokeStyle = '#d0d0d0';
    x.beginPath();
    for (let a = 0; a < 26; a += 0.1) {
      const r = a * 2.4;
      x.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
    }
    x.stroke();
  });
  inst(new T.CylinderGeometry(0.08, 0.08, 2.6, 8), lam('#ffffff'), lp, (o, p) => {
    o.position.set(p[0], 1.3, p[1]);
  });
  const lpa = lp.map(() => srand(0, TAU));
  inst(new T.CylinderGeometry(1, 1, 0.24, 32), [lam(0xffffff), lam(0xffffff, { map: sw }), lam(0xffffff, { map: sw })], lp, (o, p, i) => {
    o.position.set(p[0], 3.1, p[1]);
    o.rotation.set(Math.PI / 2, lpa[i], 0, 'YXZ');
    return ['#ff7eb6', '#7cc8ff', '#ffd95a', '#b39ddb', '#7bd389'][i % 5];
  });
  const gd = scatter(4, 24, 0.4, 1.8);
  inst(new T.SphereGeometry(0.38, 14, 10, 0, TAU, 0, Math.PI / 2), std(0xffffff, { roughness: 0.25 }), gd, (o, p, i) => {
    o.position.set(p[0], 0, p[1]);
    o.scale.set(1, 1.2, 1);
    return ['#ff5c8a', '#ffd84d', '#7bd389', '#6ec6ff', '#c792ea'][i % 5];
  });
  const cane = new T.CatmullRomCurve3([
    new T.Vector3(0, 0, 0),
    new T.Vector3(0, 1.6, 0),
    new T.Vector3(0, 2.3, 0),
    new T.Vector3(0.35, 2.75, 0),
    new T.Vector3(0.8, 2.6, 0),
    new T.Vector3(0.9, 2.2, 0),
  ]);
  const ct = canvasTex(64, 64, x => {
    x.fillStyle = '#fff';
    x.fillRect(0, 0, 64, 64);
    x.fillStyle = '#ef3b5c';
    for (let k = -64; k < 128; k += 22) {
      x.beginPath();
      x.moveTo(k, 0);
      x.lineTo(k + 11, 0);
      x.lineTo(k + 75, 64);
      x.lineTo(k + 64, 64);
      x.closePath();
      x.fill();
    }
  });
  ct.wrapS = ct.wrapT = T.RepeatWrapping;
  ct.repeat.set(8, 1);
  const cg = new T.TubeGeometry(cane, 40, 0.13, 10, false),
    cm = std(0xffffff, { map: ct, roughness: 0.3 });
  scatter(4, 9, 0.6, 3).forEach(p => {
    const m = add(cg, cm, p[0], 0, p[1]);
    m.rotation.y = rand(0, TAU);
    m.castShadow = true;
    reserve(p[0], p[1], 0.7);
    collider(p[0], p[1], 0.3);
  });
  /* Snowy Peaks */
  treesPine(scatter(5, 28, 1.1, 3.2), true);
  scatter(5, 5, 1, 5).forEach(p => {
    const m = decorMesh('d-snowman');
    m.position.set(p[0], 0, p[1]);
    m.rotation.y = rand(0, TAU);
    m.scale.setScalar(0.8);
    scene.add(m);
    collider(p[0], p[1], 0.7);
    reserve(p[0], p[1], 1.4);
  });
  const ic = scatter(5, 16, 0.6, 2.6);
  ic.forEach(p => collider(p[0], p[1], 0.45));
  inst(
    new T.OctahedronGeometry(0.6, 0),
    std(0xffffff, { roughness: 0.08, metalness: 0.15, flatShading: true, emissive: 0x203a5a, emissiveIntensity: 0.25 }),
    ic,
    (o, p, i) => {
      o.position.set(p[0], 0.55, p[1]);
      o.scale.set(0.7, 1.6, 0.7);
      o.rotation.set(rand(-0.2, 0.2), i, rand(-0.2, 0.2));
      return ['#cdeaff', '#e6f4ff', '#b8dcff'][i % 3];
    },
  );
  const mo = scatter(5, 8, 1.4, 5);
  mo.forEach(p => {
    collider(p[0], p[1], 1.2);
    reserve(p[0], p[1], 1.8);
  });
  inst(new T.SphereGeometry(1.5, 18, 12), lam('#ffffff'), mo, (o, p, i) => {
    o.position.set(p[0], 0, p[1]);
    o.scale.set(1, 0.55, 1);
  });
  /* Dino Jungle */
  treesPalm(scatter(6, 16, 1.2, 3.8), true);
  rocks(scatter(6, 11, 0.8, 3), ['#8d7f72', '#a39486'], 1.4);
  const lf = scatter(6, 19, 0.9, 2.8);
  const lfg = new T.SphereGeometry(1, 10, 6);
  lfg.scale(0.45, 0.06, 1.3);
  lfg.translate(0, 0, 1.1);
  const lvs = [];
  lf.forEach((p, i) => {
    for (let k = 0; k < 5; k++) lvs.push([p[0], p[1], (k * TAU) / 5 + i]);
  });
  inst(lfg, swayMatL(lam(0xffffff), 0.12), lvs, (o, p, i) => {
    o.position.set(p[0], 0.5, p[1]);
    o.rotation.set(-0.45, p[2], 0, 'YXZ');
    return i % 2 ? '#2e9d4f' : '#43b862';
  }).castShadow = false;
  /* Rainbow Castle */
  treesRound(scatter(7, 14, 1.3, 3.6), null, true);
  bushes(scatter(7, 11, 0.8, 2.6), ['#e0c8ff', '#ffd0ec', '#c8e4ff']);
  const cp = scatter(7, 10, 1, 4);
  inst(
    new T.SphereGeometry(0.9, 14, 10),
    lam('#ffffff'),
    cp.flatMap(p => [
      [p[0], p[1], 0],
      [p[0] + 0.8, p[1] + 0.3, 1],
      [p[0] - 0.6, p[1] + 0.5, 2],
    ]),
    (o, p) => {
      o.position.set(p[0], 0.3, p[1]);
      o.scale.set(1, 0.55, 1);
    },
  );
  farPlants();
  flowers([
    [0, 70],
    [1, 17],
    [6, 17],
    [7, 30],
    [8, 34],
    [9, 16],
  ]);
  underwaterLife();
  lilyPads();
  /* soft contact shadows under trees, rocks and bushes */
  const bl = W.blobs.filter(b => terrainH(b[0], b[1]) > -0.05),
    bg = new T.PlaneGeometry(1, 1);
  bg.rotateX(-Math.PI / 2);
  const bm = inst(
    bg,
    basic('#1e3a24', { map: blobTex(), transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    bl,
    (o, p) => {
      o.position.set(p[0], 0.03, p[1]);
      o.scale.set(p[2] * 2, 1, p[2] * 2);
    },
  );
  bm.castShadow = false;
  bm.receiveShadow = false;
  bm.renderOrder = 1;
}
