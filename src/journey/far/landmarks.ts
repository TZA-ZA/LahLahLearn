/* The big things on the islands of the second chapter: stilt houses and kites on Kampung Bay, the waterfall in
   Hornbill Forest, the pyramids and the oasis on Golden Dunes, and the rocket on Moon Harbour. */
import type { BufferGeometry, Group, Material, Mesh, Object3D } from 'three';
import { TAU, rand } from '../core/helpers.js';
import { particle, trailTex } from '../effects/particles.js';
import { zoneSpot } from '../scene/platforms.js';
import { sfx } from '../sound/audio.js';
import { T, W, add, basic, canvasTex, glowTex, scene, shadowed, sprite, std } from '../three/core.js';
import { collider, reserve } from '../three/paths.js';
import { MOON, ROCKET_POS, Y_W } from '../world/zones.js';
import { bake, live } from './bake';
import { DUNES, FOREST, KAMPUNG, isle } from './isle';

type P2 = [x: number, z: number];
export const mat = (c: string, o: object = {}): Material => std(c, { roughness: 0.75, ...o }) as Material;
export const put = (geo: BufferGeometry, m: Material | Material[], x: number, y: number, z: number, par: Group): Mesh =>
  add(geo, m, x, y, z, par) as Mesh;
export const box = (w: number, h: number, d: number): BufferGeometry => new T.BoxGeometry(w, h, d);
export const cyl = (a: number, b: number, h: number, n = 14): BufferGeometry => new T.CylinderGeometry(a, b, h, n);

/** A group at a free spot of an island, kept clear of everything that comes later. */
function site(zone: number, clear: number, far = 6): { g: Group; p: P2 } {
  const p = zoneSpot(zone, { clear, pm: 4, d0: far }) as P2,
    g: Group = new T.Group();
  g.position.set(p[0], 0, p[1]);
  scene.add(g);
  reserve(p[0], p[1], clear);
  (W.sites ??= []).push({ zone, x: p[0], z: p[1], face: g });
  return { g, p };
}

/* ---------- a wau bulan, the moon kite ---------- */
export function wau(colours: readonly [string, string, string]): Group {
  const g: Group = new T.Group();
  const face = canvasTex(256, 320, (x: CanvasRenderingContext2D, w: number, h: number) => {
    x.clearRect(0, 0, w, h);
    const [a, b, c] = colours;
    // the wing on top
    x.fillStyle = a;
    x.beginPath();
    x.moveTo(6, 92);
    x.quadraticCurveTo(w / 2, 4, w - 6, 92);
    x.quadraticCurveTo(w / 2, 168, 6, 92);
    x.fill();
    x.fillStyle = c;
    for (let i = 0; i < 9; i++) {
      const u = i / 8,
        px = 28 + u * (w - 56),
        py = 92 - Math.sin(u * Math.PI) * 22;
      x.beginPath();
      x.arc(px, py, 6 + Math.sin(u * Math.PI) * 7, 0, TAU);
      x.fill();
    }
    x.strokeStyle = b;
    x.lineWidth = 6;
    x.beginPath();
    x.moveTo(14, 92);
    x.quadraticCurveTo(w / 2, 26, w - 14, 92);
    x.quadraticCurveTo(w / 2, 148, 14, 92);
    x.stroke();
    // the crescent moon below, with leaves and a flower
    x.fillStyle = b;
    x.beginPath();
    x.arc(w / 2, 224, 78, Math.PI * 1.12, Math.PI * 1.88, true);
    x.quadraticCurveTo(w / 2, 292, w / 2 - 74, 197);
    x.fill();
    x.fillStyle = a;
    x.fillRect(w / 2 - 5, 128, 10, 120);
    x.fillStyle = c;
    for (let i = 0; i < 6; i++) {
      const t = (i / 6) * TAU;
      x.beginPath();
      x.ellipse(w / 2 + Math.cos(t) * 15, 262 + Math.sin(t) * 15, 11, 7, t, 0, TAU);
      x.fill();
    }
    x.fillStyle = a;
    x.beginPath();
    x.arc(w / 2, 262, 7, 0, TAU);
    x.fill();
  });
  const k = put(
    new T.PlaneGeometry(2.6, 3.25),
    basic('#ffffff', { map: face, transparent: true, side: T.DoubleSide, alphaTest: 0.3 }),
    0,
    0,
    0,
    g,
  );
  k.castShadow = false;
  for (const s of [-1, 1]) {
    const tail = put(new T.PlaneGeometry(0.16, 1.3), basic(colours[s < 0 ? 0 : 2], { side: T.DoubleSide }), 1.18 * s, -0.1, 0, g);
    tail.castShadow = false;
    (g.userData.tails ??= [] as Mesh[]).push(tail);
  }
  return g;
}
export const WAU: readonly (readonly [string, string, string])[] = [
  ['#e4434b', '#ffd35c', '#ffffff'],
  ['#2b7fc4', '#ffffff', '#ffd35c'],
  ['#2f9d63', '#ffd35c', '#ffffff'],
  ['#7b4fc4', '#ff9fcb', '#ffffff'],
];

