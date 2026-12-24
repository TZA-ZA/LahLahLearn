import { SR, TAU, rand } from '../core/helpers.js';
import { woodMat } from './path.js';
import { zoneSpot } from './platforms.js';
import { T, W, add, basic, canvasTex, glowTex, scene, shadowed, sprite, std } from '../three/core.js';
import { collider, reserve, scatter } from '../three/paths.js';
import { CASTLE_POS, ZONES, terrainH } from '../world/zones.js';

export function buildCastle() {
  const g = new T.Group();
  g.position.set(CASTLE_POS[0], 0, CASTLE_POS[1]);
  g.scale.setScalar(1.3);
  scene.add(g);
  const wall = std('#f3ecff', { roughness: 0.7 }),
    roofs = ['#ff8fb8', '#7cc8ff', '#ffd95a', '#7bd389'];
  add(new T.BoxGeometry(7, 4.6, 4.6), wall, 0, 2.3, 0, g);
  for (let k = 0; k < 7; k++) add(new T.BoxGeometry(0.6, 0.6, 0.6), wall, -3.2 + k * 1.07, 4.9, 2.1, g);
  [
    [-3.5, -2.3],
    [3.5, -2.3],
    [-3.5, 2.3],
    [3.5, 2.3],
  ].forEach(([x, z], k) => {
    add(new T.CylinderGeometry(1.05, 1.15, 6.4, 20), wall, x, 3.2, z, g);
    add(new T.ConeGeometry(1.4, 2.4, 20), std(roofs[k], { roughness: 0.4 }), x, 7.6, z, g);
    const f = add(new T.PlaneGeometry(0.9, 0.55), std(roofs[(k + 1) % 4], { side: T.DoubleSide }), x + 0.45, 9.25, z, g);
    add(new T.CylinderGeometry(0.03, 0.03, 1, 6), std('#ffffff'), x, 9, z, g);
    W.anims.push((dt, t) => {
      f.rotation.y = Math.sin(t * 3 + k) * 0.35;
    });
  });
  add(new T.CylinderGeometry(1.25, 1.25, 0.3, 20, 1, false, -Math.PI / 2, Math.PI), basic('#5b3f8c'), 0, 2.0, 2.32, g).rotation.set(
    -Math.PI / 2,
    0,
    0,
  );
  add(new T.BoxGeometry(2.5, 2.4, 0.1), basic('#5b3f8c'), 0, 1.2, 2.33, g);
  W.castleWin = [
    [-2, 3.2],
    [2, 3.2],
    [0, 3.6],
  ].map(([x, y]) => add(new T.BoxGeometry(0.6, 0.8, 0.1), std('#ffe58a', { emissive: 0xffc040, emissiveIntensity: 0.2 }), x, y, 2.33, g));
  add(new T.CylinderGeometry(1.6, 1.6, 7.5, 20), wall, 0, 3.75, -0.4, g);
  add(new T.ConeGeometry(2, 3, 20), std('#c792ea', { roughness: 0.4 }), 0, 9, -0.4, g);
  ['#ff6b6b', '#ffb347', '#ffe066', '#7bd389', '#6ec6ff', '#b39ddb'].forEach((c, k) =>
    add(new T.TorusGeometry(10 - k * 0.42, 0.22, 8, 48, Math.PI), std(c, { roughness: 0.5 }), 0, 0, -4.5, g),
  );
  shadowed(g, true, true);
  [
    [0, 0, 4.8],
    [-4.5, -3, 1.6],
    [4.5, -3, 1.6],
    [-4.5, 3, 1.6],
    [4.5, 3, 1.6],
  ].forEach(([x, z, r]) => collider(CASTLE_POS[0] + x, CASTLE_POS[1] + z, r));
  reserve(CASTLE_POS[0], CASTLE_POS[1], 8.5);
  W.castle = g;
}

