/* Trees for every 3D place. A tree between the camera and the buddy ducks down and comes back when the buddy has passed. */
import type * as Three from 'three';
import type { T3 } from './canvas';
import { ball, joined } from './shapes';

interface Stand {
  x: number;
  z: number;
  /** how wide and how high */
  r: number;
  top: number;
  /** 1 is standing, 0 is gone */
  k: number;
  set(k: number): void;
}
interface Woods {
  T: T3;
  scene: Three.Scene;
  camera: Three.Camera;
  p: { trees: string[]; tree2: number; trunk: string };
  tcol?: [x: number, z: number, r: number][];
  stands?: Stand[];
}

export function plant(w: Woods, list: [x: number, z: number][], y0: number): void {
  const { T, p, scene } = w;
  w.tcol = (w.tcol ?? []).concat(list.map(([x, z]) => [x, z, 1.1]));
  w.stands ??= [];
  const leaves = (): Three.MeshLambertMaterial => new T.MeshLambertMaterial({ color: 0xffffff, emissive: p.tree2 }),
    bark = new T.MeshLambertMaterial({ color: p.trunk }),
    trunk = new T.CylinderGeometry(0.13, 0.2, 1, 10).translate(0, 0.5, 0),
    // a round tree of four puffs, and a fir with three skirts
    kinds = [
      joined(T, [
        ball(T, 0.92, 0, 1.72, 0, 18),
        ball(T, 0.6, 0.6, 1.36, 0.22),
        ball(T, 0.62, -0.56, 1.44, -0.2),
        ball(T, 0.5, 0.12, 1.3, 0.56),
      ]),
      joined(T, [skirt(T, 1.05, 1.15, 0.4), skirt(T, 0.82, 1, 1.1), skirt(T, 0.58, 0.9, 1.75)]),
    ];
  kinds.forEach((crown, kind) => {
    const mine = list.filter((_, i) => i % 2 === kind),
      n = mine.length;
    if (!n) return;
    const wood = new T.InstancedMesh(trunk, bark, n),
      green = new T.InstancedMesh(crown, leaves(), n),
      o = new T.Object3D(),
      c = new T.Color();
    mine.forEach(([x, z], i) => {
      const s = 0.82 + Math.random() * 0.42,
        turn = Math.random() * 6.28,
        set = (k: number): void => {
          o.position.set(x, y0, z);
          o.rotation.y = turn;
          o.scale.set(s * (0.4 + 0.6 * k), s * Math.max(k, 0.001), s * (0.4 + 0.6 * k));
          o.updateMatrix();
          wood.setMatrixAt(i, o.matrix);
          green.setMatrixAt(i, o.matrix);
          wood.instanceMatrix.needsUpdate = green.instanceMatrix.needsUpdate = true;
        };
      set(1);
      green.setColorAt(i, c.set(p.trees[(i * 3 + kind) % p.trees.length]!));
      w.stands!.push({ x, z, r: 1.25 * s, top: y0 + 2.7 * s, k: 1, set });
    });
    scene.add(wood, green);
  });
}

function skirt(T: T3, r: number, h: number, y: number): Three.BufferGeometry {
  const line = [
    [0.001, 0],
    [r * 0.72, 0],
    [r * 0.92, h * 0.03],
    [r, h * 0.12],
  ];
  for (let i = 1; i <= 9; i++) {
    const t = i / 9;
    line.push([Math.max(0.001, r * Math.pow(1 - t, 0.78) * (1 - 0.06 * t)), h * 0.12 + h * 0.88 * Math.pow(t, 0.92)]);
  }
  return new T.LatheGeometry(
    line.map(a => new T.Vector2(a[0], a[1])),
    22,
  ).translate(0, y, 0);
}

/** Is this thing in front of the buddy? `at` is the buddy, `eye` the camera. */
export function between(s: { x: number; z: number; r: number; top: number }, at: Three.Vector3, eye: Three.Vector3): boolean {
  const dx = eye.x - at.x,
    dz = eye.z - at.z,
    u = ((s.x - at.x) * dx + (s.z - at.z) * dz) / (dx * dx + dz * dz || 1);
  if (u < 0.04 || u > 1.12) return false;
  const off = Math.hypot(at.x + dx * u - s.x, at.z + dz * u - s.z),
    // the line of sight rises from the buddy's middle up to the camera
    line = at.y + 0.6 + (eye.y - at.y - 0.6) * u;
  return off < s.r + 0.75 && s.top > line - 0.9;
}

export function clearView(w: Woods, at: Three.Vector3, dt: number): void {
  for (const s of w.stands ?? []) {
    const to = between(s, at, w.camera.position) ? 0 : 1;
    if (s.k === to) continue;
    s.k = to ? Math.min(1, s.k + dt * 3) : Math.max(0, s.k - dt * 5);
    s.set(s.k);
  }
}