/** A line that hangs a little, from the ground to the kite. */
function string(from: Object3D, y: number, to: Object3D): (p: { x: number; y: number; z: number }) => void {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(13 * 3), 3));
  const l = new T.Line(geo, new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 }));
  l.frustumCulled = false;
  from.add(l);
  return () => {
    const a = geo.attributes.position!;
    for (let i = 0; i < 13; i++) {
      const u = i / 12;
      a.setXYZ(i, to.position.x * u, y + (to.position.y - y) * u - Math.sin(u * Math.PI) * 0.9, to.position.z * u);
    }
    a.needsUpdate = true;
  };
}

/* ---------- Kampung Bay ---------- */
const WALLS = ['#c98b54', '#b9774a', '#d79f68', '#c07f58'],
  TRIM = ['#2f8f9d', '#d2483f', '#e0a52f', '#3f8f57'],
  ROOF = ['#8e4a36', '#7a5140', '#a65a3c', '#6d5a50'];

function stiltHouse(i: number): void {
  const { g, p } = site(KAMPUNG, 4.4, 9);
  g.rotation.y = Math.atan2(isle(KAMPUNG).c[0] - p[0], isle(KAMPUNG).c[1] - p[1]) + rand(-0.3, 0.3);
  const plank = canvasTex(128, 128, (x: CanvasRenderingContext2D) => {
    x.fillStyle = '#ffffff';
    x.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 16) {
      x.fillStyle = `rgba(70,35,10,${0.06 + ((y * 7) % 5) * 0.016})`;
      x.fillRect(0, y, 128, 15);
      x.fillStyle = 'rgba(60,30,10,.35)';
      x.fillRect(0, y + 14, 128, 2);
    }
  });
  const wall = mat(WALLS[i % 4]!, { map: plank }),
    trim = mat(TRIM[i % 4]!),
    post = mat('#6d4a32'),
    roof = mat(ROOF[i % 4]!, { roughness: 0.9, side: T.DoubleSide });
  for (const x of [-1.9, 0, 1.9]) for (const z of [-1.3, 1.3]) put(cyl(0.11, 0.13, 1.35, 10), post, x, 0.67, z, g);
  put(box(4.4, 0.16, 3.2), post, 0, 1.36, 0, g);
  put(box(4, 1.7, 2.7), wall, 0, 2.25, 0, g);
  // the porch and its steps
  put(box(1.9, 0.14, 1.3), post, -0.9, 1.3, 2.1, g);
  for (const x of [-1.75, -0.05]) put(cyl(0.06, 0.06, 2.2, 8), post, x, 1.6, 2.65, g);
  for (let s = 0; s < 5; s++) put(box(1.1, 0.1, 0.3), post, -0.9, 0.16 + s * 0.24, 4.1 - s * 0.3, g);
  for (const x of [-1.8, 0]) put(box(0.07, 0.07, 1.25), trim, x, 1.95, 2.1, g);
  put(box(0.85, 1.35, 0.08), trim, -0.9, 2.1, 1.36, g);
  // windows with open shutters
  for (const [x, z, r] of [
    [1, 1.36, 0],
    [2.01, 0, Math.PI / 2],
    [-2.01, 0, -Math.PI / 2],
  ] as const) {
    const w: Group = new T.Group();
    w.position.set(x, 2.35, z);
    w.rotation.y = r;
    g.add(w);
    put(box(0.8, 0.75, 0.05), mat('#ffe9b0', { emissive: 0xffb84d, emissiveIntensity: 0.25 }), 0, 0, 0, w);
    for (const s of [-1, 1]) put(box(0.36, 0.8, 0.05), trim, 0.6 * s, 0, 0.09, w).rotation.y = -0.5 * s;
  }
  // a steep roof with a long ridge and crossed boards at both ends
  const slope = 1.18;
  for (const s of [-1, 1]) {
    const r = put(box(5.2, 0.12, 2.75), roof, 0, 3.95, 0.93 * s, g);
    r.rotation.x = slope * 0.72 * s;
  }
  const tri = new T.Shape();
  tri.moveTo(-1.5, 0);
  tri.lineTo(1.5, 0);
  tri.lineTo(0, 1.7);
  tri.closePath();
  for (const x of [-2, 2]) {
    const gable = put(new T.ShapeGeometry(tri), mat(WALLS[(i + 2) % 4]!, { side: T.DoubleSide }), x, 3.08, 0, g);
    gable.rotation.y = Math.PI / 2;
  }
  put(box(5.4, 0.16, 0.22), trim, 0, 4.98, 0, g);
  for (const x of [-2.68, 2.68]) for (const s of [-1, 1]) put(box(0.08, 0.9, 0.12), trim, x, 5.2, 0.16 * s, g).rotation.x = -0.6 * s;
  // hibiscus by the steps
  for (const x of [-2.6, 0.7]) {
    put(new T.SphereGeometry(0.5, 14, 10), mat('#3f9a4f', { roughness: 0.95 }), x, 0.35, 2.7, g).scale.y = 0.85;
    for (let f = 0; f < 5; f++)
      put(
        new T.SphereGeometry(0.1, 8, 6),
        mat('#e8354a'),
        x + Math.cos(f * 1.3) * 0.42,
        0.42 + (f % 3) * 0.14,
        2.7 + Math.sin(f * 1.3) * 0.42,
        g,
      ).scale.y = 0.6;
  }
  bake(shadowed(g, true, true) as Group);
  collider(p[0], p[1], 2.5);
  const fx = Math.sin(g.rotation.y),
    fz = Math.cos(g.rotation.y);
  collider(p[0] + fx * 2.6 - fz * 0.9, p[1] + fz * 2.6 + fx * 0.9, 1);
}

