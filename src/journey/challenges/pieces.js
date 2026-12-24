import { TAU, rand } from '../core/helpers.js';
import { MODE } from '../core/play-styles.js';
import { T, W, add, basic, canvasTex, shadowed, std } from '../three/core.js';
import { Y_W, terrainH } from '../world/zones.js';

/* ================= action games in the 3D world ================= */
/** the game that is being played now @type {any} */
export let CH = null;

export const NI = n => Math.max(3, Math.round(n * MODE().items));

export const byTime = (c, a, b) => (!MODE().timer ? 3 : c.t <= a ? 3 : c.t <= b ? 2 : 1);

export function arenaPos(cx, cz, r0, r1, avoid, gap, o) {
  o = o || {};
  for (let g = 0; g < 160; g++) {
    const a = rand(0, TAU),
      r = rand(r0, r1),
      x = cx + Math.cos(a) * r,
      z = cz + Math.sin(a) * r,
      h = terrainH(x, z);
    if (o.water) {
      if (h > (o.hmax != null ? o.hmax : Y_W - 1.2)) continue;
    } else if (h < -0.03) continue;
    if (W.col.some(c => Math.abs(c.x - x) < c.r + 1 && Math.hypot(c.x - x, c.z - z) < c.r + 0.9)) continue;
    if (W.plats.some(p => p.kind !== 'stone' && p.kind !== 'raft' && Math.hypot(p.x - x, p.z - z) < p.r + 0.9)) continue;
    if (avoid && avoid.some(p => Math.hypot(p[0] - x, p[1] - z) < (gap || 1.6))) continue;
    return [x, z];
  }
  return [cx + rand(-3, 3), cz + rand(-3, 3)];
}

export function balloonMesh(col) {
  const g = new T.Group();
  const b = add(new T.SphereGeometry(0.45, 18, 14), std(col, { roughness: 0.25 }), 0, 0, 0, g);
  b.scale.y = 1.18;
  add(new T.ConeGeometry(0.08, 0.12, 8), std(col), 0, -0.55, 0, g).rotation.x = Math.PI;
  add(new T.CylinderGeometry(0.01, 0.01, 1, 4), basic('#888'), 0, -1.1, 0, g);
  return shadowed(g, true, false);
}

export function beamMesh(col) {
  const t = canvasTex(16, 128, x => {
    const g = x.createLinearGradient(0, 128, 0, 0);
    g.addColorStop(0, 'rgba(255,255,255,.8)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 16, 128);
  });
  return new T.Mesh(
    new T.CylinderGeometry(0.5, 0.6, 12, 12, 1, true),
    basic(col, { map: t, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }),
  );
}

export function lanternMesh() {
  const g = new T.Group();
  const m = add(new T.CylinderGeometry(0.35, 0.35, 0.6, 12), std('#ff9a3d', { emissive: 0x000000, roughness: 0.5 }), 0, 1.2, 0, g);
  add(new T.CylinderGeometry(0.38, 0.38, 0.08, 12), std('#8d5a34'), 0, 1.52, 0, g);
  add(new T.CylinderGeometry(0.38, 0.38, 0.08, 12), std('#8d5a34'), 0, 0.88, 0, g);
  add(new T.CylinderGeometry(0.05, 0.05, 0.9, 6), std('#8d5a34'), 0, 0.42, 0, g);
  g.userData.m = m;
  return shadowed(g);
}

export function eggMesh() {
  const g = new T.Group();
  const e = add(new T.SphereGeometry(0.42, 16, 12), std('#f6edd6', { roughness: 0.6 }), 0, 0.5, 0, g);
  e.scale.set(1, 1.3, 1);
  for (let k = 0; k < 6; k++)
    add(new T.SphereGeometry(0.07, 6, 5), std('#8bc34a'), Math.cos(k) * 0.38, 0.4 + Math.sin(k * 3) * 0.25, Math.sin(k) * 0.38, g);
  const n = add(new T.TorusGeometry(0.55, 0.16, 8, 18), std('#b98a4a', { roughness: 1 }), 0, 0.1, 0, g);
  n.rotation.x = Math.PI / 2;
  return shadowed(g);
}

export function set_CH(value) {
  return (CH = value);
}
