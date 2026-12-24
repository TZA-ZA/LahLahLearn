/* Plants, stones and small things on the islands of the second chapter. Everything that grows many times is drawn as
   one instanced mesh per island, and `only` ties it to its island so it is skipped while the child is far away. */
import type { BufferGeometry, Group, InstancedMesh, Material, Object3D } from 'three';
import { TAU, rand, srand } from '../core/helpers.js';
import { petMesh } from '../characters/hats-pets.js';
import { bushes, rocks, swayMatL, treesPalm } from '../scene/plants.js';
import { T, W, aoGeo, basic, canvasTex, inst, lam, scene, shadowed, std } from '../three/core.js';
import { collider, reserve, scatter } from '../three/paths.js';
import { zoneSpot } from '../scene/platforms.js';
import { MOON } from '../world/zones.js';
import { bake } from './bake';
import { DUNES, FOREST, KAMPUNG, isle } from './isle';
import { box, cyl, mat, put } from './landmarks';

type P2 = [x: number, z: number];
type Place<V> = (o: Object3D, p: V, i: number) => unknown;

function only(zone: number, build: () => void): void {
  const n = scene.children.length;
  build();
  for (const o of scene.children.slice(n) as InstancedMesh[]) if (o.isInstancedMesh) o.userData.zone = zone;
}
const many = <V>(geo: BufferGeometry, m: Material, list: V[], set: Place<V>, shadow = true): InstancedMesh => {
  const o = inst(geo, m, list, set) as InstancedMesh;
  o.castShadow = shadow;
  return o;
};
const sway = (c: string | number, much: number): Material => swayMatL(lam(c), much) as Material;
const spots = (zone: number, n: number, r: number, space: number, o?: object): P2[] => scatter(zone, n, r, space, o) as P2[];
/** One leaf: a flat, pointed ball that starts at the stem. */
function leaf(w: number, long: number, thick = 0.05): BufferGeometry {
  const g = new T.SphereGeometry(1, 10, 6);
  g.scale(w, thick, long / 2);
  g.translate(0, 0, long / 2);
  return g;
}

/* ---------- Kampung Bay ---------- */
function paddies(): void {
  const seeds: [number, number, number][] = [];
  for (let i = 0; i < 3; i++) {
    const p = zoneSpot(KAMPUNG, { clear: 5, pm: 4.4, d0: 7 }) as P2,
      a = rand(0, Math.PI),
      g: Group = new T.Group();
    g.position.set(p[0], 0, p[1]);
    g.rotation.y = a;
    scene.add(g);
    reserve(p[0], p[1], 5);
    const mud = mat('#a07c4f', { roughness: 1 });
    put(box(8.2, 0.1, 5.8), mat('#7fb9b4', { roughness: 0.12, metalness: 0.05 }), 0, 0.03, 0, g).receiveShadow = true;
    for (const z of [-2.95, 2.95]) put(box(8.7, 0.34, 0.42), mud, 0, 0.12, z, g);
    for (const x of [-4.15, 0, 4.15]) put(box(0.42, 0.34, 6.1), mud, x, 0.12, 0, g);
    for (let x = -3.6; x <= 3.61; x += 0.72)
      for (let z = -2.4; z <= 2.41; z += 0.8)
        if (Math.abs(x) > 0.35) seeds.push([p[0] + x * Math.cos(a) + z * Math.sin(a), p[1] - x * Math.sin(a) + z * Math.cos(a), i]);
    if (i === 0) {
      // a friendly scarecrow
      const s: Group = new T.Group();
      s.position.set(2, 0, 0.3);
      g.add(s);
      put(cyl(0.06, 0.06, 2.1, 8), mat('#8d5a34'), 0, 1, 0, s);
      put(cyl(0.05, 0.05, 1.7, 8), mat('#8d5a34'), 0, 1.45, 0, s).rotation.z = Math.PI / 2;
      put(cyl(0.24, 0.42, 0.9, 12), mat('#d2483f'), 0, 1.15, 0, s);
      put(new T.SphereGeometry(0.26, 16, 12), mat('#f0d9a8'), 0, 1.85, 0, s);
      put(new T.ConeGeometry(0.52, 0.34, 24), mat('#dcb768'), 0, 2.12, 0, s);
      for (const e of [-1, 1]) put(new T.SphereGeometry(0.035, 8, 6), basic('#2a1d14'), 0.09 * e, 1.89, 0.24, s);
    }
    bake(shadowed(g, true, true) as Group);
  }
  const blade = new T.ConeGeometry(0.05, 0.62, 4);
  blade.translate(0, 0.31, 0);
  const all = seeds.flatMap(([x, z, i]) => [-1, 0, 1].map(q => [x + q * 0.07, z + (q % 2) * 0.06, i, q] as const));
  many(
    blade,
    sway(0xffffff, 0.2),
    all,
    (o, [x, z, , q], i) => {
      o.position.set(x, 0.06, z);
      o.rotation.set(q * 0.22, i, q * 0.26);
      return ['#7cc94a', '#8fd65a', '#6bbb41'][i % 3];
    },
    false,
  );
}