function kites(): void {
  for (let i = 0; i < 3; i++) {
    const { g } = site(KAMPUNG, 1.4, 10);
    put(cyl(0.07, 0.09, 1.1, 8), mat('#8d5a34'), 0, 0.55, 0, g);
    const spool = put(cyl(0.2, 0.2, 0.34, 14), mat('#ffd35c'), 0, 1.1, 0, g);
    spool.rotation.z = Math.PI / 2;
    const k = wau(WAU[i]!),
      a0 = rand(0, TAU);
    k.scale.setScalar(1.5);
    g.add(k);
    const line = string(g, 1.1, k);
    W.anims.push((_dt: number, t: number) => {
      const a = a0 + Math.sin(t * 0.17 + i) * 0.5;
      k.position.set(Math.cos(a) * 7, 13 + Math.sin(t * 0.6 + i * 2) * 1.1, Math.sin(a) * 7);
      k.rotation.set(-0.5, -a - Math.PI / 2, Math.sin(t * 0.9 + i) * 0.16);
      (k.userData.tails as Mesh[]).forEach((m, q) => (m.rotation.z = Math.sin(t * 3 + q * 2 + i) * 0.25));
      line(k.position);
    });
  }
}

/** Two fishing boats with painted bows, pulled up near the beach. */
function fishingBoats(): void {
  const Z = isle(KAMPUNG);
  ([0.9, 1.25] as const).forEach((a, i) => {
    const g: Group = new T.Group(),
      x = Z.c[0] - Math.cos(a) * (Z.r + 8),
      z = Z.c[1] + Math.sin(a) * (Z.r + 8);
    g.position.set(x, Y_W, z);
    g.rotation.y = a + 0.4 + i;
    scene.add(g);
    const hull = new T.Shape();
    hull.moveTo(-2.4, 0.55);
    hull.quadraticCurveTo(-1.9, -0.2, -0.8, -0.25);
    hull.lineTo(1.2, -0.25);
    hull.quadraticCurveTo(2.3, -0.1, 3, 0.95);
    hull.quadraticCurveTo(1.6, 0.5, 0, 0.45);
    hull.quadraticCurveTo(-1.5, 0.45, -2.4, 0.55);
    const geo = new T.ExtrudeGeometry(hull, { depth: 1, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.2, bevelSegments: 3 });
    geo.translate(0, 0.12, -0.5);
    put(geo, mat(i ? '#2f8f9d' : '#d2483f', { roughness: 0.5 }), 0, 0, 0, g);
    put(box(3.4, 0.05, 0.75), mat('#8d5a34'), 0.1, 0.62, 0, g);
    for (const s of [-1, 1]) {
      put(new T.CircleGeometry(0.17, 18), basic('#ffffff', { side: T.DoubleSide }), 2.1, 0.62, 0.73 * s, g);
      put(new T.CircleGeometry(0.08, 14), basic('#1d2430', { side: T.DoubleSide }), 2.14, 0.62, 0.745 * s, g);
    }
    put(cyl(0.05, 0.05, 1.8, 8), mat('#6d4a32'), -0.6, 1.4, 0, g);
    put(box(1.5, 0.07, 1.2), mat('#ffd35c'), -0.6, 2.3, 0, g);
    bake(shadowed(g, true, true) as Group);
    W.anims.push((_dt: number, t: number) => {
      g.position.y = Y_W + Math.sin(t * 1.1 + i * 2) * 0.07;
      g.rotation.z = Math.sin(t * 0.9 + i) * 0.04;
    });
    W.col.push({ x, z, r: 1.7, y0: -9, y1: 2 });
  });
}

