/* The animals of the second chapter: water buffalo, orangutans, camels and the moon friends.
   `farBaby` draws the small lost ones and their parent, `farAnimal` the ones that walk about. */
import type { Group, Material, Mesh } from 'three';
import { TAU } from '../core/helpers.js';
import { T, add, basic, shadowed, std } from '../three/core.js';
import { bake, live } from './bake';

export const FAR_KINDS = ['buffalo', 'orangutan', 'camel', 'alien'];

type Scale = [x: number, y: number, z: number];
const skin = (c: string, rough = 0.6): Material => std(c, { roughness: rough }) as Material;

/** A ball that can be squashed: most of these animals are made of them. */
function ball(par: Group, m: Material, r: number, x: number, y: number, z: number, s: Scale = [1, 1, 1], detail = 18): Mesh {
  const o = add(new T.SphereGeometry(r, detail, Math.round(detail * 0.75)), m, x, y, z, par) as Mesh;
  o.scale.set(...s);
  return o;
}

function eyes(head: Group, x: number, y: number, z: number, r: number): void {
  for (const s of [-1, 1]) {
    ball(head, basic('#181310'), r, x * s, y, z, [1, 1, 1], 10);
    ball(head, basic('#ffffff'), r * 0.36, x * s + r * 0.3, y + r * 0.4, z + r * 0.8, [1, 1, 1], 8);
  }
}

/** A curved horn or tail through a few points. */
function tube(par: Group, m: Material, pts: Scale[], r: number, thin = 0.35): void {
  const path = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)));
  for (let i = 0; i < 9; i++) {
    const a = path.getPoint(i / 9),
      b = path.getPoint((i + 1) / 9),
      w = r * (1 - (1 - thin) * (i / 8));
    const o = add(
      new T.CylinderGeometry(w * 0.94, w, a.distanceTo(b) * 1.12, 9),
      m,
      (a.x + b.x) / 2,
      (a.y + b.y) / 2,
      (a.z + b.z) / 2,
      par,
    );
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  }
}

/** A leg with a knee, so the walk of the old animals fits these too. */
function leg(par: Group, x: number, y: number, z: number, len: number, r: number, m: Material, foot: Material): Group {
  const p: Group = new T.Group();
  p.position.set(x, y, z);
  par.add(p);
  add(new T.CylinderGeometry(r, r * 0.78, len / 2, 12), m, 0, -len / 4, 0, p);
  ball(p, m, r * 0.8, 0, -len / 2, 0, [1, 1, 1], 10);
  const knee: Group = new T.Group();
  knee.position.y = -len / 2;
  p.add(knee);
  p.userData.knee = knee;
  add(new T.CylinderGeometry(r * 0.72, r * 0.66, len / 2, 12), m, 0, -len / 4, 0, knee);
  add(new T.CylinderGeometry(r * 0.76, r * 0.86, r * 0.9, 12), foot, 0, -len / 2 + r * 0.45, 0.01, knee);
  return p;
}
const fourLegs = (b: Group, dx: number, y: number, dz: number, len: number, r: number, m: Material, foot: Material): Group[] =>
  (
    [
      [-dx, dz],
      [dx, -dz],
      [dx, dz],
      [-dx, -dz],
    ] as const
  ).map(([x, z]) => leg(b, x, y, z, len, r, m, foot));