function bananas(list: P2[]): void {
  list.forEach(([x, z]) => {
    collider(x, z, 0.4);
    W.blobs.push([x, z, 1.2]);
  });
  many(cyl(0.13, 0.2, 1.9, 10), lam('#a9bf6a') as Material, list, (o, [x, z]) => {
    o.position.set(x, 0.95, z);
  });
  const lv = list.flatMap(([x, z], i) => Array.from({ length: 7 }, (_, k) => [x, z, (k * TAU) / 7 + i, k] as const));
  many(leaf(0.34, 1.9), sway(0xffffff, 0.05), lv, (o, [x, z, a, k], i) => {
    o.position.set(x, 1.85, z);
    o.rotation.set(-0.62 + (k % 3) * 0.32, a, 0, 'YXZ');
    return i % 2 ? '#6cc04f' : '#84d060';
  });
  const fr = list.flatMap(([x, z], i) => (i % 2 ? [] : Array.from({ length: 8 }, (_, k) => [x, z, i, k] as const)));
  many(new T.SphereGeometry(0.07, 8, 6), lam('#ffd84d') as Material, fr, (o, [x, z, i, k]) => {
    o.position.set(x + Math.cos(i + k * 0.8) * 0.26, 1.42 - Math.floor(k / 4) * 0.14, z + Math.sin(i + k * 0.8) * 0.26);
    o.scale.set(0.8, 1.9, 0.8);
  });
}

/* ---------- Hornbill Forest ---------- */
function giants(list: P2[]): void {
  list.forEach(([x, z]) => {
    collider(x, z, 0.95);
    W.blobs.push([x, z, 3.6]);
  });
  const tall = list.map(() => srand(0.88, 1.14) as number),
    bark = lam('#93806a') as Material;
  many(cyl(0.42, 0.72, 11, 14), bark, list, (o, [x, z], i) => {
    o.position.set(x, 5.5 * tall[i]!, z);
    o.scale.set(tall[i]!, tall[i]!, tall[i]!);
  });
  // roots that stand out like walls
  const root = new T.CylinderGeometry(0.02, 1.15, 2.6, 4, 1);
  root.scale(1, 1, 0.13);
  root.translate(0.45, 1.3, 0);
  many(
    root,
    bark,
    list.flatMap((p, i) => [0, 1, 2, 3, 4].map(k => [p[0], p[1], (k / 5) * TAU + i, i] as const)),
    (o, [x, z, a, i]) => {
      o.position.set(x, 0, z);
      o.rotation.y = a;
      o.scale.setScalar(tall[i]!);
    },
  );
  const crown = list.flatMap((p, i) =>
    (
      [
        [0, 11.2, 0, 3],
        [1.9, 10.3, 0.7, 2.2],
        [-1.6, 10.5, 1.2, 2.1],
        [0.3, 10.1, -1.9, 2.3],
      ] as const
    ).map(([x, y, z, r]) => [p[0] + x * tall[i]!, y * tall[i]!, p[1] + z * tall[i]!, r * tall[i]!, i] as const),
  );
  many(
    aoGeo(new T.SphereGeometry(1, 20, 14), 0.5, 1.08),
    swayMatL(lam(0xffffff, { vertexColors: true }), 0.008) as Material,
    crown,
    (o, [x, y, z, r, i]) => {
      o.position.set(x, y, z);
      o.scale.set(r, r * 0.62, r);
      return ['#4fa958', '#439b50', '#5cb562', '#3b8f4b'][i % 4];
    },
    false,
  );
  // hanging vines
  const vine = new T.CylinderGeometry(0.03, 0.02, 1, 5);
  vine.translate(0, -0.5, 0);
  const vs = list.flatMap((p, i) =>
    [0, 1, 2, 3].map(
      k =>
        [
          p[0] + Math.cos(k * 1.9 + i) * 2 * tall[i]!,
          p[1] + Math.sin(k * 1.9 + i) * 2 * tall[i]!,
          1.5 + ((k * 3 + i) % 4) * 0.55,
          i,
        ] as const,
    ),
  );
  many(
    vine,
    lam('#5f9c4a') as Material,
    vs,
    (o, [x, z, len, i]) => {
      o.position.set(x, 9.8 * tall[i]!, z);
      o.scale.y = len;
    },
    false,
  );
  many(
    new T.SphereGeometry(0.13, 8, 6),
    lam(0xffffff) as Material,
    vs.flatMap(([x, z, len, i]) => [0.35, 0.62, 0.98].map((u, q) => [x, 9.8 * tall[i]! - len * u, z, q] as const)),
    (o, [x, y, z, q], i) => {
      o.position.set(x + (q - 1) * 0.06, y, z);
      o.scale.set(1.2, 0.5, 0.8);
      return i % 7 === 0 ? '#ff8fb8' : '#6fb556';
    },
    false,
  );
}

