import { SR, TAU, lerp, rand } from '../core/helpers.js';
import { woodMat } from './path.js';
import { T, W, add, canvasTex, scene, shadowed, std } from '../three/core.js';
import { freeSpot, reserve } from '../three/paths.js';
import { ZONES, terrainH } from '../world/zones.js';

/* ================= platforms ================= */
function platMesh(p) {
  const g = new T.Group();
  g.position.set(p.x, 0, p.z);
  scene.add(g);
  p.g = g;
  const k = p.kind,
    top = p.top,
    r = p.r;
  if (k === 'stump') {
    const tp = canvasTex(128, 128, x => {
      x.fillStyle = '#e8c690';
      x.fillRect(0, 0, 128, 128);
      x.strokeStyle = '#c49a62';
      x.lineWidth = 4;
      for (let q = 10; q < 64; q += 12) {
        x.beginPath();
        x.arc(64, 64, q, 0, TAU);
        x.stroke();
      }
    });
    const bk = std('#8d5a34', { roughness: 0.9 });
    add(new T.CylinderGeometry(r, r * 1.12, top + 1, 24), [bk, std(0xffffff, { map: tp }), bk], 0, (top - 1) / 2, 0, g);
  } else if (k === 'tower') {
    const wm = woodMat(0);
    [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ].forEach(([a, b]) => add(new T.CylinderGeometry(0.1, 0.1, top + 1.5, 6), wm, a * r * 0.6, (top - 1.5) / 2, b * r * 0.6, g));
    add(new T.CylinderGeometry(r, r, 0.2, 24), std('#ff7d6b'), 0, top - 0.1, 0, g);
    add(new T.CylinderGeometry(r * 0.9, r * 0.9, 0.06, 24), std('#ffffff'), 0, top + 0.02, 0, g);
  } else if (k === 'rock') {
    const m = add(
      new T.CylinderGeometry(r * 0.92, r * 1.15, top + 1.5, 9),
      std(p.lava ? '#5a4a48' : '#a9a39b', { roughness: 0.95, flatShading: true }),
      0,
      (top - 1.5) / 2,
      0,
      g,
    );
    m.rotation.y = rand(0, 3);
    if (p.lava) {
      add(
        new T.CylinderGeometry(r * 0.7, r * 0.7, 0.05, 9),
        std('#ff7a2a', { emissive: 0xff4a00, emissiveIntensity: 0.6 }),
        0,
        top + 0.01,
        0,
        g,
      );
    }
  } else if (k === 'gum') {
    const m = add(
      new T.SphereGeometry(r, 24, 14, 0, TAU, 0, Math.PI / 2),
      std(['#ff5c8a', '#ffd84d', '#7bd389', '#6ec6ff'][(Math.abs(p.x * 7 + p.z) | 0) % 4], { roughness: 0.2 }),
      0,
      0,
      0,
      g,
    );
    m.scale.y = top / r;
  } else if (k === 'ice') {
    add(
      new T.CylinderGeometry(r, r * 1.08, top + 1, 6),
      std('#bfe6ff', { roughness: 0.12, metalness: 0.1, flatShading: true }),
      0,
      (top - 1) / 2,
      0,
      g,
    );
    add(new T.CylinderGeometry(r * 0.98, r * 0.98, 0.08, 6), std('#ffffff', { roughness: 0.6 }), 0, top, 0, g);
  } else if (k === 'sandstone') {
    const sd = std('#e2ab66', { roughness: 0.9, flatShading: true });
    [0, 1, 2].forEach(q => {
      const h = (top + 0.6) / 3,
        m = add(
          new T.CylinderGeometry(r * (1 - q * 0.02), r * (1.12 - q * 0.03), h, 8),
          q % 2 ? std('#f0c283', { roughness: 0.9, flatShading: true }) : sd,
          0,
          -0.6 + h * (q + 0.5),
          0,
          g,
        );
      m.rotation.y = q * 0.4 + p.x;
    });
  } else if (k === 'saucer') {
    add(
      new T.CylinderGeometry(0.16, 0.3, top + 0.6, 12),
      std('#8f8ab8', { metalness: 0.3, roughness: 0.4 }),
      0,
      (top - 0.6) / 2 - 0.1,
      0,
      g,
    );
    const disc = add(new T.SphereGeometry(r, 28, 12), std('#e9e7f7', { metalness: 0.25, roughness: 0.3 }), 0, top - 0.17, 0, g);
    disc.scale.y = 0.17 / r;
    add(new T.CylinderGeometry(r * 0.78, r * 0.86, 0.06, 28), std('#ffffff', { roughness: 0.5 }), 0, top - 0.02, 0, g);
    for (let q = 0; q < 8; q++) {
      const a = (q / 8) * TAU;
      add(
        new T.SphereGeometry(0.07, 8, 6),
        std('#ffe27a', { emissive: 0xffb300, emissiveIntensity: 0.7 }),
        Math.cos(a) * r * 0.93,
        top - 0.13,
        Math.sin(a) * r * 0.93,
        g,
      );
    }
  } else if (k === 'cloud') {
    for (let q = 0; q < 7; q++) {
      const a = (q / 7) * TAU,
        s = add(
          new T.SphereGeometry(r * 0.55, 14, 10),
          std('#ffffff', { roughness: 0.9 }),
          Math.cos(a) * r * 0.55,
          top - 0.35,
          Math.sin(a) * r * 0.55,
          g,
        );
      s.scale.y = 0.6;
    }
    add(new T.SphereGeometry(r * 0.7, 14, 10), std('#ffffff', { roughness: 0.9 }), 0, top - 0.3, 0, g).scale.y = 0.5;
  } else if (k === 'bouncy' || k === 'jelly') {
    const R = r * 1.15,
      base = top - R * 0.6;
    if (k === 'bouncy') add(new T.CylinderGeometry(0.45, 0.6, base + 0.1, 14), std('#fff3e0'), 0, (base + 0.1) / 2, 0, g);
    const cap = add(
      new T.SphereGeometry(R, 24, 14, 0, TAU, 0, Math.PI / 2),
      k === 'jelly'
        ? std('#ff7fbf', { roughness: 0.15, transparent: true, opacity: 0.88 })
        : std(p.cloud ? '#ffffff' : '#ef5350', { roughness: 0.4 }),
      0,
      k === 'jelly' ? 0 : base,
      0,
      g,
    );
    cap.scale.y = k === 'jelly' ? top / R : 0.6;
    p.cap = cap;
    p.capY = cap.scale.y;
    if (k === 'bouncy' && !p.cloud) {
      for (let q = 0; q < 7; q++) {
        const a = (q * TAU) / 7,
          s = add(new T.SphereGeometry(0.17, 8, 6), std('#ffffff'), Math.cos(a) * R * 0.7, R * 0.71, Math.sin(a) * R * 0.7, cap);
        s.scale.y = 0.6;
      }
      add(new T.SphereGeometry(0.2, 8, 6), std('#ffffff'), 0, R * 0.97, 0, cap);
    }
  }
  shadowed(g, true, true);
  return g;
}