/* ---------- small ones ---------- */
export function farBaby(kind: string, b: Group): void {
  const M = {
    buffalo: ['#7d7f8e', '#a3a5b3', '#f0d9b8'],
    orangutan: ['#d9703a', '#f0c4a0', '#b9541f'],
    camel: ['#e0ac6a', '#f3d3a4', '#a8743c'],
    alien: ['#7fd8b4', '#d3f7e6', '#7a57c9'],
  }[kind] ?? ['#7fd8b4', '#d3f7e6', '#7a57c9'];
  const main = skin(M[0]!),
    pale = skin(M[1]!),
    third = skin(M[2]!);
  const head: Group = new T.Group();
  head.position.set(0, 0.72, 0.08);
  b.add(head);
  ball(b, main, 0.32, 0, 0.33, 0, [1, 0.92, 1.08]);
  ball(head, main, 0.25, 0, 0, 0);
  if (kind === 'buffalo') {
    ball(head, pale, 0.15, 0, -0.09, 0.19, [1.15, 0.8, 0.8], 14);
    for (const s of [-1, 1]) {
      tube(
        head,
        third,
        [
          [0.12 * s, 0.17, 0],
          [0.27 * s, 0.24, -0.02],
          [0.34 * s, 0.36, 0.02],
        ],
        0.05,
      );
      ball(head, main, 0.09, 0.28 * s, 0.06, -0.02, [1.4, 0.7, 0.5], 12);
      ball(head, basic('#4a4048'), 0.02, 0.05 * s, -0.08, 0.32, [1, 1, 1], 8);
    }
    ball(head, skin('#4b4d5c'), 0.09, 0, 0.23, 0.05, [1.3, 0.7, 1], 12);
  }
  if (kind === 'orangutan') {
    ball(b, pale, 0.2, 0, 0.32, 0.18, [1, 1.05, 0.7], 14);
    ball(head, pale, 0.19, 0, -0.03, 0.1, [1.1, 1, 0.85], 16);
    ball(head, pale, 0.1, 0, -0.1, 0.22, [1.25, 0.8, 0.8], 12);
    for (const s of [-1, 1]) ball(head, pale, 0.07, 0.25 * s, 0, 0, [0.6, 1, 0.8], 10);
    [0, 1, 2].forEach(i => (ball(head, third, 0.07, (i - 1) * 0.07, 0.24, 0, [0.6, 1.5, 0.6], 10).rotation.z = (1 - i) * 0.4));
    for (const s of [-1, 1]) {
      const arm = ball(b, main, 0.11, 0.33 * s, 0.34, 0.06, [0.75, 2, 0.8], 12);
      arm.rotation.z = 0.35 * s;
      ball(b, pale, 0.08, 0.41 * s, 0.13, 0.1, [1, 1, 1], 10);
    }
  }
  if (kind === 'camel') {
    ball(b, main, 0.17, 0, 0.6, -0.12, [0.85, 1, 0.9], 14);
    ball(b, third, 0.1, 0, 0.74, -0.12, [0.9, 0.7, 0.9], 12);
    head.position.set(0, 0.84, 0.2);
    ball(b, main, 0.14, 0, 0.6, 0.18, [0.9, 1.6, 0.9], 14);
    ball(head, pale, 0.14, 0, -0.08, 0.18, [1, 0.85, 1.1], 14);
    ball(head, third, 0.1, 0, 0.21, -0.02, [1.1, 0.7, 1], 12);
    for (const s of [-1, 1]) ball(head, main, 0.07, 0.2 * s, 0.17, -0.04, [0.7, 1.2, 0.6], 10);
  }
  if (kind === 'alien') {
    ball(b, pale, 0.2, 0, 0.3, 0.17, [1, 1, 0.7], 14);
    for (const s of [-1, 1]) {
      tube(
        head,
        main,
        [
          [0.09 * s, 0.2, 0],
          [0.13 * s, 0.34, 0],
          [0.2 * s, 0.42, 0.02],
        ],
        0.022,
        0.8,
      );
      ball(head, std('#ffd95a', { emissive: 0xffb300, emissiveIntensity: 0.6 }), 0.055, 0.21 * s, 0.44, 0.02, [1, 1, 1], 10);
      ball(b, main, 0.09, 0.31 * s, 0.36, 0.06, [0.7, 1.5, 0.7], 10);
    }
  }
  if (kind !== 'orangutan')
    for (const s of [-1, 1])
      for (const z of [-0.14, 0.16]) ball(b, kind === 'alien' ? main : third, 0.085, 0.15 * s, 0.06, z, [1, 0.75, 1.1], 10);
  else for (const s of [-1, 1]) ball(b, third, 0.1, 0.15 * s, 0.06, 0.12, [1, 0.6, 1.4], 10);
  eyes(head, 0.095, 0.05, kind === 'camel' ? 0.2 : 0.23, 0.036);
  for (const s of [-1, 1]) ball(head, skin('#ff9d8f'), 0.045, 0.16 * s, -0.045, 0.19, [1, 0.6, 0.5], 10);
}

