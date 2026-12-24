import { SR, TAU, rand } from '../core/helpers.js';
import { zoneSpot } from './platforms.js';
import { T, W, add, basic, canvasTex, inst, lam, scene, shadowed, std, swayMat } from '../three/core.js';
import { WSC, Y_W, ZONES, terrainH } from '../world/zones.js';

export function buildLighthouse() {
  const x = 62 * WSC,
    z = -100 * WSC,
    g = new T.Group();
  g.position.set(x, 0, z);
  scene.add(g);
  const rk = add(new T.DodecahedronGeometry(4, 1), std('#8f8a82', { roughness: 1, flatShading: true }), 0, -3.2, 0, g);
  rk.scale.set(1, 1.1, 1);
  const st = canvasTex(32, 128, c => {
    for (let k = 0; k < 4; k++) {
      c.fillStyle = k % 2 ? '#ffffff' : '#e53950';
      c.fillRect(0, k * 32, 32, 32);
    }
  });
  add(new T.CylinderGeometry(1.1, 1.5, 8, 18), std(0xffffff, { map: st, roughness: 0.5 }), 0, 4.6, 0, g);
  add(new T.CylinderGeometry(1.25, 1.25, 0.25, 18), std('#333'), 0, 8.7, 0, g);
  const lamp = add(new T.CylinderGeometry(0.9, 0.9, 1.2, 14), std('#fff6c0', { emissive: 0xffdd66, emissiveIntensity: 0.8 }), 0, 9.4, 0, g);
  add(new T.ConeGeometry(1.3, 1.2, 18), std('#e53950'), 0, 10.6, 0, g);
  const bt = canvasTex(128, 16, c => {
    const gr = c.createLinearGradient(0, 0, 128, 0);
    gr.addColorStop(0, 'rgba(255,240,180,.7)');
    gr.addColorStop(1, 'rgba(255,240,180,0)');
    c.fillStyle = gr;
    c.fillRect(0, 0, 128, 16);
  });
  const beam = add(
    new T.PlaneGeometry(40, 3),
    basic(0xffffff, { map: bt, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, opacity: 0.0 }),
    0,
    9.4,
    0,
    g,
  );
  beam.geometry.translate(20, 0, 0);
  W.lhBeam = beam;
  W.anims.push((dt, t) => {
    beam.rotation.y = t * 0.8;
  });
  shadowed(g, true, true);
  beam.castShadow = false;
  W.col.push({ x, z, r: 4.2, y0: -9, y1: 99 });
}

function boatMesh(col) {
  const g = new T.Group();
  const h = add(new T.CylinderGeometry(0.9, 0.9, 3.4, 14, 1, false, 0, Math.PI), std(col), 0, 0.15, 0, g);
  h.rotation.set(Math.PI / 2, 0, Math.PI);
  h.scale.set(1, 1, 0.6);
  add(new T.BoxGeometry(1.6, 0.1, 3.2), std('#e8d7b0'), 0, 0.2, 0, g);
  add(new T.CylinderGeometry(0.06, 0.07, 3.4, 6), std('#8d6e43'), 0, 1.9, 0.2, g);
  const sh = new T.Shape();
  sh.moveTo(0, 0);
  sh.lineTo(0, 2.8);
  sh.lineTo(1.6, 0);
  sh.closePath();
  const sl = add(new T.ShapeGeometry(sh), std('#ffffff', { side: T.DoubleSide }), 0, 0.5, 0.25, g);
  sl.rotation.y = -Math.PI / 2;
  return shadowed(g);
}

export function buildBoats() {
  [
    [-40, -60, 25, '#ff6b6b'],
    [90, -180, 30, '#4fc3f7'],
    [-70, -260, 25, '#ffd23f'],
  ]
    .map(([x, z, r, c]) => [x * WSC, z * WSC, r * WSC, c])
    .forEach(([cx, cz, r, col], i) => {
      const b = boatMesh(col);
      scene.add(b);
      const ph = i * 2;
      W.anims.push((dt, t) => {
        const a = t * 0.03 + ph;
        b.position.set(cx + Math.cos(a) * r, Y_W + 0.05 + Math.sin(t * 1.3 + i) * 0.06, cz + Math.sin(a) * r);
        b.rotation.y = -a;
        b.rotation.z = Math.sin(t * 1.1 + i) * 0.06;
      });
    });
}