/* ---------- Hornbill Forest: a waterfall into a small pool ---------- */
function waterfall(): void {
  const { g, p } = site(FOREST, 6.6, 15);
  g.rotation.y = Math.atan2(isle(FOREST).c[0] - p[0], isle(FOREST).c[1] - p[1]);
  const stone = mat('#7d8582', { flatShading: true, roughness: 0.95 }),
    moss = mat('#5d9c56', { flatShading: true, roughness: 0.95 });
  (
    [
      [0, 2.6, -3.4, 3.1, 5.2, 2.6],
      [-2.9, 1.8, -2.9, 2.2, 3.9, 2.2],
      [2.9, 2, -2.9, 2.3, 4.3, 2.2],
      [-4.4, 0.8, -1.6, 1.6, 1.9, 1.7],
      [4.4, 0.9, -1.5, 1.6, 2.1, 1.7],
    ] as const
  ).forEach(([x, y, z, sx, sy, sz], i) => {
    const r = put(new T.DodecahedronGeometry(1, 0), stone, x, y, z, g);
    r.scale.set(sx, sy, sz);
    r.rotation.y = i * 1.3;
    const m = put(new T.DodecahedronGeometry(1, 0), moss, x, y + sy * 0.62, z, g);
    m.scale.set(sx * 0.72, sy * 0.32, sz * 0.78);
    m.rotation.y = i;
  });
  const water = canvasTex(64, 256, (x: CanvasRenderingContext2D) => {
    x.fillStyle = '#9fdcf5';
    x.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 90; i++) {
      x.fillStyle = `rgba(255,255,255,${0.2 + ((i * 13) % 10) * 0.06})`;
      x.fillRect((i * 29) % 64, (i * 47) % 256, 2 + (i % 4), 22 + ((i * 7) % 40));
      x.fillRect((i * 29) % 64, ((i * 47) % 256) - 256, 2 + (i % 4), 22 + ((i * 7) % 40));
    }
  });
  water.wrapS = water.wrapT = T.RepeatWrapping;
  const fall = put(
    new T.PlaneGeometry(2, 6.2, 1, 12),
    basic('#ffffff', { map: water, transparent: true, opacity: 0.92, side: T.DoubleSide }),
    0,
    3.1,
    -0.86,
    g,
  );
  fall.rotation.x = -0.06;
  put(new T.CircleGeometry(3.1, 36), mat('#63c4dd', { roughness: 0.08, metalness: 0.1 }), 0, 0.05, 1.1, g).rotation.x = -Math.PI / 2;
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * TAU * 0.82 - 0.9;
    const r = put(
      new T.DodecahedronGeometry(0.42 + (i % 3) * 0.1, 0),
      i % 4 ? stone : moss,
      Math.cos(a) * 3.3,
      0.15,
      1.1 + Math.sin(a) * 3.3,
      g,
    );
    r.rotation.set(i, i * 2, 0);
  }
  live(fall);
  bake(shadowed(g, true, true) as Group);
  fall.castShadow = false;
  const foam = [0, 1, 2, 3, 4, 5].map(i => {
    const s = sprite(glowTex(255, 255, 255), 1.6, { opacity: 0.5 });
    s.position.set((i - 2.5) * 0.4, 0.4, -0.4);
    g.add(s);
    return s;
  });
  W.anims.push((dt: number, t: number) => {
    water.offset.y += dt * 0.75;
    foam.forEach((s, i) => s.scale.setScalar(1.2 + Math.sin(t * 5 + i * 1.7) * 0.45));
  });
  const s = Math.sin(g.rotation.y),
    c = Math.cos(g.rotation.y),
    at = (x: number, z: number): P2 => [p[0] + x * c + z * s, p[1] - x * s + z * c];
  for (const [x, z, r] of [
    [0, -3.2, 3],
    [-3.2, -2.6, 2.1],
    [3.2, -2.6, 2.1],
    [0, 1.1, 2.9],
  ] as const)
    collider(...at(x, z), r);
}

