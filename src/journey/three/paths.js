import { SR, TAU, distSeg } from '../core/helpers.js';
import { S } from '../core/save.js';
import { W } from './core.js';
import { TRANS, ZONES, terrainH } from '../world/zones.js';

/* ================= path lookups ================= */
const PG = { cell: 4, map: new Map() };

const pgKey = (ix, iz) => ix * 100003 + iz;

export function buildPathGrid() {
  PG.map.clear();
  W.path.forEach((p, i) => {
    const k = pgKey(Math.floor(p[0] / PG.cell), Math.floor(p[1] / PG.cell));
    let a = PG.map.get(k);
    if (!a) PG.map.set(k, (a = []));
    a.push(i);
  });
}

export function pathDist(x, z, R) {
  const n = Math.ceil((R || 6) / PG.cell),
    ix = Math.floor(x / PG.cell),
    iz = Math.floor(z / PG.cell);
  let m = 1e9;
  for (let a = -n; a <= n; a++)
    for (let b = -n; b <= n; b++) {
      const L = PG.map.get(pgKey(ix + a, iz + b));
      if (L)
        for (const i of L) {
          const p = W.path[i],
            d = (p[0] - x) ** 2 + (p[1] - z) ** 2;
          if (d < m) m = d;
        }
    }
  return m === 1e9 ? 99 : Math.sqrt(m);
}

export function nearestIdx(x, z, from, to) {
  const P = W.path;
  let b = 0,
    m = 1e9;
  from = Math.max(0, from || 0);
  to = Math.min(P.length - 1, to == null ? P.length - 1 : to);
  for (let i = from; i <= to; i++) {
    const d = (P[i][0] - x) ** 2 + (P[i][1] - z) ** 2;
    if (d < m) {
      m = d;
      b = i;
    }
  }
  return b;
}

export const onBridge = (x, z) => {
  for (const b of TRANS)
    if (b.type === 'bridge' && b.k < S.bridges && (!W.trans[b.k] || W.trans[b.k].anim < 0) && distSeg(x, z, b.A, b.B) < 1.65) return true;
  return false;
};

export const reserve = (x, z, r) => W.res.push([x, z, r]);

export const collider = (x, z, r, o) => {
  const c = { x, z, r, y0: o && o.y0 != null ? o.y0 : -9, y1: o && o.y1 != null ? o.y1 : 99 };
  W.col.push(c);
  return c;
};

export function freeSpot(x, z, r, pm) {
  if (pathDist(x, z, (pm || 1.7) + r + 1) < (pm || 1.7) + r) return false;
  for (const q of W.res)
    if (Math.abs(q[0] - x) < q[2] + r && Math.abs(q[1] - z) < q[2] + r && Math.hypot(q[0] - x, q[1] - z) < q[2] + r) return false;
  return true;
}

export function scatter(zi, n, r, space, o) {
  o = o || {};
  const Z = ZONES[zi],
    out = [];
  let g = 0;
  const r0 = o.r0 || 0,
    r1 = o.r1 || Z.r - 1.3 - r;
  while (out.length < n && g++ < n * 200) {
    const a = SR() * TAU,
      d = Math.sqrt((r0 * r0) / (r1 * r1) + SR() * (1 - (r0 * r0) / (r1 * r1))) * r1,
      x = Z.c[0] + Math.cos(a) * d,
      z = Z.c[1] + Math.sin(a) * d;
    if (!freeSpot(x, z, r, o.pm)) continue;
    if (o.water) {
      const h = terrainH(x, z);
      if (h > o.hmax || h < o.hmin) continue;
    }
    if (out.some(p => Math.hypot(p[0] - x, p[1] - z) < space)) continue;
    out.push([x, z]);
  }
  return out;
}