function ferns(zone: number, list: P2[]): void {
  const lv = list.flatMap(([x, z], i) => Array.from({ length: 8 }, (_, k) => [x, z, (k * TAU) / 8 + i, i] as const));
  many(
    leaf(0.13, 1.05, 0.03),
    sway(0xffffff, 0.16),
    lv,
    (o, [x, z, a, i], n) => {
      o.position.set(x, 0.05, z);
      o.rotation.set(-0.7 + (n % 2) * 0.35, a, 0, 'YXZ');
      o.scale.setScalar(0.8 + (i % 4) * 0.13);
      return zone === FOREST ? ['#58b25c', '#469f4f', '#6cc267'][n % 3] : '#8fbf62';
    },
    false,
  );
}

/** The biggest flower in the world grows in the rainforests of Malaysia and Indonesia. */
function rafflesias(): void {
  const spotted = canvasTex(128, 128, (x: CanvasRenderingContext2D) => {
    x.fillStyle = '#d2432f';
    x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 46; i++) {
      x.fillStyle = i % 3 ? '#f5b9a0' : '#f9d6c4';
      x.beginPath();
      x.arc((i * 47) % 128, (i * 83) % 128, 3 + (i % 4) * 1.6, 0, TAU);
      x.fill();
    }
  });
  const petal = mat('#ffffff', { map: spotted, roughness: 0.7 });
  spots(FOREST, 6, 1.3, 7).forEach(([x, z], i) => {
    const g: Group = new T.Group();
    g.position.set(x, 0.05, z);
    g.rotation.y = i;
    scene.add(g);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU,
        m = put(new T.SphereGeometry(0.62, 18, 10), petal, Math.cos(a) * 0.72, 0.14, Math.sin(a) * 0.72, g);
      m.scale.set(1, 0.24, 1);
      m.rotation.z = Math.cos(a) * 0.24;
      m.rotation.x = -Math.sin(a) * 0.24;
    }
    put(new T.CylinderGeometry(0.52, 0.42, 0.34, 26, 1, true), mat('#c13a28', { side: T.DoubleSide }), 0, 0.26, 0, g);
    put(new T.TorusGeometry(0.47, 0.09, 10, 26), mat('#ea6a4c'), 0, 0.43, 0, g).rotation.x = Math.PI / 2;
    put(new T.CircleGeometry(0.44, 24), mat('#7a1d18'), 0, 0.2, 0, g).rotation.x = -Math.PI / 2;
    for (let k = 0; k < 7; k++)
      put(
        new T.ConeGeometry(0.035, 0.18, 6),
        mat('#f7c58f'),
        Math.cos(k * 0.9) * (k ? 0.24 : 0),
        0.27,
        Math.sin(k * 0.9) * (k ? 0.24 : 0),
        g,
      );
    bake(shadowed(g, true, true) as Group);
    collider(x, z, 0.8);
  });
}

function hornbills(): void {
  const Z = isle(FOREST);
  for (let i = 0; i < 3; i++) {
    const g = petMesh('p-hornbill') as Group,
      w = g.userData.wings as Group[];
    g.scale.setScalar(3.4);
    scene.add(g);
    const r = 12 + i * 7,
      y = 8.5 + i * 2.4,
      sp = 0.16 + i * 0.03;
    g.position.set(Z.c[0] + r, y, Z.c[1]);
    W.anims.push((_dt: number, t: number) => {
      const a = t * sp * (i % 2 ? -1 : 1) + i * 2.1;
      g.position.set(Z.c[0] + Math.cos(a) * r, y + Math.sin(t * 0.7 + i) * 0.6, Z.c[1] + Math.sin(a) * r);
      g.rotation.y = -a + (i % 2 ? Math.PI : 0);
      // a few wing beats, then a glide
      const beat = Math.sin(t * 0.8 + i * 2) > -0.2 ? Math.sin(t * 7 + i) * 0.65 : 0.12;
      w.forEach((q, s) => (q.rotation.z = (s ? 1 : -1) * beat));
    });
  }
}

