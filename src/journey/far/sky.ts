/* What the second chapter adds to the sky and the sea: kites, lantern boats, planets and a comet.
   Each one arrives with a level of World Magic; near Moon Harbour the planets are always there. */
import type { Group, InstancedMesh, Material, Mesh, Sprite } from 'three';
import { TAU, clamp, smooth } from '../core/helpers.js';
import { MODE } from '../core/play-styles.js';
import { T, add, basic, canvasTex, dummy, glowTex, inst, scene, sprite, std } from '../three/core.js';
import { MOON, Y_W } from '../world/zones.js';
import { ISLES, isle } from './isle';
import { WAU, wau } from './landmarks';

/** 0 far from the moon, 1 on it. Its sky is always dark and full of stars. */
export function farNight(x: number | null, z: number | null, zone: number): number {
  if (x == null || z == null) return 0;
  const Z = isle(zone),
    d = Math.hypot(x - Z.c[0], z - Z.c[1]) - Z.r;
  return 1 - (smooth(6, 52, d) as number);
}

/* ---------- planets ---------- */
interface Planet {
  g: Group;
  dir: [number, number, number];
  mats: Material[];
}
let planets: Planet[] | null = null;

const globe = (paint: (x: CanvasRenderingContext2D) => void) =>
  basic('#ffffff', { map: canvasTex(256, 128, paint), transparent: true, fog: false, depthWrite: false }) as Material;

function buildPlanets(): Planet[] {
  const shade = (x: CanvasRenderingContext2D) => {
    const g = x.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, 'rgba(255,255,255,.28)');
    g.addColorStop(0.5, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(20,10,60,.45)');
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 128);
  };
  const bands = (cols: string[]) => (x: CanvasRenderingContext2D) => {
    cols.forEach((c, i) => {
      x.fillStyle = c;
      x.fillRect(0, (i * 128) / cols.length, 256, 128 / cols.length + 1);
    });
    shade(x);
  };
  const blue = (x: CanvasRenderingContext2D) => {
    x.fillStyle = '#4aa8e8';
    x.fillRect(0, 0, 256, 128);
    x.fillStyle = '#6cc56a';
    for (let i = 0; i < 14; i++) {
      x.beginPath();
      x.ellipse((i * 61) % 256, 24 + ((i * 37) % 84), 14 + (i % 4) * 7, 8 + (i % 3) * 5, i, 0, TAU);
      x.fill();
    }
    x.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 0; i < 12; i++) x.fillRect((i * 53) % 256, 14 + ((i * 29) % 100), 26 + (i % 3) * 12, 4);
    shade(x);
  };
  const make = (r: number, m: Material, dir: Planet['dir'], ring?: string[]): Planet => {
    const g: Group = new T.Group(),
      ball = add(new T.SphereGeometry(r, 36, 24), m, 0, 0, 0, g) as Mesh,
      mats = [m];
    ball.renderOrder = -8;
    if (ring) {
      ring.forEach((c, i) => {
        const rm = basic(c, { side: T.DoubleSide, transparent: true, fog: false, depthWrite: false }) as Material;
        const q = add(new T.RingGeometry(r * (1.32 + i * 0.24), r * (1.52 + i * 0.24), 64), rm, 0, 0, 0, g) as Mesh;
        q.rotation.x = Math.PI / 2 - 0.38;
        q.renderOrder = -7;
        mats.push(rm);
      });
      g.rotation.z = 0.32;
    }
    g.visible = false;
    scene.add(g);
    return { g, dir, mats };
  };
  return [
    make(
      21,
      globe(bands(['#f7dba7', '#efc27d', '#f9e6bd', '#e2ac62', '#f3d197', '#d99c55'])),
      [-0.62, 0.5, -0.6],
      ['#f3dcae', '#d9b27a', '#f7e8c8'],
    ),
    make(13, globe(blue), [0.66, 0.36, -0.66]),
    make(7, globe(bands(['#e8744f', '#d65f3f', '#ef8a62', '#cc5537'])), [0.12, 0.72, -0.68]),
    make(9, globe(bands(['#8fd0f0', '#7abce8', '#a6e0f5'])), [0.1, 0.42, 0.9]),
  ];
}

/* ---------- a comet ---------- */
let comet: { head: Sprite; tail: Mesh; at: number } | null = null;
function buildComet(): NonNullable<typeof comet> {
  const tail = add(
    new T.PlaneGeometry(90, 13),
    basic('#ffffff', {
      map: canvasTex(256, 32, (x: CanvasRenderingContext2D) => {
        const g = x.createLinearGradient(0, 0, 256, 0);
        g.addColorStop(0, 'rgba(160,220,255,0)');
        g.addColorStop(0.75, 'rgba(190,235,255,.55)');
        g.addColorStop(1, 'rgba(255,255,255,1)');
        x.fillStyle = g;
        x.beginPath();
        x.moveTo(0, 16);
        x.quadraticCurveTo(180, 0, 256, 13);
        x.lineTo(256, 19);
        x.quadraticCurveTo(180, 32, 0, 16);
        x.fill();
      }),
      transparent: true,
      fog: false,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    }),
  ) as Mesh;
  const head = sprite(glowTex(190, 235, 255), 20, { fog: false, blending: T.AdditiveBlending }) as Sprite;
  tail.renderOrder = head.renderOrder = -6;
  tail.visible = head.visible = false;
  scene.add(head);
  return { head, tail, at: 6 };
}