function addPlat(x, z, r, top, kind, o) {
  const p = Object.assign({ x, z, r, top, kind }, o || {});
  platMesh(p);
  W.plats.push(p);
  reserve(x, z, r + 1.2);
  return p;
}

export function zoneSpot(zi, o) {
  o = o || {};
  const Z = ZONES[zi];
  for (let pass = 0; pass < 3; pass++) {
    const cl = (o.clear || 2) * [1, 0.75, 0.55][pass],
      pm = (o.pm || 5) * [1, 0.65, 0.45][pass],
      d0 = (o.d0 || 6) * [1, 0.7, 0.4][pass];
    for (let g = 0; g < 500; g++) {
      const a = SR() * TAU,
        d = lerp(d0, o.water ? o.d1 : Math.min(o.d1 || Z.r - 5, Z.r - 3), Math.sqrt(SR())),
        x = Z.c[0] + Math.cos(a) * d,
        z = Z.c[1] + Math.sin(a) * d;
      if (o.water) {
        const h = terrainH(x, z);
        if (h > o.hmax || h < o.hmin) continue;
        if (!freeSpot(x, z, cl, 1)) continue;
      } else {
        if (terrainH(x, z) < -0.02 || !freeSpot(x, z, cl, pm)) continue;
      }
      return [x, z];
    }
  }
  W.spotFails = (W.spotFails || 0) + 1;
  (W.spotLog = W.spotLog || []).push(zi + ':' + JSON.stringify(o));
  if (o.water) {
    const a = SR() * TAU,
      d = (o.d0 + o.d1) / 2;
    return [Z.c[0] + Math.cos(a) * d, Z.c[1] + Math.sin(a) * d];
  }
  return [Z.c[0] + (SR() - 0.5) * 6, Z.c[1] + (SR() - 0.5) * 6];
}

/* every land gets a climb (3 steps up to a lost baby) and a bouncy launcher next to a high ledge with a chest */
export function buildPlatforms() {
  W.spots = ZONES.map((Z, zi) => {
    const kind = Z.plat,
      out = {};
    const A = zoneSpot(zi, { clear: 4.2, pm: 4.5, d0: zi === 3 ? 3 : 7 }),
      a0 = SR() * TAU;
    out.climbTop = null;
    [0.9, 1.8, 2.7].forEach((top, q) => {
      const a = a0 + q * 1.05,
        x = A[0] + Math.cos(a) * 2.2,
        z = A[1] + Math.sin(a) * 2.2;
      const p = addPlat(x, z, 1.15 + (q === 2 ? 0.15 : 0), top, kind, { lava: zi === 6 });
      if (q === 2) out.climbTop = p;
    });
    const B = zoneSpot(zi, { clear: 4, pm: 4.5, d0: zi === 3 ? 3 : 7 }),
      bk = zi === 4 ? 'jelly' : 'bouncy',
      ba = SR() * TAU;
    out.bouncy = addPlat(B[0], B[1], 1.25, 1.4, bk, { cloud: zi === 7 });
    out.ledge = addPlat(B[0] + Math.cos(ba) * 2.9, B[1] + Math.sin(ba) * 2.9, 1.4, 3.6, kind, { lava: zi === 6 });
    return out;
  });
}