/* ---------- grown ones that walk about ---------- */
export function farAnimal(kind: string, k: number): Group {
  const g: Group = new T.Group(),
    b: Group = new T.Group(),
    head: Group = new T.Group();
  g.add(b);
  b.add(head);
  const hoof = skin('#2f2b33', 0.5);

  if (kind === 'buffalo') {
    const fur = skin(['#6f7280', '#7d8090', '#666976'][k % 3]!, 0.75),
      pale = skin('#a6a8b5', 0.75),
      horn = skin('#e8d6b4', 0.45);
    ball(b, fur, 0.6, 0, 1.22, 0, [0.82, 0.8, 1.38], 24);
    ball(b, fur, 0.46, 0, 1.36, 0.42, [0.86, 0.86, 0.86], 20);
    ball(b, pale, 0.42, 0, 0.98, 0.05, [0.9, 0.55, 1.4], 18);
    head.position.set(0, 1.32, 0.92);
    ball(head, fur, 0.27, 0, 0, 0.12, [0.9, 1, 1.1], 20);
    ball(head, pale, 0.2, 0, -0.15, 0.34, [1.05, 0.8, 0.95], 16);
    ball(head, skin('#585b69', 0.9), 0.1, 0, 0.21, 0.1, [1.5, 0.6, 1.1], 14);
    for (const s of [-1, 1]) {
      // long horns that sweep out and back
      tube(
        head,
        horn,
        [
          [0.16 * s, 0.17, 0.04],
          [0.46 * s, 0.2, -0.04],
          [0.74 * s, 0.38, -0.14],
          [0.72 * s, 0.62, -0.2],
        ],
        0.075,
        0.25,
      );
      const ear = ball(head, fur, 0.13, 0.36 * s, 0.02, 0.02, [1.5, 0.55, 0.7], 12);
      ear.rotation.z = -0.3 * s;
      ball(head, hoof, 0.028, 0.08 * s, -0.12, 0.52, [1, 1, 1], 8);
    }
    eyes(head, 0.19, 0.03, 0.32, 0.042);
    const tail = ball(b, fur, 0.055, 0, 1.06, -0.86, [0.7, 5, 0.7], 10);
    ball(b, hoof, 0.08, 0, 0.78, -0.88, [0.8, 1.4, 0.8], 10);
    g.userData = { quad: 1, head, tail, legs: fourLegs(b, 0.3, 0.86, 0.5, 0.86, 0.13, fur, hoof) };
  }

  if (kind === 'camel') {
    const c = ['#d9a35f', '#e3b374', '#c98f4e', '#dcaa68'][k % 4]!,
      fur = skin(c, 0.8),
      wool = skin('#a8743c', 0.95),
      pale = skin('#f1d6ae', 0.8);
    ball(b, fur, 0.55, 0, 1.72, 0, [0.8, 0.78, 1.42], 24);
    ball(b, fur, 0.38, 0, 2.1, -0.08, [0.8, 1.05, 0.95], 20);
    ball(b, wool, 0.22, 0, 2.42, -0.08, [0.9, 0.7, 0.95], 16);
    // a woven blanket with tassels
    ball(b, skin(['#d2483f', '#2f8f9d', '#7a4fb0', '#e0862f'][k % 4]!, 0.85), 0.42, 0, 2.02, -0.08, [0.92, 0.95, 0.72], 20);
    for (let i = 0; i < 6; i++)
      ball(b, skin('#ffd35c'), 0.04, (i % 2 ? 1 : -1) * 0.42, 1.72, -0.34 + Math.floor(i / 2) * 0.26, [1, 1.5, 1], 8);
    head.position.set(0, 1.84, 0.66);
    tube(
      head,
      fur,
      [
        [0, -0.06, -0.02],
        [0, 0.1, 0.42],
        [0, 0.5, 0.6],
        [0, 0.88, 0.6],
      ],
      0.2,
      0.62,
    );
    const face: Group = new T.Group();
    face.position.set(0, 0.96, 0.68);
    head.add(face);
    ball(face, fur, 0.19, 0, 0, 0.02, [0.85, 0.9, 1.25], 18);
    ball(face, pale, 0.14, 0, -0.07, 0.24, [0.95, 0.8, 1.05], 14);
    ball(face, wool, 0.12, 0, 0.15, -0.06, [1, 0.8, 1], 12);
    for (const s of [-1, 1]) {
      ball(face, fur, 0.07, 0.14 * s, 0.16, -0.1, [0.6, 1.3, 0.6], 10);
      ball(face, hoof, 0.018, 0.045 * s, -0.04, 0.38, [1, 1, 1], 8);
    }
    eyes(face, 0.13, 0.05, 0.14, 0.036);
    const tail = ball(b, wool, 0.05, 0, 1.5, -0.82, [0.7, 4.4, 0.7], 10);
    g.userData = { quad: 1, head, tail, legs: fourLegs(b, 0.27, 1.42, 0.5, 1.42, 0.11, fur, hoof) };
  }

  if (kind === 'orangutan') {
    const fur = skin(['#d2662f', '#bf5a28', '#e07a3c'][k % 3]!, 0.95),
      face = skin('#e9bd9a', 0.7),
      dark = skin('#b86b45', 0.8);
    ball(b, fur, 0.5, 0, 0.78, 0, [0.95, 1.1, 0.85], 22);
    ball(b, face, 0.32, 0, 0.72, 0.24, [0.95, 1.05, 0.6], 18);
    head.position.set(0, 1.45, 0.12);
    ball(head, fur, 0.34, 0, 0.03, -0.04, [1, 1, 0.95], 20);
    ball(head, face, 0.27, 0, -0.03, 0.12, [1.1, 0.95, 0.8], 18);
    ball(head, face, 0.15, 0, -0.13, 0.31, [1.25, 0.8, 0.75], 14);
    // shaggy hair on top, and the wide cheeks of a grown male on one of them
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      ball(head, fur, 0.12, Math.cos(a) * 0.17, 0.28, Math.sin(a) * 0.13 - 0.05, [0.8, 1.2, 0.8], 10);
    }
    for (const s of [-1, 1]) {
      if (k === 0) ball(head, dark, 0.17, 0.27 * s, -0.02, 0.13, [0.85, 1.25, 0.42], 16);
      else ball(head, face, 0.08, 0.34 * s, 0.02, -0.02, [0.6, 1, 0.8], 10);
      ball(head, basic('#5b3526'), 0.018, 0.035 * s, -0.09, 0.43, [1, 1, 1], 8);
      // long arms that reach the ground
      const arm: Group = new T.Group();
      arm.position.set(0.42 * s, 1.1, 0.06);
      arm.rotation.z = 0.24 * s;
      b.add(arm);
      ball(arm, fur, 0.15, 0, -0.42, 0, [0.85, 3.1, 0.9], 14);
      ball(arm, face, 0.11, 0, -0.93, 0.05, [1, 0.8, 1.2], 12);
      ball(b, fur, 0.18, 0.24 * s, 0.26, 0.1, [0.9, 1.3, 1], 14);
      ball(b, face, 0.13, 0.26 * s, 0.07, 0.26, [0.85, 0.5, 1.5], 12);
    }
    eyes(head, 0.1, 0.06, 0.32, 0.036);
    g.userData = {};
  }

  if (kind === 'alien') {
    const c = ['#7fd8b4', '#8fb8f5', '#f3a6c8', '#f7cf6b', '#b79df0'][k % 5]!,
      body = skin(c, 0.45),
      pale = skin('#f7f3ff', 0.5),
      lamp = std('#ffe27a', { emissive: 0xffb300, emissiveIntensity: 0.7 });
    ball(b, body, 0.42, 0, 0.52, 0, [1, 1.08, 0.95], 22);
    ball(b, pale, 0.28, 0, 0.46, 0.2, [0.95, 1, 0.7], 16);
    head.position.set(0, 1.1, 0.04);
    ball(head, body, 0.36, 0, 0, 0, [1.12, 0.95, 1], 22);
    const many = k % 3 === 1;
    if (many) {
      ball(head, basic('#ffffff'), 0.15, 0, 0.05, 0.27, [1, 1, 0.7], 16);
      ball(head, basic('#2c2350'), 0.075, 0, 0.05, 0.36, [1, 1, 0.6], 12);
    } else eyes(head, 0.14, 0.05, 0.32, 0.055);
    const smile = add(new T.TorusGeometry(0.08, 0.016, 8, 16, Math.PI), basic('#5a3a5c'), 0, -0.09, 0.34, head);
    smile.rotation.z = Math.PI;
    for (const s of many ? [0] : [-1, 1]) {
      tube(
        head,
        body,
        [
          [0.12 * s, 0.3, 0],
          [0.16 * s, 0.48, 0],
          [0.26 * s, 0.6, 0.02],
        ],
        0.03,
        0.8,
      );
      ball(head, lamp, 0.075, 0.27 * s, 0.63, 0.02, [1, 1, 1], 12);
    }
    for (const s of [-1, 1]) {
      const arm = ball(b, body, 0.1, 0.44 * s, 0.6, 0.05, [0.75, 1.9, 0.8], 12);
      arm.rotation.z = 0.6 * s;
      ball(b, body, 0.13, 0.19 * s, 0.07, 0.08, [1, 0.6, 1.35], 12);
    }
    g.userData = {};
  }
  // the parts that move keep their own groups
  shadowed(g);
  const { legs = [], tail } = g.userData as { legs?: Group[]; tail?: Mesh };
  if (tail) live(tail);
  const joints = legs.flatMap(l => [l.userData.knee as Group, l]);
  for (const j of [...joints, head]) {
    bake(j);
    live(j);
  }
  bake(b);
  return g;
}