/* ---------- kites over every island, and lantern boats around them ---------- */
let kites: { g: Group; c: [number, number]; r: number; y: number; ph: number }[] | null = null;
function buildKites(): NonNullable<typeof kites> {
  return ISLES.filter((_, i) => i !== 8 && i !== MOON).map((Z, i) => {
    const g = wau(WAU[i % WAU.length]!);
    g.scale.setScalar(2.1);
    scene.add(g);
    return { g, c: Z.c, r: Z.r * 0.55, y: 17 + (i % 3) * 3, ph: i * 1.7 };
  });
}
let boats: { m: InstancedMesh; hull: InstancedMesh; glow: Sprite[]; at: [number, number, number][] } | null = null;
function buildLanterns(): NonNullable<typeof boats> {
  const at: [number, number, number][] = ISLES.flatMap((Z, i) =>
    [0, 1, 2, 3].map(k => {
      const a = i * 0.9 + k * 1.7;
      return [Z.c[0] + Math.cos(a) * (Z.r + 8 + k * 2.2), Z.c[1] + Math.sin(a) * (Z.r + 8 + k * 2.2), a] as [number, number, number];
    }),
  );
  const m = inst(
      new T.CylinderGeometry(0.34, 0.42, 0.62, 8),
      std('#ff9a4d', { emissive: 0xff7a1f, emissiveIntensity: 0.25, roughness: 0.5 }),
      at,
      () => undefined,
    ) as InstancedMesh,
    hull = inst(new T.CylinderGeometry(0.72, 0.46, 0.24, 8), std('#fff3dc', { roughness: 0.6 }), at, () => undefined) as InstancedMesh;
  m.castShadow = hull.castShadow = false;
  const glow = at.map(() => {
    const s = sprite(glowTex(255, 180, 90), 3, { blending: T.AdditiveBlending, opacity: 0 }) as Sprite;
    scene.add(s);
    return s;
  });
  return { m, hull, glow, at };
}

/** Called whenever the magic level changes. */
export function farMagic(level: number): void {
  if (level >= 9) kites ??= buildKites();
  if (level >= 10) boats ??= buildLanterns();
  if (level >= 11) planets ??= buildPlanets();
  if (level >= 12) comet ??= buildComet();
  magic = level;
}
let magic = 0,
  boatT = 0;

/** `near` is how close the child is to the moon, from 0 to 1. */
export function farSky(dt: number, t: number, night: number, cx: number, cz: number, near: number): void {
  const life = !!MODE().life;
  if (near > 0.02) planets ??= buildPlanets();
  if (planets) {
    const show = Math.max(near, magic >= 11 ? night * 0.9 : 0);
    planets.forEach((p, i) => {
      p.g.visible = show > 0.02;
      if (!p.g.visible) return;
      p.mats.forEach(m => (m.opacity = show * (i === 3 ? 0.85 : 1)));
      p.g.position.set(cx + p.dir[0] * 262, 6 + p.dir[1] * 262, cz + p.dir[2] * 262);
      p.g.rotation.y = t * 0.02 * (i + 1);
    });
  }
  if (comet) {
    comet.at -= dt;
    if (comet.at < -9) comet.at = 34;
    const u = clamp(-comet.at / 9, 0, 1) as number,
      show = life ? Math.sin(u * Math.PI) * clamp(night * 1.4, 0, 1) : 0;
    comet.head.visible = comet.tail.visible = show > 0.02;
    if (show > 0.02) {
      const x = cx - 190 + u * 380,
        y = 150 - u * 46;
      comet.head.position.set(x, y, cz - 205);
      comet.tail.position.set(x - 44, y + 5.4, cz - 205);
      comet.tail.rotation.z = -0.12;
      comet.head.material.opacity = show;
      (comet.tail.material as Material).opacity = show;
    }
  }
  kites?.forEach((k, i) => {
    k.g.visible = life && Math.hypot(k.c[0] - cx, k.c[1] - cz) < 260;
    if (!k.g.visible) return;
    const a = k.ph + Math.sin(t * 0.13 + i) * 0.9;
    k.g.position.set(k.c[0] + Math.cos(a) * k.r, k.y + Math.sin(t * 0.5 + i) * 1.4, k.c[1] + Math.sin(a) * k.r);
    k.g.rotation.set(-0.45, Math.sin(t * 0.2 + i) * 0.6, Math.sin(t * 0.8 + i) * 0.18);
    (k.g.userData.tails as Mesh[]).forEach((m, q) => (m.rotation.z = Math.sin(t * 3 + q * 2 + i) * 0.25));
  });
  if (boats && (boatT -= dt) <= 0) {
    boatT = 1 / 20;
    const o = dummy.o ?? (dummy.o = new T.Object3D());
    boats.at.forEach(([x, z, a], i) => {
      const y = Y_W + Math.sin(t * 1.2 + i) * 0.06,
        d = Math.hypot(x - cx, z - cz) < 170;
      o.position.set(x, y + 0.46, z);
      o.rotation.set(Math.sin(t + i) * 0.05, a + t * 0.05, 0);
      o.scale.setScalar(d ? 1 : 0.0001);
      o.updateMatrix();
      boats!.m.setMatrixAt(i, o.matrix);
      o.position.y = y + 0.08;
      o.updateMatrix();
      boats!.hull.setMatrixAt(i, o.matrix);
      const g = boats!.glow[i]!;
      g.visible = d && night > 0.08;
      g.position.set(x, y + 0.6, z);
      g.material.opacity = night * (0.6 + Math.sin(t * 3 + i * 2) * 0.12);
    });
    boats.m.instanceMatrix.needsUpdate = boats.hull.instanceMatrix.needsUpdate = true;
    (boats.m.material as unknown as { emissiveIntensity: number }).emissiveIntensity = 0.25 + night * 0.9;
  }
}