/* ---------- Golden Dunes ---------- */
function pyramids(): void {
  const brick = canvasTex(256, 256, (x: CanvasRenderingContext2D) => {
    x.fillStyle = '#ffffff';
    x.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 16; r++)
      for (let c = -1; c < 9; c++) {
        x.fillStyle = `rgba(120,70,10,${0.04 + ((r * 5 + c * 3) % 5) * 0.022})`;
        x.fillRect(c * 32 + (r % 2) * 16, r * 16, 31, 15);
        x.fillStyle = 'rgba(110,65,15,.3)';
        x.fillRect(c * 32 + (r % 2) * 16, r * 16 + 14.6, 32, 1.4);
      }
  });
  brick.wrapS = brick.wrapT = T.RepeatWrapping;
  (
    [
      [6.4, 9.2],
      [3.9, 5.4],
    ] as const
  ).forEach(([r, h], i) => {
    const { g, p } = site(DUNES, r * 0.78, 14);
    const cone: BufferGeometry = new T.ConeGeometry(r, h, 4, 1);
    put(cone, mat(i ? '#e6b463' : '#efbf6d', { map: brick, flatShading: true, roughness: 0.95 }), 0, h / 2 - 0.05, 0, g).rotation.y =
      Math.PI / 4;
    const top = put(
      new T.ConeGeometry(r * 0.16, h * 0.16, 4),
      mat('#ffd35c', { metalness: 0.5, roughness: 0.25, flatShading: true }),
      0,
      h * 0.925,
      0,
      g,
    );
    top.rotation.y = Math.PI / 4;
    g.rotation.y = Math.atan2(isle(DUNES).c[0] - p[0], isle(DUNES).c[1] - p[1]);
    const w = r * 0.707;
    put(box(1.3, 1.7, 0.5), mat('#c98f45'), 0, 0.85, w - 0.18, g);
    put(box(0.75, 1.25, 0.52), basic('#4a2f1a'), 0, 0.62, w - 0.16, g);
    bake(shadowed(g, true, true) as Group);
    collider(p[0], p[1], r * 0.72);
  });
}

function oasis(): void {
  const { g, p } = site(DUNES, 5, 9);
  put(new T.CylinderGeometry(3.7, 4, 0.16, 40), mat('#8fbf62'), 0, 0.02, 0, g);
  put(new T.CircleGeometry(3, 40), mat('#4fc0d8', { roughness: 0.06, metalness: 0.1 }), 0, 0.13, 0, g).rotation.x = -Math.PI / 2;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU,
      r = 3.25 + (i % 3) * 0.2;
    if (i % 4 === 0) continue;
    for (let q = 0; q < 3; q++) {
      const reed = put(
        cyl(0.02, 0.035, 1.1 + (q % 2) * 0.4, 5),
        mat('#5d9c56'),
        Math.cos(a) * r + q * 0.09,
        0.6,
        Math.sin(a) * r + (q % 2) * 0.1,
        g,
      );
      reed.rotation.z = (q - 1) * 0.12;
      if (q === 1) put(cyl(0.06, 0.06, 0.26, 8), mat('#8d5a34'), Math.cos(a) * r + 0.09, 1.2, Math.sin(a) * r + 0.1, g);
    }
  }
  collider(p[0], p[1], 3);
  bake(shadowed(g, true, true) as Group);
}

function tents(): void {
  (
    [
      ['#d2483f', '#fff3dc'],
      ['#2f8f9d', '#fff3dc'],
      ['#e0862f', '#fff3dc'],
    ] as const
  ).forEach(([a, b]) => {
    const { g, p } = site(DUNES, 3, 8);
    g.rotation.y = rand(0, TAU);
    const cloth = canvasTex(256, 64, (x: CanvasRenderingContext2D) => {
      for (let i = 0; i < 12; i++) {
        x.fillStyle = i % 2 ? a : b;
        x.fillRect((i * 256) / 12, 0, 256 / 12 + 1, 64);
      }
    });
    const m = mat('#ffffff', { map: cloth, side: T.DoubleSide, roughness: 0.9 });
    put(new T.ConeGeometry(2.5, 1.5, 12, 1, true), m, 0, 2.5, 0, g);
    put(new T.CylinderGeometry(2.15, 2.25, 1.8, 12, 1, true, 0.42, TAU - 0.84), m, 0, 0.9, 0, g);
    put(cyl(0.05, 0.05, 1, 6), mat('#6d4a32'), 0, 3.6, 0, g);
    put(new T.SphereGeometry(0.1, 10, 8), mat('#ffd35c', { metalness: 0.5, roughness: 0.3 }), 0, 4.1, 0, g);
    put(new T.CircleGeometry(1.9, 24), mat('#b5533c', { roughness: 1 }), 0, 0.04, 0, g).rotation.x = -Math.PI / 2;
    [
      [-0.7, '#ffd35c'],
      [0.6, '#7b4fc4'],
    ].forEach(([x, c]) => (put(new T.SphereGeometry(0.36, 14, 10), mat(c as string), x as number, 0.2, -0.7, g).scale.y = 0.5));
    bake(shadowed(g, true, true) as Group);
    collider(p[0], p[1], 2);
  });
}