export function buildVolcano() {
  const Z = ZONES[6],
    p = [Z.c[0] + Math.SQRT1_2 * (Z.r + 13), Z.c[1] - Math.SQRT1_2 * (Z.r + 13)];
  W.volcano = p;
  add(new T.CylinderGeometry(10.5, 12.5, 6, 24), std('#5a4a48', { roughness: 1, flatShading: true }), p[0], -4, p[1]);
  const geo = new T.CylinderGeometry(2.6, 9.2, 12, 22, 5, true),
    ps = geo.attributes.position;
  for (let v = 0; v < ps.count; v++) {
    const y = ps.getY(v);
    if (y > -5.9 && y < 5.9) {
      const f = 1 + (Math.random() - 0.5) * 0.12;
      ps.setX(v, ps.getX(v) * f);
      ps.setZ(v, ps.getZ(v) * f);
    }
  }
  geo.computeVertexNormals();
  const v = add(geo, std('#6d5a52', { roughness: 0.95, flatShading: true }), p[0], 5.6, p[1]);
  v.castShadow = true;
  v.receiveShadow = true;
  const lava = add(new T.CircleGeometry(2.55, 22), std('#ff7a2a', { emissive: 0xff5a00, emissiveIntensity: 0.9 }), p[0], 11.6, p[1]);
  lava.rotation.x = -Math.PI / 2;
  for (let k = 0; k < 4; k++) {
    const a = k * 1.7 + 0.4,
      s = add(
        new T.BoxGeometry(0.5, 6, 0.2),
        std('#ff8a3d', { emissive: 0xff5a00, emissiveIntensity: 0.8 }),
        p[0] + Math.cos(a) * 4.4,
        8.6,
        p[1] + Math.sin(a) * 4.4,
      );
    s.rotation.y = -a + Math.PI / 2;
    s.rotation.z = 0;
    s.rotation.x = 0;
    s.lookAt(p[0], 14, p[1]);
    s.rotateX(Math.PI / 2.6);
  }
  const gl = sprite(glowTex(255, 140, 60), 12, { blending: T.AdditiveBlending, opacity: 0.55 });
  gl.position.set(p[0], 12.5, p[1]);
  scene.add(gl);
  const smk = canvasTex(64, 64, x => {
      const g = x.createRadialGradient(32, 32, 2, 32, 32, 30);
      g.addColorStop(0, 'rgba(120,110,110,.75)');
      g.addColorStop(1, 'rgba(120,110,110,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
    }),
    puffs = [];
  for (let k = 0; k < 12; k++) {
    const s = sprite(smk, 3);
    s.material.opacity = 0;
    scene.add(s);
    puffs.push({ s, t: (k / 12) * 6 });
  }
  W.anims.push((dt, t) => {
    gl.material.opacity = 0.45 + Math.sin(t * 2) * 0.12;
    puffs.forEach(q => {
      q.t = (q.t + dt) % 6;
      const u = q.t / 6;
      q.s.position.set(p[0] + Math.sin(u * 4 + q.t) * 1.2, 12 + u * 14, p[1] + Math.cos(u * 3) * 1.2);
      const sc = 2.5 + u * 7;
      q.s.scale.set(sc, sc, 1);
      q.s.material.opacity = (1 - u) * 0.6;
    });
  });
  W.col.push({ x: p[0], z: p[1], r: 10, y0: -9, y1: 99 });
}

export function buildIgloo() {
  const p = zoneSpot(5, { clear: 3.2, pm: 4.5, d0: 6 });
  const g = new T.Group();
  g.position.set(p[0], 0, p[1]);
  g.rotation.y = SR() * TAU;
  scene.add(g);
  const it = canvasTex(128, 64, x => {
    x.fillStyle = '#f8fbff';
    x.fillRect(0, 0, 128, 64);
    x.strokeStyle = '#cfdcec';
    x.lineWidth = 2;
    for (let y = 0; y < 64; y += 12) {
      x.beginPath();
      x.moveTo(0, y);
      x.lineTo(128, y);
      x.stroke();
      for (let xx = ((y / 12) % 2) * 10; xx < 128; xx += 20) {
        x.beginPath();
        x.moveTo(xx, y);
        x.lineTo(xx, y + 12);
        x.stroke();
      }
    }
  });
  it.wrapS = T.RepeatWrapping;
  it.repeat.set(4, 2);
  add(new T.SphereGeometry(2.2, 24, 14, 0, TAU, 0, Math.PI / 2), std(0xffffff, { map: it, roughness: 0.6 }), 0, 0, 0, g);
  const tn = add(
    new T.CylinderGeometry(0.8, 0.8, 1.4, 16, 1, false, 0, Math.PI),
    std(0xffffff, { map: it, side: T.DoubleSide }),
    0,
    0,
    2.2,
    g,
  );
  tn.rotation.set(Math.PI / 2, 0, Math.PI / 2);
  add(new T.CircleGeometry(0.65, 16, 0, Math.PI), basic('#2a3a5a'), 0, 0.02, 2.88, g);
  shadowed(g, true, true);
  collider(p[0], p[1], 2.3);
  reserve(p[0], p[1], 3);
}

export function buildCupcakes() {
  scatter(4, 4, 1.8, 7).forEach((p, i) => {
    const g = new T.Group();
    g.position.set(p[0], 0, p[1]);
    g.rotation.y = rand(0, TAU);
    scene.add(g);
    add(new T.CylinderGeometry(1.5, 1.15, 1.7, 14), std(['#ffb3d1', '#b3e5ff', '#ffe3a3'][i % 3], { flatShading: true }), 0, 0.85, 0, g);
    const fr = add(
      new T.SphereGeometry(1.65, 20, 12, 0, TAU, 0, Math.PI / 2),
      std(['#fff3fa', '#ff8fc8', '#ffffff'][i % 3], { roughness: 0.35 }),
      0,
      1.68,
      0,
      g,
    );
    fr.scale.y = 0.85;
    add(new T.SphereGeometry(0.32, 14, 10), std('#e53950', { roughness: 0.2 }), 0, 3.15, 0, g);
    add(new T.BoxGeometry(0.6, 0.95, 0.08), std('#8d5a34'), 0, 0.5, 1.32, g);
    add(new T.BoxGeometry(0.42, 0.42, 0.08), std('#9fd8f0'), 0.7, 1.05, 1.2, g).rotation.y = 0.4;
    for (let k = 0; k < 9; k++) {
      const a = k * 0.7,
        s = add(
          new T.BoxGeometry(0.06, 0.18, 0.06),
          std(['#ff5a5a', '#ffd23f', '#7bd389', '#6ec6ff'][k % 4]),
          Math.cos(a) * 1.1,
          2.5 + Math.sin(k) * 0.2,
          Math.sin(a) * 1.1,
          g,
        );
      s.rotation.set(k, k * 2, 0);
    }
    shadowed(g, true, true);
    collider(p[0], p[1], 1.6);
    reserve(p[0], p[1], 2.4);
  });
}

export function buildHut() {
  const Z = ZONES[3],
    p = zoneSpot(3, { clear: 2.4, pm: 3.5, d0: Z.r - 6, d1: Z.r - 3 });
  const g = new T.Group();
  g.position.set(p[0], 0, p[1]);
  g.rotation.y = SR() * TAU;
  scene.add(g);
  const wm = woodMat(0);
  [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].forEach(([a, b]) => add(new T.CylinderGeometry(0.1, 0.1, 1.4, 6), wm, a * 1.2, 0.7, b * 1.2, g));
  add(new T.BoxGeometry(2.8, 0.15, 2.8), woodMat(1), 0, 1.4, 0, g);
  add(new T.BoxGeometry(2.2, 1.5, 2.2), std('#e8c99a'), 0, 2.2, 0, g);
  add(new T.ConeGeometry(2.3, 1.5, 8), std('#d9b46a', { roughness: 1 }), 0, 3.7, 0, g);
  add(new T.BoxGeometry(0.6, 0.9, 0.06), std('#5a3d1f'), 0, 1.9, 1.12, g);
  shadowed(g, true, true);
  collider(p[0], p[1], 1.8);
  reserve(p[0], p[1], 2.6);
}

export function buildShip() {
  const p = W.shipSpot;
  if (!p) return;
  const y = terrainH(p[0], p[1]),
    g = new T.Group();
  g.position.set(p[0] + 3, y, p[1]);
  g.rotation.set(0, SR() * TAU, 0.22);
  scene.add(g);
  const wd = std('#6b4a2c', { roughness: 0.9 });
  add(new T.BoxGeometry(5, 1.4, 2), wd, 0, 0.6, 0, g);
  const bw = add(new T.ConeGeometry(1, 1.8, 4), wd, 3.3, 0.6, 0, g);
  bw.rotation.z = -Math.PI / 2;
  bw.scale.z = 1.4;
  add(new T.BoxGeometry(5.2, 0.12, 2.1), std('#8d6e43'), 0, 1.3, 0, g);
  const ms = add(new T.CylinderGeometry(0.12, 0.14, 4, 8), wd, -0.4, 2.6, 0, g);
  ms.rotation.z = 0.5;
  const sl = add(new T.PlaneGeometry(1.6, 1.4), std('#e8e0cc', { side: T.DoubleSide, roughness: 1 }), -1.3, 3.4, 0, g);
  sl.rotation.set(0, Math.PI / 2, 0.5);
  shadowed(g, true, true);
  W.col.push({ x: p[0] + 3, z: p[1], r: 2.4, y0: y - 0.5, y1: y + 1.8 });
  W.ship = { x: p[0] + 3, y, z: p[1] };
}
