import { smooth } from '../core/helpers.js';
import { causticMat } from './caustics.js';
import { grassOn } from './grass.js';
import { T, W, add, canvasTex, lam, renderer } from '../three/core.js';
import { ZONES, hIsl } from '../world/zones.js';

/* ================= islands ================= */
/* ground detail: soft light and dark patches plus thousands of tiny blade strokes, tiled across the islands */
function detailTex() {
  const t = canvasTex(512, 512, x => {
    x.fillStyle = '#ffffff';
    x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) {
      const v = Math.random() < 0.5 ? 0 : 255,
        a = 0.025 + Math.random() * 0.05,
        px = Math.random() * 512,
        py = Math.random() * 512,
        r = 8 + Math.random() * 30;
      const g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, `rgba(${v},${v},${v},${a})`);
      g.addColorStop(1, `rgba(${v},${v},${v},0)`);
      x.fillStyle = g;
      x.fillRect(px - r, py - r, r * 2, r * 2);
    }
    x.lineCap = 'round';
    for (let i = 0; i < 9000; i++) {
      const px = Math.random() * 512,
        py = Math.random() * 512,
        l = 2 + Math.random() * 5,
        a = -Math.PI / 2 + (Math.random() - 0.5) * 0.9,
        dk = Math.random() < 0.6;
      x.strokeStyle = dk ? `rgba(20,60,10,${0.05 + Math.random() * 0.08})` : `rgba(255,255,220,${0.05 + Math.random() * 0.08})`;
      x.lineWidth = 0.6 + Math.random() * 0.8;
      x.beginPath();
      x.moveTo(px, py);
      x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l);
      x.stroke();
    }
  });
  t.wrapS = t.wrapT = T.RepeatWrapping;
  try {
    if (typeof renderer !== 'undefined' && renderer) t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  } catch (e) {}
  return t;
}

/* colours the top of an island. With grass off a grassy island is one clean, smooth lawn colour with only a very soft
   change across it; with grass on the ground under the blades is darker so the gaps do not show */
function groundPaint(e) {
  const { m, Z, r } = e,
    geo = m.geometry,
    pos = geo.attributes.position,
    col = geo.attributes.color.array,
    n = pos.count,
    cA = new T.Color(),
    cB = new T.Color(),
    cw = new T.Color('#b9a883'),
    cd = new T.Color('#6f9c9a');
  const on = Z.grass && grassOn(),
    plain = Z.grass && !on,
    G = new T.Color(Z.ground),
    E = new T.Color(Z.edge),
    Sd = new T.Color(Z.sand);
  if (on) G.lerp(new T.Color(Z.grass), 0.55).lerp(new T.Color('#5b5a2e'), 0.18).multiplyScalar(0.6);
  else if (plain) G.lerp(new T.Color(Z.grass), 0.45);
  for (let v = 0; v < n; v++) {
    const x = pos.getX(v),
      y = pos.getY(v),
      z = pos.getZ(v),
      d = Math.hypot(x, z);
    if (y > -0.01 && d <= r - 1.2) {
      cA.copy(G);
      const wx = x + Z.c[0],
        wz = z + Z.c[1],
        nz = Math.sin(wx * 0.13 + Math.cos(wz * 0.09) * 2) * Math.cos(wz * 0.11 - wx * 0.05);
      if (plain) cA.multiplyScalar(1 + nz * 0.025);
      else {
        cA.multiplyScalar(1 + nz * 0.07 + e.jit[v] * 0.03);
        if (nz > 0.4) cA.offsetHSL(-0.015, 0.03, 0.01);
      }
    } else if (y > -0.01) {
      cA.copy(G).lerp(E, smooth(r - 1.2, r, d));
    } else if (y > -1.4) {
      cA.copy(Sd).lerp(cw, smooth(-0.3, -1.4, y) * 0.35);
    } else {
      cA.copy(Sd).lerp(cw, 0.5);
      cB.copy(cd);
      cA.lerp(cB, smooth(-1.4, -5, y));
    }
    col[v * 3] = cA.r;
    col[v * 3 + 1] = cA.g;
    col[v * 3 + 2] = cA.b;
  }
  geo.attributes.color.needsUpdate = true;
  const mat = Array.isArray(m.material) ? m.material[0] : m.material,
    want = plain ? null : e.tex;
  if (mat.map !== want) {
    mat.map = want;
    mat.needsUpdate = true;
  }
}

export function groundRepaint() {
  (W.grounds || []).forEach(e => {
    try {
      groundPaint(e);
    } catch (_) {}
  });
}

export function buildIslands() {
  const tex = detailTex(),
    cA = new T.Color(),
    cB = new T.Color(),
    cw = new T.Color('#b9a883'),
    cd = new T.Color('#6f9c9a');
  ZONES.forEach((Z, i) => {
    const sh = Z.deep > 4 ? 16 : 30,
      r = Z.r,
      ds = [
        0,
        r * 0.06,
        r * 0.13,
        r * 0.2,
        r * 0.28,
        r * 0.36,
        r * 0.44,
        r * 0.52,
        r * 0.6,
        r * 0.68,
        r * 0.76,
        r * 0.84,
        r * 0.92,
        r - 1.2,
        r - 0.5,
        r,
        r + 0.5,
        r + 1,
        r + 1.6,
        r + 2.3,
        r + 3.1,
        r + 3.8,
        r + 4.5,
      ];
    [0.2, 0.4, 0.6, 0.8, 1].forEach(f => ds.push(r + 4.5 + sh * f));
    ds.push(r + 4.5 + sh + 5, r + 4.5 + sh + 10, r + 4.5 + sh + 12);
    const pts = ds.map((d, k) => new T.Vector2(Math.max(0.01, d), k === ds.length - 1 ? -6.4 : hIsl(Z.c[0] + d, Z.c[1], Z))).reverse();
    const geo = new T.LatheGeometry(pts, i === 3 ? 120 : 160),
      pos = geo.attributes.position,
      n = pos.count,
      col = new Float32Array(n * 3),
      uv = new Float32Array(n * 2);
    /* under a lawn the soil reads darker and greener, so the blades blend into it */
    for (let v = 0; v < n; v++) {
      const x = pos.getX(v),
        z = pos.getZ(v);
      uv[v * 2] = (x + Z.c[0]) * 0.11;
      uv[v * 2 + 1] = (z + Z.c[1]) * 0.11;
    }
    geo.setAttribute('color', new T.BufferAttribute(col, 3));
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    const m = add(geo, causticMat(lam(0xffffff, { vertexColors: true, map: tex })), Z.c[0], 0, Z.c[1]);
    m.receiveShadow = true;
    const gEnt = { m, Z, r, tex, jit: Array.from({ length: n }, () => Math.random() - 0.5) };
    (W.grounds || (W.grounds = [])).push(gEnt);
    groundPaint(gEnt);
  });
}