/* ---------- Moon Harbour ---------- */
let rocket: Group | null = null;

/** The rocket on its own, also used by the flying game. */
export function rocketMesh(): Group {
  const g: Group = new T.Group(),
    white = mat('#f7f5ff', { roughness: 0.3, metalness: 0.1 }),
    red = mat('#f0563f', { roughness: 0.35 }),
    grey = mat('#6f6a95', { metalness: 0.4, roughness: 0.35 });
  const pts = [
    [0.01, 7.4],
    [0.42, 6.9],
    [0.86, 6.1],
    [1.18, 5],
    [1.32, 3.7],
    [1.26, 2.3],
    [1.02, 1.1],
    [0.8, 0.6],
  ].map(([r, y]) => new T.Vector2(r, y));
  put(new T.LatheGeometry(pts.reverse(), 34), [white][0]!, 0, 0, 0, g);
  const nose = put(
    new T.LatheGeometry([new T.Vector2(1.0, 5.72), new T.Vector2(0.87, 6.12), new T.Vector2(0.43, 6.92), new T.Vector2(0.01, 7.44)], 34),
    red,
    0,
    0,
    0,
    g,
  );
  nose.scale.set(1.02, 1, 1.02);
  put(new T.TorusGeometry(1.24, 0.09, 10, 36), red, 0, 2.05, 0, g).rotation.x = Math.PI / 2;
  put(cyl(0.62, 0.9, 0.6, 24), grey, 0, 0.35, 0, g);
  for (const [y, r] of [
    [4.5, 0.42],
    [3.2, 0.3],
  ] as const) {
    const z = y > 4 ? 1.2 : 1.3;
    const ring = put(new T.TorusGeometry(r, 0.09, 10, 28), grey, 0, y, z, g);
    ring.rotation.x = y > 4 ? -0.16 : 0;
    put(
      new T.SphereGeometry(r * 0.96, 20, 12),
      mat('#8fdcff', { roughness: 0.05, emissive: 0x2a7fb8, emissiveIntensity: 0.35 }),
      0,
      y,
      z - 0.1,
      g,
    ).scale.z = 0.4;
  }
  const fin = new T.Shape();
  fin.moveTo(0, 0);
  fin.quadraticCurveTo(1.25, -0.3, 1.35, -1.9);
  fin.quadraticCurveTo(0.7, -1.2, 0, -1.2);
  fin.closePath();
  const fg = new T.ExtrudeGeometry(fin, { depth: 0.12, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });
  fg.translate(0, 0, -0.06);
  for (let i = 0; i < 3; i++) {
    const f: Group = new T.Group();
    f.rotation.y = (i / 3) * TAU + Math.PI / 6;
    g.add(f);
    put(fg, red, 1.02, 2.1, 0, f);
  }
  const fire = put(
    new T.ConeGeometry(0.62, 2.6, 18, 1, true),
    basic('#ffb02e', { transparent: true, opacity: 0.9, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false }),
    0,
    -1.2,
    0,
    g,
  );
  fire.rotation.x = Math.PI;
  const core = put(
    new T.ConeGeometry(0.34, 1.6, 14, 1, true),
    basic('#ffffff', { transparent: true, opacity: 0.9, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false }),
    0,
    -0.75,
    0,
    g,
  );
  core.rotation.x = Math.PI;
  fire.visible = core.visible = false;
  shadowed(g, true, true);
  live(fire).castShadow = live(core).castShadow = false;
  bake(g);
  g.userData = { fire, core };
  return g;
}
export function flame(g: Group, on: boolean, t: number): void {
  const { fire, core } = g.userData as { fire: Mesh; core: Mesh };
  fire.visible = core.visible = on;
  if (on) {
    fire.scale.set(1, 1 + Math.sin(t * 40) * 0.14, 1);
    core.scale.set(1, 1 + Math.sin(t * 53) * 0.18, 1);
  }
}