/* ---------- Golden Dunes ---------- */
function cacti(list: P2[]): void {
  list.forEach(([x, z]) => {
    collider(x, z, 0.5);
    W.blobs.push([x, z, 0.9]);
  });
  const col = (r: number, h: number): BufferGeometry =>
    new T.LatheGeometry(
      [
        [0.01, 0],
        [r * 0.86, 0],
        [r, h * 0.2],
        [r, h * 0.8],
        [r * 0.8, h * 0.93],
        [r * 0.42, h * 0.99],
        [0.01, h],
      ].map(([a, b]) => new T.Vector2(a, b)),
      12,
    );
  const green = lam(0xffffff) as Material,
    size = list.map(() => srand(0.8, 1.35) as number),
    tint = ['#4fa564', '#5bb06c', '#44985a'];
  many(col(0.3, 2.5), green, list, (o, [x, z], i) => {
    o.position.set(x, 0, z);
    o.scale.setScalar(size[i]!);
    return tint[i % 3];
  });
  const arms = list.flatMap(([x, z], i) => (i % 4 === 3 ? [[x, z, i, -1] as const] : [[x, z, i, -1] as const, [x, z, i, 1] as const]));
  many(col(0.17, 1), green, arms, (o, [x, z, i, s]) => {
    const k = size[i]!,
      a = i * 1.7;
    o.position.set(x + Math.cos(a) * 0.62 * s * k, (s > 0 ? 1.05 : 1.35) * k, z + Math.sin(a) * 0.62 * s * k);
    o.scale.setScalar(k);
    return tint[i % 3];
  });
  many(new T.SphereGeometry(0.17, 10, 8), green, arms, (o, [x, z, i, s]) => {
    const k = size[i]!,
      a = i * 1.7;
    o.position.set(x + Math.cos(a) * 0.44 * s * k, (s > 0 ? 1.08 : 1.38) * k, z + Math.sin(a) * 0.44 * s * k);
    o.scale.set(1.9 * k, 0.95 * k, 0.95 * k);
    o.rotation.y = -a;
    return tint[i % 3];
  });
  many(new T.SphereGeometry(0.13, 10, 8), lam(0xffffff) as Material, list, (o, [x, z], i) => {
    o.position.set(x, 2.52 * size[i]!, z);
    o.scale.y = 0.7;
    return ['#ff7aa8', '#ffd35c', '#ff8f5c'][i % 3];
  });
}

function sandHills(): void {
  const Z = isle(DUNES),
    list: [number, number, number][] = [];
  for (let i = 0; i < 44 && list.length < 14; i++) {
    const a = (i / 44) * TAU + 0.12,
      r = 3 + ((i * 7) % 5) * 0.6,
      x = Z.c[0] + Math.cos(a) * (Z.r - r * 0.72),
      z = Z.c[1] + Math.sin(a) * (Z.r - r * 0.72);
    if ((W.path as P2[]).some(p => Math.hypot(p[0] - x, p[1] - z) < r + 2.2)) continue;
    if (list.some(q => Math.hypot(q[0] - x, q[1] - z) < (q[2] + r) * 0.72)) continue;
    if ((W.res as [number, number, number][]).some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + r * 0.9)) continue;
    list.push([x, z, r]);
    collider(x, z, r * 0.84);
    reserve(x, z, r);
  }
  many(
    aoGeo(new T.SphereGeometry(1, 28, 14, 0, TAU, 0, Math.PI / 2), 0.82, 1.06),
    lam(0xffffff, { vertexColors: true }) as Material,
    list,
    (o, [x, z, r], i) => {
      o.position.set(x, -0.05, z);
      o.scale.set(r * 1.12, r * 0.3, r * 0.88);
      o.rotation.y = i * 1.9;
      return ['#f2c97c', '#efc070', '#f6d38f'][i % 3];
    },
  );
}

/** Bones of a very old animal, half buried. */
function ribs(): void {
  const [p] = spots(DUNES, 1, 2.4, 6);
  if (!p) return;
  const g: Group = new T.Group(),
    bone = mat('#fff4dc', { roughness: 0.5 });
  g.position.set(p[0], 0, p[1]);
  g.rotation.y = 0.7;
  scene.add(g);
  for (let i = 0; i < 5; i++) {
    const r = 1.35 - Math.abs(i - 2) * 0.2;
    put(new T.TorusGeometry(r, 0.09, 8, 22, Math.PI), bone, 0, 0.02, (i - 2) * 0.62, g);
  }
  const spine = put(cyl(0.12, 0.12, 3.2, 10), bone, 0, 1.36, 0, g);
  spine.rotation.x = Math.PI / 2;
  put(new T.SphereGeometry(0.5, 18, 14), bone, 0, 0.55, 2.4, g).scale.set(0.9, 0.85, 1.3);
  for (const s of [-1, 1]) put(new T.SphereGeometry(0.13, 12, 8), basic('#6b4a2c'), 0.26 * s, 0.7, 2.86, g);
  bake(shadowed(g, true, true) as Group);
  collider(p[0], p[1], 1.7);
}