/* lily pads with a few pink flowers in the shallow water by the green islands */
export function lilyPads() {
  const pads = [];
  [0, 1, 6].forEach(zi => {
    const Z = ZONES[zi];
    for (let k = 0; k < 14; k++) {
      const p = zoneSpot(zi, { water: 1, hmin: -1.5, hmax: -0.75, d0: Z.r + 1, d1: Z.r + 7, clear: 0.9 });
      pads.push([p[0], p[1], SR() * TAU, 0.7 + SR() * 0.6, k]);
    }
  });
  const g = new T.CircleGeometry(0.5, 16, 0.35, TAU - 0.7);
  g.rotateX(-Math.PI / 2);
  const pm = inst(g, lam(0xffffff, { side: T.DoubleSide }), pads, (o, p) => {
    o.position.set(p[0], Y_W + 0.03, p[1]);
    o.rotation.y = p[2];
    o.scale.setScalar(p[3]);
    return p[4] % 3 ? '#5aa85a' : '#6dbb63';
  });
  pm.castShadow = false;
  pm.renderOrder = 0;
  const fl = pads.filter(p => p[4] % 3 === 0),
    fm = inst(new T.ConeGeometry(0.16, 0.22, 7, 1, true), lam(0xffffff, { side: T.DoubleSide }), fl, (o, p) => {
      o.position.set(p[0] + 0.08, Y_W + 0.14, p[1]);
      o.rotation.x = Math.PI;
      return p[4] % 2 ? '#ff9fc8' : '#ffffff';
    });
  fm.castShadow = false;
  inst(new T.SphereGeometry(0.05, 6, 5), lam('#ffd23f'), fl, (o, p) => {
    o.position.set(p[0] + 0.08, Y_W + 0.12, p[1]);
  }).castShadow = false;
}

export function underwaterLife() {
  const L3 = ZONES[3].r,
    B2 = ZONES[2].r,
    spots = [];
  for (let k = 0; k < 96; k++) {
    const p = zoneSpot(3, { water: 1, hmin: -2.7, hmax: -1.0, d0: L3 + 1, d1: L3 + 30, clear: 0.6 });
    spots.push(p);
  }
  for (let k = 0; k < 26; k++) spots.push(zoneSpot(2, { water: 1, hmin: -3.6, hmax: -1.2, d0: B2 + 2, d1: B2 + 16, clear: 0.6 }));
  const h = p => terrainH(p[0], p[1]),
    cols = ['#ff7a8a', '#ffb347', '#c792ea', '#ff6fae', '#7fd3c8', '#ffd23f', '#ff8a65'];
  const br = spots.filter((_, i) => i % 3 === 0),
    bn = spots.filter((_, i) => i % 3 === 1),
    fn = spots.filter((_, i) => i % 3 === 2);
  const bg = new T.ConeGeometry(0.12, 1, 6);
  bg.translate(0, 0.5, 0);
  const brs = [];
  br.forEach((p, i) => {
    for (let k = 0; k < 5; k++) brs.push([p[0] + rand(-0.3, 0.3), h(p), p[1] + rand(-0.3, 0.3), i]);
  });
  inst(bg, lam(0xffffff), brs, (o, p, i) => {
    o.position.set(p[0], p[1], p[2]);
    o.rotation.set(rand(-0.5, 0.5), 0, rand(-0.5, 0.5));
    o.scale.set(1, rand(0.6, 1.3), 1);
    return cols[p[3] % cols.length];
  }).castShadow = false;
  inst(new T.SphereGeometry(0.5, 14, 10), lam(0xffffff), bn, (o, p, i) => {
    o.position.set(p[0], h(p) + 0.1, p[1]);
    o.scale.set(1, 0.65, 1);
    return cols[(i + 2) % cols.length];
  }).castShadow = false;
  inst(new T.CircleGeometry(0.6, 12), lam(0xffffff, { side: T.DoubleSide }), fn, (o, p, i) => {
    o.position.set(p[0], h(p) + 0.55, p[1]);
    o.rotation.y = rand(0, TAU);
    return cols[(i + 4) % cols.length];
  }).castShadow = false;
  const wd = [];
  for (let k = 0; k < 84; k++) {
    const p = zoneSpot(3, { water: 1, hmin: -2.7, hmax: -1.2, d0: L3 + 2, d1: L3 + 30, clear: 0.3 });
    wd.push([p[0], p[1]]);
  }
  const wg = new T.PlaneGeometry(0.28, 1.7, 1, 5);
  wg.translate(0, 0.85, 0);
  inst(wg, swayMat(lam(0xffffff, { side: T.DoubleSide }), 0.22), wd, (o, p, i) => {
    o.position.set(p[0], h(p), p[1]);
    o.rotation.y = rand(0, TAU);
    o.scale.set(1, rand(0.7, 1.3), 1);
    return ['#3fae5a', '#5ac46e', '#2e8f4f'][i % 3];
  }).castShadow = false;
  const rk = [];
  for (let k = 0; k < 22; k++) rk.push(zoneSpot(3, { water: 1, hmin: -2.7, hmax: -1.4, d0: L3 + 4, d1: L3 + 32, clear: 1 }));
  inst(new T.DodecahedronGeometry(0.8, 0), std(0xffffff, { flatShading: true, roughness: 0.95 }), rk, (o, p, i) => {
    o.position.set(p[0], h(p) + 0.1, p[1]);
    o.rotation.set(i, i * 2, 0);
    o.scale.set(1, 0.6, 1);
    return ['#8a9a9a', '#a0aab0'][i % 2];
  }).castShadow = false;
}