function harbour(): void {
  const [x, z] = ROCKET_POS as P2;
  const pad: Group = new T.Group();
  pad.position.set(x, 0, z);
  scene.add(pad);
  const grey = mat('#8f8ab8', { metalness: 0.25, roughness: 0.45 });
  put(cyl(4.4, 4.9, 0.5, 40), grey, 0, 0.25, 0, pad);
  put(cyl(3.5, 3.5, 0.06, 40), mat('#f7f5ff'), 0, 0.53, 0, pad);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    put(
      new T.SphereGeometry(0.16, 12, 8),
      std('#ffe27a', { emissive: 0xffb300, emissiveIntensity: 0.8 }),
      Math.cos(a) * 4.1,
      0.56,
      Math.sin(a) * 4.1,
      pad,
    );
  }
  // the tower beside it
  const tw: Group = new T.Group();
  tw.position.set(-3, 0, -1.2);
  pad.add(tw);
  const red = mat('#f0563f');
  for (const dx of [-0.5, 0.5]) for (const dz of [-0.5, 0.5]) put(box(0.13, 8.4, 0.13), red, dx, 4.4, dz, tw);
  for (let i = 0; i < 7; i++) {
    put(box(1.14, 0.1, 1.14), grey, 0, 1 + i * 1.18, 0, tw);
    const cross = put(box(0.09, 1.5, 0.09), red, 0, 1.6 + i * 1.12, 0.5, tw);
    cross.rotation.z = i % 2 ? 0.72 : -0.72;
  }
  put(box(1.6, 0.12, 0.6), grey, 1.05, 5.3, 0.3, tw);
  put(new T.SphereGeometry(0.2, 12, 10), std('#ff5a5a', { emissive: 0xff2222, emissiveIntensity: 0.8 }), 0, 8.8, 0, tw);
  bake(shadowed(pad, true, true) as Group);
  rocket = rocketMesh();
  rocket.position.set(x, 0.55, z);
  rocket.scale.setScalar(1.18);
  scene.add(rocket);
  collider(x, z, 3.4);
  collider(x - 3, z - 1.2, 1.1);
  reserve(x, z, 8.5);
}

/** Up, a round over the harbour, and down again: the end of the whole journey. */
export function liftOff(): void {
  const r = rocket;
  if (!r || r.userData.up) return;
  r.userData.up = 1;
  sfx('whoosh');
  const [x, z] = ROCKET_POS as P2;
  let t = 0;
  W.anims.push((dt: number, now: number) => {
    if (!r.userData.up) return;
    t += dt;
    const h = t < 5 ? 0.9 * t * t : t < 9 ? 22.5 * (1 - ((t - 5) / 4) ** 2 * (3 - 2 * ((t - 5) / 4))) : 0;
    r.position.set(x, 0.55 + Math.max(0, h), z);
    flame(r, t < 8.7, now);
    if (t < 8.7 && Math.random() < 0.6)
      particle(trailTex('t-sparkle'), x + rand(-1.4, 1.4), 0.55 + Math.max(0, h) - 0.4, z + rand(-1.4, 1.4), {
        vx: rand(-3, 3),
        vz: rand(-3, 3),
        vy: -1,
        life: 1.1,
        s: 1.3,
        s1: 0.2,
        col: '#ffe9c4',
        add: true,
      });
    if (t > 9) {
      r.position.y = 0.55;
      flame(r, false, now);
      r.userData.up = 0;
    }
  });
}