/* ---------- Moon Harbour ---------- */
function craters(): void {
  const list = spots(MOON, 17, 1.8, 4.6).map(([x, z], i) => [x, z, 0.8 + ((i * 5) % 7) * 0.2] as const);
  many(new T.TorusGeometry(1, 0.2, 10, 30), lam(0xffffff) as Material, list, (o, [x, z, r], i) => {
    o.position.set(x, 0, z);
    o.rotation.x = -Math.PI / 2;
    o.scale.set(r, r, 0.9);
    return ['#d6d3ea', '#cbc8e2', '#bfbbd9'][i % 3];
  });
  const floor = new T.CircleGeometry(1, 28);
  floor.rotateX(-Math.PI / 2);
  many(
    floor,
    lam('#a5a1c6') as Material,
    list,
    (o, [x, z, r]) => {
      o.position.set(x, 0.035, z);
      o.scale.set(r * 0.95, 1, r * 0.95);
    },
    false,
  );
}

function moonGarden(): void {
  const cr = spots(MOON, 16, 0.8, 3.2);
  cr.forEach(([x, z]) => collider(x, z, 0.5));
  many(
    new T.OctahedronGeometry(0.62, 0),
    std(0xffffff, { roughness: 0.12, metalness: 0.15, flatShading: true, emissive: 0x5a3fb0, emissiveIntensity: 0.35 }) as Material,
    cr,
    (o, [x, z], i) => {
      o.position.set(x, 0.62, z);
      o.scale.set(0.62, 1.7 + (i % 3) * 0.3, 0.62);
      o.rotation.set((i % 5) * 0.08 - 0.16, i, (i % 4) * 0.08 - 0.12);
      return ['#c9b6ff', '#a8e4ff', '#ffc6ec', '#fff0b0'][i % 4];
    },
  );
  const sh = spots(MOON, 24, 0.4, 1.9);
  many(cyl(0.05, 0.08, 0.5, 8), lam('#f0ecff') as Material, sh, (o, [x, z]) => {
    o.position.set(x, 0.25, z);
  });
  many(
    new T.SphereGeometry(0.27, 14, 8, 0, TAU, 0, Math.PI / 2),
    std(0xffffff, { roughness: 0.4, emissive: 0x1f8f8f, emissiveIntensity: 0.55 }) as Material,
    sh,
    (o, [x, z], i) => {
      o.position.set(x, 0.46, z);
      o.scale.y = 0.8;
      return ['#8ff0dc', '#a8d8ff', '#d9b8ff'][i % 3];
    },
  );
}

export function farPlants(): void {
  sandHills();
  only(KAMPUNG, () => {
    paddies();
    treesPalm(spots(KAMPUNG, 11, 1.2, 4.2), true);
    bananas(spots(KAMPUNG, 12, 1, 3));
    bushes(spots(KAMPUNG, 12, 0.8, 2.6), ['#6cc05c', '#7fce6a', '#5cb350']);
  });
  only(FOREST, () => {
    giants(spots(FOREST, 12, 1.9, 6.4));
    rafflesias();
    treesPalm(spots(FOREST, 8, 1, 3.6), false);
    ferns(FOREST, spots(FOREST, 54, 0.6, 1.6));
    bushes(spots(FOREST, 14, 0.8, 2.6), ['#4fa958', '#5cb562', '#439b50']);
    rocks(spots(FOREST, 9, 0.7, 3), ['#8b9490', '#7a837f'], 1.15);
  });
  hornbills();
  only(DUNES, () => {
    treesPalm(spots(DUNES, 9, 1.1, 3.6), true);
    cacti(spots(DUNES, 20, 0.9, 3));
    ribs();
    rocks(spots(DUNES, 12, 0.8, 3), ['#d9a05a', '#c98f4c', '#e6b673'], 1.35);
  });
  only(MOON, () => {
    craters();
    moonGarden();
    rocks(spots(MOON, 12, 0.7, 3), ['#aeaacb', '#9c98bd', '#c0bdd8'], 1.2);
  });
}