/** Glass houses with plants, a dish and a moon car. */
function moonBase(): void {
  for (let i = 0; i < 2; i++) {
    const { g, p } = site(MOON, 3.6, 9);
    const r = i ? 2.3 : 2.9;
    put(cyl(r + 0.15, r + 0.3, 0.4, 32), mat('#8f8ab8', { metalness: 0.25, roughness: 0.45 }), 0, 0.2, 0, g);
    const glass = put(
      new T.SphereGeometry(r, 32, 16, 0, TAU, 0, Math.PI / 2),
      std('#bfe9ff', { transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.1, depthWrite: false }),
      0,
      0.4,
      0,
      g,
    );
    for (let q = 0; q < 6; q++)
      put(new T.TorusGeometry(r, 0.045, 6, 24, Math.PI), mat('#f7f5ff'), 0, 0.4, 0, g).rotation.y = (q / 6) * Math.PI;
    // a garden inside
    put(cyl(r * 0.86, r * 0.86, 0.1, 28), mat('#7a5a44', { roughness: 1 }), 0, 0.44, 0, g);
    for (let q = 0; q < 9; q++) {
      const a = q * 2.4,
        d = (r - 0.8) * Math.sqrt(q / 9);
      put(cyl(0.05, 0.07, 0.7, 6), mat('#4f9a4a'), Math.cos(a) * d, 0.8, Math.sin(a) * d, g);
      put(new T.SphereGeometry(0.3, 12, 9), mat(['#5fbd6b', '#7fcf6f', '#4fae72'][q % 3]!), Math.cos(a) * d, 1.2, Math.sin(a) * d, g);
      if (q % 2)
        put(
          new T.SphereGeometry(0.1, 8, 6),
          mat(['#ff7a6b', '#ffd35c'][q % 4 === 1 ? 0 : 1]!),
          Math.cos(a) * d + 0.2,
          1.3,
          Math.sin(a) * d + 0.16,
          g,
        );
    }
    const door: Group = new T.Group();
    door.rotation.y = Math.atan2(isle(MOON).c[0] - p[0], isle(MOON).c[1] - p[1]);
    g.add(door);
    put(cyl(0.95, 0.95, 1.5, 24), mat('#f7f5ff', { roughness: 0.4 }), 0, 0.5, r + 0.25, door).rotation.x = Math.PI / 2;
    put(new T.TorusGeometry(0.9, 0.09, 10, 28), mat('#f0563f'), 0, 0.5, r + 1, door);
    put(new T.CircleGeometry(0.8, 26), mat('#7a57c9', { roughness: 0.4 }), 0, 0.5, r + 1.01, door);
    put(
      new T.CircleGeometry(0.26, 18),
      mat('#bfe9ff', { roughness: 0.1, emissive: 0x2a7fb8, emissiveIntensity: 0.3 }),
      0,
      0.82,
      r + 1.02,
      door,
    );
    live(glass);
    bake(shadowed(g, true, true) as Group);
    glass.castShadow = false;
    collider(p[0], p[1], r + 0.4);
  }
  const { g, p } = site(MOON, 2, 8);
  put(cyl(0.5, 0.8, 1.2, 14), mat('#8f8ab8'), 0, 0.6, 0, g);
  const dish: Group = new T.Group();
  dish.position.y = 1.7;
  g.add(dish);
  const bowl = put(new T.SphereGeometry(1.5, 28, 12, 0, TAU, 0, 0.95), mat('#f7f5ff', { side: T.DoubleSide }), 0, -1, 0, dish);
  bowl.rotation.x = Math.PI;
  bowl.position.y = 1.3;
  put(cyl(0.03, 0.03, 1.2, 6), mat('#8f8ab8'), 0, 0.5, 0, dish);
  put(new T.SphereGeometry(0.12, 10, 8), std('#ff5a5a', { emissive: 0xff2222, emissiveIntensity: 0.6 }), 0, 1.1, 0, dish);
  live(dish);
  bake(shadowed(g, true, true) as Group);
  W.anims.push((_dt: number, t: number) => dish.rotation.set(0.75, t * 0.18, 0, 'YXZ'));
  collider(p[0], p[1], 0.9);

  const car = site(MOON, 2.2, 7),
    c = car.g;
  c.rotation.y = rand(0, TAU);
  put(box(1.5, 0.22, 2.4), mat('#f7f5ff'), 0, 0.72, 0, c);
  put(box(1.2, 0.3, 0.5), mat('#f0563f'), 0, 0.95, -0.7, c);
  put(box(1.1, 0.12, 0.6), mat('#7a57c9'), 0, 0.9, 0.2, c);
  for (const sx of [-1, 1])
    for (const z of [-0.85, 0, 0.85]) {
      const w = put(new T.TorusGeometry(0.34, 0.14, 10, 20), mat('#5d5880'), 0.85 * sx, 0.44, z, c);
      w.rotation.y = Math.PI / 2;
    }
  put(cyl(0.025, 0.025, 1.4, 6), mat('#8f8ab8'), -0.5, 1.5, -0.8, c);
  put(new T.SphereGeometry(0.09, 10, 8), std('#ffe27a', { emissive: 0xffb300, emissiveIntensity: 0.8 }), -0.5, 2.2, -0.8, c);
  bake(shadowed(c, true, true) as Group);
  collider(car.p[0], car.p[1], 1.3);
}

export function farLandmarks(): void {
  harbour();
  for (let i = 0; i < 4; i++) stiltHouse(i);
  kites();
  fishingBoats();
  waterfall();
  pyramids();
  oasis();
  tents();
  moonBase();
}
